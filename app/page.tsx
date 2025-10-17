"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { ChatProps, ResearchData, AnalysisData } from "@/components/chat";

const CLASSIFICATION_META: Record<
  string,
  { badgeClass: string; description: string; icon: string }
> = {
  "Low complexity - not critical": {
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
    description: "Minor impact and quick resolution. Track to closure but no urgent escalation needed.",
    icon: "🟢",
  },
  "Low complexity - but critical": {
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
    description: "Fast fix but high urgency. Prioritize execution and customer comms immediately.",
    icon: "🟠",
  },
  "High complexity - not critical": {
    badgeClass: "bg-blue-100 text-blue-800 border-blue-300",
    description: "Multi-step remediation with limited impact. Plan coordinated rollout without paging.",
    icon: "🔵",
  },
  "High complexity and critical fix": {
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300",
    description: "Major incident requiring deep fix and broad coordination. Escalate to incident command.",
    icon: "🔴",
  },
  default: {
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
    description: "Classification unavailable. Review the report for more details.",
    icon: "⚪️",
  },
};

const Chat = dynamic<ChatProps>(() => import("@/components/chat"), {
  ssr: false,
});

export default function Home() {
  const [researchData, setResearchData] = useState<ResearchData | null>(null);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const classificationInfo = analysisData
    ? CLASSIFICATION_META[analysisData.classification] ?? CLASSIFICATION_META.default
    : null;

  return (
    <div className="relative flex h-screen overflow-hidden bg-[#DEDEE9] p-2">
      {/* Background blur circles - Creating the gradient effect */}
      <div
        className="absolute w-[445px] h-[445px] left-[1040px] top-[11px] rounded-full z-0"
        style={{ background: "rgba(255, 172, 77, 0.2)", filter: "blur(103px)" }}
      />
      <div
        className="absolute w-[609px] h-[609px] left-[1339px] top-[625px] rounded-full z-0"
        style={{ background: "#C9C9DA", filter: "blur(103px)" }}
      />
      <div
        className="absolute w-[609px] h-[609px] left-[670px] top-[-365px] rounded-full z-0"
        style={{ background: "#C9C9DA", filter: "blur(103px)" }}
      />
      <div
        className="absolute w-[445px] h-[445px] left-[128px] top-[331px] rounded-full z-0"
        style={{ background: "rgba(255, 243, 136, 0.3)", filter: "blur(103px)" }}
      />

      <div className="flex flex-1 overflow-hidden z-10 gap-2">
        <div className="w-[450px] flex-shrink-0 border-2 border-white bg-white/50 backdrop-blur-md shadow-elevation-lg flex flex-col rounded-lg overflow-hidden">
          <div className="p-6 border-b border-[#DBDBE5]">
            <h1 className="text-2xl font-semibold text-[#010507] mb-1">Incident Response Copilot</h1>
            <p className="text-sm text-[#57575B] leading-relaxed">
              Multi-Agent RCA pipeline:{" "}
              <span className="text-[#1B936F] font-semibold">1 LangGraph Log Analyst</span> +{" "}
              <span className="text-[#BEC2FF] font-semibold">1 ADK Insight Agent</span>
            </p>
            <p className="text-xs text-[#838389] mt-1">
              Paste logs, triage incidents, and ship remediation plans faster.
            </p>
          </div>

          <div className="flex-1 overflow-hidden">
            <Chat onResearchUpdate={setResearchData} onAnalysisUpdate={setAnalysisData} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto rounded-lg bg-white/30 backdrop-blur-sm">
          <div className="mx-auto p-8">
            <div className="mb-8">
              <h2 className="text-3xl font-semibold text-[#010507] mb-2">Log Analysis Report</h2>
              <p className="text-[#57575B]">
                Paste raw logs and let the agents investigate incidents end-to-end.
              </p>
            </div>

            {!researchData && !analysisData && (
              <div className="flex items-center justify-center h-[400px] bg-white/60 backdrop-blur-md rounded-xl border-2 border-dashed border-[#DBDBE5] shadow-elevation-sm">
                <div className="text-center">
                  <div className="text-6xl mb-4">🧾</div>
                  <h3 className="text-xl font-semibold text-[#010507] mb-2">
                    Start Your Investigation
                  </h3>
                  <p className="text-[#57575B] max-w-md">
                    Drop in application logs or stack traces and ask for the root cause. The log
                    analysis agent will examine every line, assemble evidence, and produce a
                    remediation plan.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-row gap-2 items-stretch">
              {researchData && (
                <div className="flex-1 bg-white/60 backdrop-blur-md rounded-xl border-2 border-[#DBDBE5] shadow-elevation-md p-6">
                  <div className="flex flex-col gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">🛠️</span>
                      <h3 className="text-xl font-semibold text-[#010507]">
                        {researchData.issueTitle}
                      </h3>
                      <span className="ml-auto px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800 border-2 border-amber-400">
                        📈 Root Cause Report
                      </span>
                    </div>
                    <p className="text-sm text-[#57575B] leading-relaxed">
                      {researchData.errorSummary}
                    </p>
                  </div>

                  <div className="bg-white/80 rounded-lg border border-amber-200 p-4 mb-4">
                    <h4 className="font-semibold text-[#010507] mb-2 flex items-center gap-2">
                      <span>🚨</span> Root Cause
                    </h4>
                    <p className="text-sm text-[#38383D] leading-relaxed">{researchData.rootCause}</p>
                  </div>

                  {researchData.contributingFactors.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-lg font-semibold text-gray-500 mb-2">
                        Contributing Factors
                      </h4>
                      <div className="space-y-3">
                        {researchData.contributingFactors.map((factor, index) => (
                          <div key={index} className="bg-white/80 rounded-lg border border-[#E3E3ED] p-4">
                            <p className="text-sm font-semibold text-[#010507]">{factor.factor}</p>
                            <p className="text-sm text-[#57575B] mt-1">{factor.impact}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {researchData.supportingEvidence.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-lg font-semibold text-gray-500 mb-2">
                        Supporting Evidence from Logs
                      </h4>
                      <div className="space-y-3">
                        {researchData.supportingEvidence.map((item, index) => (
                          <div key={index} className="bg-[#161633]/5 border border-[#BEC2FF] rounded-lg p-4">
                            <div className="flex items-center gap-2 text-xs text-[#57575B] mb-2">
                              <span className="uppercase tracking-wide font-semibold text-[#4A4A55]">
                                Evidence {index + 1}
                              </span>
                              {item.timestamp && (
                                <span className="px-2 py-0.5 rounded-full bg-[#E8E8F5] text-[#4A4A55]">
                                  {item.timestamp}
                                </span>
                              )}
                            </div>
                            <pre className="text-xs bg-[#0D0D10]/80 text-[#F6F6FF] rounded-md p-3 overflow-auto whitespace-pre-wrap">
                              {item.logExcerpt}
                            </pre>
                            <p className="text-sm text-[#57575B] mt-2">{item.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white/80 rounded-lg border border-[#E3E3ED] p-4">
                      <h4 className="font-semibold text-[#010507] mb-2">Remediation Steps</h4>
                      <ul className="list-disc list-inside text-sm text-[#57575B] space-y-1">
                        {researchData.remediationSteps.map((step, index) => (
                          <li key={index}>{step}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-white/80 rounded-lg border border-[#E3E3ED] p-4">
                      <h4 className="font-semibold text-[#010507] mb-2">Preventive Actions</h4>
                      <ul className="list-disc list-inside text-sm text-[#57575B] space-y-1">
                        {researchData.preventiveActions.map((action, index) => (
                          <li key={index}>{action}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                      <h4 className="font-semibold text-emerald-900 mb-1">Confidence</h4>
                      <p className="text-sm text-emerald-800 leading-relaxed">
                        {researchData.confidence}
                      </p>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="font-semibold text-blue-900 mb-1">Next Steps</h4>
                      <p className="text-sm text-blue-800 leading-relaxed">
                        {researchData.nextSteps}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {analysisData && (
                <div className="flex-1 bg-white/60 backdrop-blur-md rounded-xl border-2 border-[#DBDBE5] shadow-elevation-md p-6">
                  <div className="flex flex-col gap-3 mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-2xl">💡</span>
                      <h3 className="text-xl font-semibold text-[#010507]">{analysisData.topic}</h3>
                      <span
                        className={`ml-auto px-3 py-1 rounded-full text-xs font-semibold border ${
                          classificationInfo?.badgeClass ?? CLASSIFICATION_META.default.badgeClass
                        }`}
                      >
                        {classificationInfo?.icon ?? CLASSIFICATION_META.default.icon}{" "}
                        {analysisData.classification}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-lg font-semibold text-gray-500">Insights and Analysis</h4>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-100 to-sky-100 text-blue-800 border-2 border-blue-400">
                        ✨ Analysis Agent
                      </span>
                    </div>
                  </div>
                  <p className="text-[#57575B] mb-4">{analysisData.overview}</p>
                  {classificationInfo && (
                    <p className="text-xs text-[#57575B] mb-4">
                      {classificationInfo.description}
                    </p>
                  )}
                  <div className="space-y-3 mb-4">
                    {analysisData.insights.map((insight, index) => (
                      <div key={index} className="bg-white/80 rounded-lg p-4">
                        <h4 className="font-semibold text-[#010507] mb-1">{insight.title}</h4>
                        <p className="text-sm text-[#57575B] mb-2">{insight.description}</p>
                        <p className="text-xs text-blue-600 font-medium">💡 {insight.importance}</p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-1">Conclusion</h4>
                    <p className="text-sm text-blue-800">{analysisData.conclusion}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
