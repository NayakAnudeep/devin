"use client";

/**
 * Chat Component - Main interface with A2A message visualization.
 * Extracts structured data from agents and passes to parent for display.
 */

import React, { useEffect } from "react";
import { CopilotKit, useCopilotChat, useCopilotAction } from "@copilotkit/react-core";
import { CopilotChat } from "@copilotkit/react-ui";
import "@copilotkit/react-ui/styles.css";
import { MessageToA2A } from "./a2a/MessageToA2A";
import { MessageFromA2A } from "./a2a/MessageFromA2A";

type ContributingFactor = {
  factor: string;
  impact: string;
};

type LogEvidence = {
  timestamp: string | null;
  logExcerpt: string;
  explanation: string;
};

export type ResearchData = {
  issueTitle: string;
  errorSummary: string;
  rootCause: string;
  contributingFactors: ContributingFactor[];
  supportingEvidence: LogEvidence[];
  remediationSteps: string[];
  preventiveActions: string[];
  confidence: string;
  nextSteps: string;
};

export type AnalysisData = {
  classification: string;
  topic: string;
  overview: string;
  insights: Array<{ title: string; description: string; importance: string }>;
  conclusion: string;
};

export type ChatProps = {
  onResearchUpdate: (data: ResearchData | null) => void;
  onAnalysisUpdate: (data: AnalysisData | null) => void;
};

type RawLogAnalysis = {
  issue_title?: string;
  error_summary?: string;
  root_cause?: string;
  contributing_factors?: Array<{ factor?: string; impact?: string }>;
  supporting_evidence?: Array<{
    timestamp?: string | null;
    log_excerpt?: string;
    explanation?: string;
  }>;
  remediation_steps?: string[];
  preventive_actions?: string[];
  confidence?: string;
  next_steps?: string;
  insights?: Array<{ title?: string; description?: string; importance?: string }>;
  [key: string]: unknown;
};

type RawInsight = NonNullable<RawLogAnalysis["insights"]>[number];

const ChatInner = ({ onResearchUpdate, onAnalysisUpdate }: ChatProps) => {
  const { visibleMessages } = useCopilotChat();

  const isResultMessage = (
    candidate: unknown,
  ): candidate is { type: string; actionName?: string; result: unknown } => {
    return (
      typeof candidate === "object" &&
      candidate !== null &&
      "type" in candidate &&
      (candidate as { type: unknown }).type === "ResultMessage"
    );
  };

  // Extract structured JSON from A2A agent responses and pass to parent
  useEffect(() => {
    const extractDataFromMessages = () => {
      for (const message of visibleMessages) {
        if (!isResultMessage(message)) {
          continue;
        }

        if (message.actionName === "send_message_to_a2a_agent") {
          try {
            const result = message.result;
            let parsed: RawLogAnalysis;

            if (typeof result === "string") {
              let cleanResult = result;
              if (result.startsWith("A2A Agent Response: ")) {
                cleanResult = result.substring("A2A Agent Response: ".length);
              }
              try {
                parsed = JSON.parse(cleanResult) as RawLogAnalysis;
              } catch {
                continue;
              }
            } else if (typeof result === "object") {
              parsed = result as RawLogAnalysis;
            } else {
              continue;
            }

            if (
              parsed &&
              typeof parsed === "object" &&
              typeof parsed.issue_title === "string" &&
              typeof parsed.root_cause === "string" &&
              Array.isArray(parsed.supporting_evidence)
            ) {
              const normalized: ResearchData = {
                issueTitle: parsed.issue_title,
                errorSummary: parsed.error_summary,
                rootCause: parsed.root_cause,
                contributingFactors: Array.isArray(parsed.contributing_factors)
                  ? parsed.contributing_factors.map((factor) => ({
                      factor: factor?.factor ?? "Factor not specified",
                      impact: factor?.impact ?? "Impact not specified",
                    }))
                  : [],
                supportingEvidence: Array.isArray(parsed.supporting_evidence)
                  ? parsed.supporting_evidence.map((item) => ({
                      timestamp: item?.timestamp ?? null,
                      logExcerpt: item?.log_excerpt ?? "",
                      explanation: item?.explanation ?? "",
                    }))
                  : [],
                remediationSteps: Array.isArray(parsed.remediation_steps)
                  ? parsed.remediation_steps.filter((step): step is string => typeof step === "string")
                  : [],
                preventiveActions: Array.isArray(parsed.preventive_actions)
                  ? parsed.preventive_actions.filter(
                      (step): step is string => typeof step === "string",
                    )
                  : [],
                confidence: typeof parsed.confidence === "string" ? parsed.confidence : "",
                nextSteps: typeof parsed.next_steps === "string" ? parsed.next_steps : "",
              };
              onResearchUpdate(normalized);
            } else if (Array.isArray(parsed.insights)) {
              const rawInsights: RawInsight[] = parsed.insights;
              const normalizedInsights = rawInsights
                .map((insight) => ({
                  title: insight?.title ?? "Insight",
                  description: insight?.description ?? "",
                  importance: insight?.importance ?? "",
                }))
                .filter((insight) => insight.description || insight.importance);

              const normalizedAnalysis: AnalysisData = {
                classification:
                  typeof parsed.classification === "string" ? parsed.classification : "Unclassified",
                topic: typeof parsed.topic === "string" ? parsed.topic : "Incident Analysis",
                overview: typeof parsed.overview === "string" ? parsed.overview : "",
                insights: normalizedInsights,
                conclusion: typeof parsed.conclusion === "string" ? parsed.conclusion : "",
              };
              onAnalysisUpdate(normalizedAnalysis);
            }
          } catch (e) {
            console.error("Failed to extract data from message:", e);
          }
        }
      }
    };

    extractDataFromMessages();
  }, [visibleMessages, onResearchUpdate, onAnalysisUpdate]);

  // Register action to render A2A message flow visualization
  useCopilotAction({
    name: "send_message_to_a2a_agent",
    description: "Sends a message to an A2A agent",
    available: "frontend",
    parameters: [
      {
        name: "agentName",
        type: "string",
        description: "The name of the A2A agent to send the message to",
      },
      {
        name: "task",
        type: "string",
        description: "The message to send to the A2A agent",
      },
    ],
    render: (actionRenderProps) => {
      return (
        <>
          <MessageToA2A {...actionRenderProps} />
          <MessageFromA2A {...actionRenderProps} />
        </>
      );
    },
  });

  return (
    <CopilotChat
      labels={{
        title: "Incident Analysis Assistant",
        initial:
          "👋 Hi! I'm your log analysis assistant. Drop in raw logs or stack traces and I'll diagnose the root cause.\n\nTry prompts like:\n- \"Explain why these API gateway logs keep timing out\"\n- \"Identify the root cause from this Kubernetes pod crash log\"\n- \"Summarize the incident and remediation steps from these traces\"",
      }}
      className="h-full"
    />
  );
};

export default function Chat({ onResearchUpdate, onAnalysisUpdate }: ChatProps) {
  return (
    <CopilotKit
      runtimeUrl="/api/copilotkit"
      agent="a2a_chat"
    >
      <ChatInner
        onResearchUpdate={onResearchUpdate}
        onAnalysisUpdate={onAnalysisUpdate}
      />
    </CopilotKit>
  );
}
