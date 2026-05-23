"use client";
import { useState, useRef, useEffect } from "react";
import { Play, Send, TrendingUp, Lightbulb, MessageSquare } from "lucide-react";
import * as api from "@/lib/api";
import clsx from "clsx";

interface Observation { title: string; description: string; columns_involved: string[]; severity: string; }
interface Message { role: "user" | "assistant"; text: string; }

export default function TrendsTab() {
  const [loading, setLoading] = useState(false);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [insights, setInsights] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleRun() {
    setLoading(true);
    try {
      const res = await api.analyzeTrends();
      setObservations(res.observations || []);
      setInsights(res.insights || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleAsk() {
    const q = question.trim();
    if (!q) return;
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setAsking(true);
    try {
      const res = await api.askQuestion(q);
      setMessages((prev) => [...prev, { role: "assistant", text: res.answer }]);
    } finally {
      setAsking(false);
    }
  }

  const severityColor: Record<string, string> = {
    high: "#ef4444",
    medium: "#f59e0b",
    low: "#22c55e",
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        <button
          onClick={handleRun}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white"
          style={{ background: loading ? "var(--surface2)" : "var(--accent)" }}
        >
          {loading ? <Spin /> : <Play size={14} />}
          {loading ? "Analysing trends…" : "Run Trend Analysis"}
        </button>

        {observations.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp size={15} className="text-blue-400" /> Trend Observations
            </h3>
            <div className="space-y-2">
              {observations.map((obs, i) => (
                <div key={i} className="rounded-lg p-4" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{obs.title}</p>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full capitalize shrink-0"
                      style={{ background: (severityColor[obs.severity] || "#94a3b8") + "22", color: severityColor[obs.severity] || "#94a3b8" }}
                    >
                      {obs.severity}
                    </span>
                  </div>
                  <p className="text-xs mt-1.5" style={{ color: "var(--muted)" }}>{obs.description}</p>
                  {obs.columns_involved.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {obs.columns_involved.map((c) => (
                        <span key={c} className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--surface2)", color: "var(--muted)" }}>{c}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {insights.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Lightbulb size={15} className="text-yellow-400" /> Key Insights
            </h3>
            <ul className="space-y-1.5">
              {insights.map((ins, i) => (
                <li key={i} className="flex gap-2 text-sm" style={{ color: "var(--muted)" }}>
                  <span className="shrink-0 text-yellow-400">•</span>
                  {ins}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Chat */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <MessageSquare size={15} className="text-green-400" /> Ask About Your Data
          </h3>
          {messages.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={clsx("rounded-xl px-4 py-3 text-sm max-w-2xl", msg.role === "user" ? "ml-auto" : "")}
                  style={{
                    background: msg.role === "user" ? "var(--accent)" : "var(--surface)",
                    color: msg.role === "user" ? "white" : "var(--text)",
                    border: msg.role === "assistant" ? "1px solid var(--border)" : "none",
                  }}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              ))}
              {asking && (
                <div className="flex gap-1.5 px-4 py-3 rounded-xl w-fit" style={{ background: "var(--surface)" }}>
                  {[0, 1, 2].map((n) => (
                    <div key={n} className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: `${n * 150}ms` }} />
                  ))}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </section>

        {!loading && observations.length === 0 && (
          <div className="flex items-center justify-center py-10">
            <p className="text-sm" style={{ color: "var(--muted)" }}>Run trend analysis to see observations and insights</p>
          </div>
        )}
      </div>

      {/* Question input */}
      <div className="p-4 border-t" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-xl px-4 py-2.5 text-sm border outline-none focus:border-blue-500"
            style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--text)" }}
            placeholder="Ask anything about your data… e.g. What is the average salary by department?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleAsk()}
            disabled={asking}
          />
          <button
            onClick={handleAsk}
            disabled={asking || !question.trim()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all"
            style={{ background: asking || !question.trim() ? "var(--surface2)" : "var(--accent)" }}
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function Spin() {
  return <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />;
}
