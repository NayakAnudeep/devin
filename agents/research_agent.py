"""
Log Analysis Agent - Inspects raw logs, performs root cause analysis, and returns a structured report.
Exposes an A2A Protocol endpoint backed by LangGraph + OpenAI.
"""

import uvicorn
import json
import os
from dotenv import load_dotenv

load_dotenv()

from a2a.server.apps import A2AStarletteApplication
from a2a.server.request_handlers import DefaultRequestHandler
from a2a.server.tasks import InMemoryTaskStore
from a2a.types import (
    AgentCapabilities,
    AgentCard,
    AgentSkill,
    Message
)
from a2a.server.agent_execution import AgentExecutor, RequestContext
from a2a.server.events import EventQueue
from a2a.utils import new_agent_text_message
from langgraph.graph import StateGraph, END
from langchain_openai import ChatOpenAI
from typing import TypedDict, Optional, List
from pydantic import BaseModel, Field

class ContributingFactor(BaseModel):
    factor: str = Field(description="Contributing factor or condition that led to the issue")
    impact: str = Field(description="Explanation of how this factor influenced the incident")

class LogEvidence(BaseModel):
    timestamp: Optional[str] = Field(default=None, description="Timestamp associated with the log line, if present")
    log_excerpt: str = Field(description="Relevant excerpt from the logs")
    explanation: str = Field(description="Why this log line supports the analysis")

class StructuredLogAnalysis(BaseModel):
    issue_title: str = Field(description="Human friendly title for the incident or error")
    error_summary: str = Field(description="Succinct description of the error symptoms observed in the logs")
    root_cause: str = Field(description="Detailed root cause analysis describing why the error occurred")
    contributing_factors: List[ContributingFactor] = Field(description="Key contributing factors that led to the issue")
    supporting_evidence: List[LogEvidence] = Field(description="Specific log lines or sections that back up the analysis")
    remediation_steps: List[str] = Field(description="Actionable steps to fix the immediate issue")
    preventive_actions: List[str] = Field(description="Recommendations to prevent recurrence")
    confidence: str = Field(description="Confidence rating with justification (e.g., High/Medium/Low - reason)")
    next_steps: str = Field(description="Follow-up actions such as additional monitoring or verification tasks")

class ResearchState(TypedDict):
    message: str
    report: str
    structured_report: Optional[dict]

class LogAnalysisAgent:
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4o-mini", temperature=0.7)
        self.graph = self._build_graph()

    def _build_graph(self):
        workflow = StateGraph(ResearchState)
        workflow.add_node("analyze_logs", self._analyze_logs)
        workflow.set_entry_point("analyze_logs")
        workflow.add_edge("analyze_logs", END)
        return workflow.compile()

    def _analyze_logs(self, state: ResearchState) -> ResearchState:
        """Generate a structured root cause analysis report from raw logs."""
        message = state["message"]
        prompt = f"""
        You are an experienced Site Reliability Engineer performing root cause analysis.
        Review the application logs below and produce a comprehensive incident report.

        LOGS:
        ---
        {message}
        ---

        Carefully examine the sequence of events, detect the dominant error pattern,
        identify the most probable root cause, and outline concrete remediation guidance.

        Return ONLY a valid JSON object that strictly matches this schema:
        {{
          "issue_title": "Short human-friendly title summarizing the incident",
          "error_summary": "2-3 sentence overview describing the observed failure behavior",
          "root_cause": "Detailed explanation of why the error occurred based on evidence from the logs",
          "contributing_factors": [
            {{
              "factor": "Contributing condition or factor",
              "impact": "Explanation of how this factor influenced the incident"
            }}
          ],
          "supporting_evidence": [
            {{
              "timestamp": "Timestamp from the log entry if available, otherwise null",
              "log_excerpt": "Verbatim excerpt of the relevant log line(s)",
              "explanation": "Why this log snippet supports the analysis"
            }}
          ],
          "remediation_steps": [
            "Specific action to resolve the immediate problem"
          ],
          "preventive_actions": [
            "Action to prevent this issue from recurring in the future"
          ],
          "confidence": "Confidence level with reasoning, e.g., 'High - recurring database timeout matches deployment at 12:04'",
          "next_steps": "Follow-up actions such as validation, monitoring, or stakeholder communication"
        }}

        Requirements:
        - Extract concrete error codes, stack traces, or services from the logs when available.
        - Provide at least 2 supporting evidence items unless the logs are extremely short.
        - Remediation and preventive lists must each contain 2-4 actionable items.
        - NEVER wrap the JSON in markdown or add extra commentary.
        """

        response = self.llm.invoke(prompt)

        try:
            structured_data = json.loads(response.content)
            StructuredLogAnalysis.model_validate(structured_data)
            state["structured_report"] = structured_data
            state["report"] = json.dumps(structured_data)
        except json.JSONDecodeError as e:
            state["report"] = f"Error: Failed to parse log analysis results - {str(e)}"
            state["structured_report"] = None
        except Exception as e:
            state["report"] = f"Error: Structured log analysis validation failed - {str(e)}"
            state["structured_report"] = None

        return state

    async def invoke(self, message: Message) -> str:
        """Process A2A message and return the structured log analysis JSON."""
        message_text = message.parts[0].root.text
        result = self.graph.invoke({
            "message": message_text,
            "report": "",
            "structured_report": None
        })
        return result["report"]

# A2A Protocol executor wraps the LangGraph agent
class ResearchAgentExecutor(AgentExecutor):

    def __init__(self):
        self.agent = LogAnalysisAgent()

    async def execute(
        self,
        context: RequestContext,
        event_queue: EventQueue,
    ) -> None:
        result = await self.agent.invoke(context.message)
        await event_queue.enqueue_event(new_agent_text_message(result))

    async def cancel(
        self, context: RequestContext, event_queue: EventQueue
    ) -> None:
        raise Exception('cancel not supported')

port = int(os.getenv("RESEARCH_PORT", 9001))

skill = AgentSkill(
    id='research_agent',
    name='Log Analysis Agent',
    description='Inspects raw logs, performs root cause analysis, and produces a remediation report',
    tags=['observability', 'incident-response', 'root-cause', 'analysis', 'langgraph'],
    examples=[
        'Analyze these API gateway error logs',
        'Investigate the root cause of this stack trace',
        'Review login service logs and explain why errors are happening'
    ],
)

public_agent_card = AgentCard(
    name='Log Analysis Agent',
    description='LangGraph-powered agent that reviews logs, finds the root cause, and outlines remediation steps',
    url=f'http://localhost:{port}/',
    version='1.0.0',
    defaultInputModes=['text'],
    defaultOutputModes=['text'],
    capabilities=AgentCapabilities(streaming=True),
    skills=[skill],
    supportsAuthenticatedExtendedCard=False,
)

def main():
    if not os.getenv("OPENAI_API_KEY"):
        print("⚠️  Warning: OPENAI_API_KEY not set!")
        print("   Set it with: export OPENAI_API_KEY='your-key-here'")
        print("   Get a key from: https://platform.openai.com/api-keys")
        print()

    request_handler = DefaultRequestHandler(
        agent_executor=ResearchAgentExecutor(),
        task_store=InMemoryTaskStore(),
    )

    server = A2AStarletteApplication(
        agent_card=public_agent_card,
        http_handler=request_handler,
        extended_agent_card=public_agent_card,
    )

    print(f"🔍 Starting Log Analysis Agent (LangGraph + A2A) on http://localhost:{port}")
    print(f"   Agent: {public_agent_card.name}")
    print(f"   Description: {public_agent_card.description}")
    uvicorn.run(server.build(), host='0.0.0.0', port=port)


if __name__ == '__main__':
    main()
