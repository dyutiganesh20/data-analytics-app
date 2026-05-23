"use client";
import { useState } from "react";
import { Play, ChevronDown, ChevronRight, AlertCircle, Link2, CheckCircle2 } from "lucide-react";
import FileUpload from "@/components/upload/FileUpload";
import FileList from "@/components/upload/FileList";
import ResizablePanes from "@/components/layout/ResizablePanes";
import * as api from "@/lib/api";
import clsx from "clsx";

interface UploadedFile { id: string; name: string; row_count?: number; column_count?: number; error?: string; }
interface ContextSuggestion { label: string; confidence: number; reasoning: string; }
interface Anomaly { column: string; issue_type: string; description: string; affected_count: number; affected_pct: number; examples: unknown[]; }
interface Connector { column: string; files: string[]; confidence: number; reasoning: string; }
interface Schema { file_id: string; file_name: string; row_count: number; column_count: number; columns: { name: string; dtype: string; null_pct: number; unique_count: number; sample_values: unknown[] }[] }

export default function AnalysisTab() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [running, setRunning] = useState(false);
  const [schemas, setSchemas] = useState<Schema[]>([]);
  const [suggestions, setSuggestions] = useState<ContextSuggestion[]>([]);
  const [chosenContext, setChosenContext] = useState<string>("");
  const [customContext, setCustomContext] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [analyses, setAnalyses] = useState<{ file_name: string; anomalies: Anomaly[] }[]>([]);
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [expandedFile, setExpandedFile] = useState<string | null>(null);

  async function handleUpload(newFiles: File[]) {
    setUploading(true);
    try {
      const res = await api.uploadFiles(newFiles);
      const uploaded = res.uploaded as UploadedFile[];
      setFiles((prev) => [...prev, ...uploaded]);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    await api.deleteFile(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }

  async function handleRun() {
    if (!files.length) return;
    setRunning(true);
    try {
      const [schemaRes, anomalyRes, contextRes, connectorRes] = await Promise.all([
        api.getSchemas(),
        api.getAnomalies(),
        api.detectContext(),
        api.getConnectors(),
      ]);
      setSchemas(schemaRes.schemas || []);
      setAnalyses(anomalyRes.analyses || []);
      setSuggestions(contextRes.suggestions || []);
      setConnectors(connectorRes.connectors || []);
    } finally {
      setRunning(false);
    }
  }

  async function handleAcceptContext(label: string) {
    setChosenContext(label);
    await api.setContext(label);
  }

  async function handleCustomContext() {
    if (!customContext.trim()) return;
    setChosenContext(customContext);
    await api.setContext(customContext);
    setShowCustom(false);
  }

  const leftPane = (
    <div className="p-4 space-y-4">
      <FileUpload onFiles={handleUpload} uploading={uploading} />
      <FileList files={files} onDelete={handleDelete} />
      {files.length > 0 && (
        <button
          onClick={handleRun}
          disabled={running}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-all text-white"
          style={{ background: running ? "var(--surface2)" : "var(--accent)" }}
        >
          {running ? <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> : <Play size={15} />}
          {running ? "Analysing…" : "Run Analysis"}
        </button>
      )}
    </div>
  );

  const rightPane = (
    <div className="p-5 space-y-6">
      {/* Context Suggestions */}
      {suggestions.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <CheckCircle2 size={15} className="text-blue-400" /> Context Detection
          </h3>
          <div className="space-y-2">
            {suggestions.map((s) => (
              <div
                key={s.label}
                className={clsx(
                  "flex items-center gap-3 rounded-lg p-3 cursor-pointer border transition-all",
                  chosenContext === s.label ? "border-blue-500 bg-blue-500/10" : "border-transparent hover:border-gray-600"
                )}
                style={{ background: "var(--surface)" }}
                onClick={() => handleAcceptContext(s.label)}
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{s.reasoning}</p>
                </div>
                <ConfidenceBadge value={s.confidence} />
              </div>
            ))}
            <button
              onClick={() => setShowCustom(!showCustom)}
              className="text-xs text-blue-400 hover:underline mt-1"
            >
              None of these? Define your own
            </button>
            {showCustom && (
              <div className="flex gap-2 mt-2">
                <input
                  className="flex-1 rounded-lg px-3 py-2 text-sm border outline-none focus:border-blue-500"
                  style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--text)" }}
                  placeholder="e.g. Logistics data"
                  value={customContext}
                  onChange={(e) => setCustomContext(e.target.value)}
                />
                <button
                  onClick={handleCustomContext}
                  className="px-3 py-2 rounded-lg text-sm text-white"
                  style={{ background: "var(--accent)" }}
                >
                  Set
                </button>
              </div>
            )}
          </div>
          {chosenContext && (
            <p className="text-xs mt-2 text-green-400">Context set: <strong>{chosenContext}</strong></p>
          )}
        </section>
      )}

      {/* Schemas */}
      {schemas.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold mb-3">Schema Overview</h3>
          <div className="space-y-2">
            {schemas.map((s) => (
              <div key={s.file_id} className="rounded-lg overflow-hidden border" style={{ borderColor: "var(--border)" }}>
                <button
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm font-medium"
                  style={{ background: "var(--surface)" }}
                  onClick={() => setExpandedFile(expandedFile === s.file_id ? null : s.file_id)}
                >
                  {expandedFile === s.file_id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  {s.file_name}
                  <span className="ml-auto text-xs" style={{ color: "var(--muted)" }}>
                    {s.row_count.toLocaleString()} rows · {s.column_count} cols
                  </span>
                </button>
                {expandedFile === s.file_id && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: "var(--surface2)" }}>
                          {["Column", "Type", "Null%", "Unique", "Samples"].map((h) => (
                            <th key={h} className="px-3 py-2 text-left font-medium" style={{ color: "var(--muted)" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {s.columns.map((c, i) => (
                          <tr key={c.name} style={{ background: i % 2 === 0 ? "var(--bg)" : "var(--surface)" }}>
                            <td className="px-3 py-1.5 font-medium">{c.name}</td>
                            <td className="px-3 py-1.5 text-purple-400">{c.dtype}</td>
                            <td className={clsx("px-3 py-1.5", c.null_pct > 20 ? "text-red-400" : "text-green-400")}>{c.null_pct}%</td>
                            <td className="px-3 py-1.5" style={{ color: "var(--muted)" }}>{c.unique_count}</td>
                            <td className="px-3 py-1.5 max-w-xs truncate" style={{ color: "var(--muted)" }}>
                              {(c.sample_values || []).slice(0, 3).join(", ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Anomalies */}
      {analyses.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <AlertCircle size={15} className="text-yellow-400" /> Data Quality Issues
          </h3>
          <div className="space-y-3">
            {analyses.map((a) => (
              <div key={a.file_name}>
                <p className="text-xs font-medium mb-1.5" style={{ color: "var(--muted)" }}>{a.file_name}</p>
                {a.anomalies.length === 0 ? (
                  <p className="text-xs text-green-400">No issues found</p>
                ) : (
                  <div className="space-y-1.5">
                    {a.anomalies.map((an, i) => (
                      <div key={i} className="flex gap-2 rounded-lg p-2.5" style={{ background: "var(--surface)" }}>
                        <IssueBadge type={an.issue_type} />
                        <div>
                          <p className="text-xs font-medium">{an.column}</p>
                          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{an.description}</p>
                          {an.examples.length > 0 && (
                            <p className="text-xs mt-0.5 text-yellow-400">e.g. {an.examples.slice(0, 3).join(", ")}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Connector Columns */}
      {connectors.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Link2 size={15} className="text-blue-400" /> Possible Join Columns
          </h3>
          <div className="space-y-2">
            {connectors.map((c) => (
              <div key={c.column} className="rounded-lg p-3 flex gap-3 items-start" style={{ background: "var(--surface)" }}>
                <ConfidenceBadge value={c.confidence} />
                <div>
                  <p className="text-sm font-medium">{c.column}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{c.reasoning}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!running && schemas.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-sm" style={{ color: "var(--muted)" }}>Upload files and click Run Analysis</p>
        </div>
      )}
    </div>
  );

  return <ResizablePanes left={leftPane} right={rightPane} defaultLeftSize={32} />;
}

function ConfidenceBadge({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = pct >= 80 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444";
  return (
    <span className="text-xs font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: color + "22", color }}>
      {pct}%
    </span>
  );
}

function IssueBadge({ type }: { type: string }) {
  const map: Record<string, { label: string; color: string }> = {
    null_values: { label: "NULL", color: "#ef4444" },
    outliers: { label: "OUTLIER", color: "#f59e0b" },
    inconsistent_casing: { label: "CASING", color: "#a78bfa" },
    whitespace: { label: "SPACE", color: "#60a5fa" },
  };
  const info = map[type] || { label: type.toUpperCase(), color: "#94a3b8" };
  return (
    <span className="text-xs font-bold px-1.5 py-0.5 rounded shrink-0 self-start" style={{ background: info.color + "22", color: info.color }}>
      {info.label}
    </span>
  );
}
