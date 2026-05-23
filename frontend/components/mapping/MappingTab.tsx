"use client";
import { useState } from "react";
import { Play, Upload, CheckCircle2, XCircle, Edit3, Plus } from "lucide-react";
import * as api from "@/lib/api";
import clsx from "clsx";

interface MappingEntry {
  source_field: string;
  target_field: string | null;
  confidence: number;
  reasoning: string;
  accepted?: boolean;
  user_defined?: boolean;
}

export default function MappingTab() {
  const [targetCols, setTargetCols] = useState<string[]>([]);
  const [manualInput, setManualInput] = useState("");
  const [mappings, setMappings] = useState<MappingEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingRow, setEditingRow] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  async function handleSchemaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadTargetSchema(file);
      setTargetCols(res.columns || []);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleManualSchema() {
    const cols = manualInput.split(",").map((c) => c.trim()).filter(Boolean);
    if (!cols.length) return;
    const res = await api.setManualTargetSchema(cols);
    setTargetCols(res.columns || []);
    setManualInput("");
  }

  async function handleSuggest() {
    setLoading(true);
    try {
      const res = await api.getMappingSuggestions();
      setMappings((res.mappings || []).map((m: MappingEntry) => ({ ...m, accepted: m.confidence >= 0.8 })));
    } finally {
      setLoading(false);
    }
  }

  function accept(sourceField: string) {
    setMappings((prev) => prev.map((m) => m.source_field === sourceField ? { ...m, accepted: true } : m));
  }

  function reject(sourceField: string) {
    setMappings((prev) => prev.map((m) => m.source_field === sourceField ? { ...m, accepted: false, target_field: null } : m));
  }

  function startEdit(sourceField: string, current: string | null) {
    setEditingRow(sourceField);
    setEditValue(current || "");
  }

  function saveEdit(sourceField: string) {
    setMappings((prev) =>
      prev.map((m) =>
        m.source_field === sourceField
          ? { ...m, target_field: editValue || null, user_defined: true, accepted: true, confidence: 1.0 }
          : m
      )
    );
    setEditingRow(null);
  }

  async function handleSaveMappings() {
    await api.updateMappings(mappings);
    alert("Mappings saved!");
  }

  return (
    <div className="p-5 space-y-5 overflow-y-auto h-full">
      {/* Target Schema Upload */}
      <section className="rounded-lg p-4 space-y-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <p className="text-sm font-semibold">1. Define Target Table Structure</p>

        <label className={clsx(
          "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer border border-dashed transition-all w-fit",
          uploading ? "opacity-50 cursor-wait" : "hover:border-blue-400 text-gray-300 border-gray-600"
        )}>
          <Upload size={14} />
          {uploading ? "Uploading…" : "Upload Schema File (JSON / CSV / Excel)"}
          <input type="file" className="hidden" accept=".json,.csv,.xlsx,.xls" onChange={handleSchemaUpload} />
        </label>

        <p className="text-xs" style={{ color: "var(--muted)" }}>Or enter column names manually (comma-separated):</p>
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg px-3 py-2 text-sm border outline-none focus:border-blue-500"
            style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--text)" }}
            placeholder="e.g. surname, hire_date, department, salary"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleManualSchema()}
          />
          <button
            onClick={handleManualSchema}
            className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-white"
            style={{ background: "var(--accent)" }}
          >
            <Plus size={14} /> Add
          </button>
        </div>

        {targetCols.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {targetCols.map((c) => (
              <span key={c} className="text-xs px-2 py-1 rounded-full" style={{ background: "var(--surface2)", border: "1px solid var(--border)" }}>
                {c}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Run Mapping */}
      {targetCols.length > 0 && (
        <button
          onClick={handleSuggest}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white"
          style={{ background: loading ? "var(--surface2)" : "var(--accent)" }}
        >
          {loading ? <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> : <Play size={14} />}
          {loading ? "Generating mappings…" : "Generate Mappings"}
        </button>
      )}

      {/* Mapping Table */}
      {mappings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Mapping Results</p>
            <button
              onClick={handleSaveMappings}
              className="px-3 py-1.5 rounded-lg text-xs text-white"
              style={{ background: "#16a34a" }}
            >
              Save Mappings
            </button>
          </div>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--border)" }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ background: "var(--surface2)" }}>
                  {["Source Field", "Target Field", "Confidence", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-left font-medium" style={{ color: "var(--muted)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mappings.map((m, i) => (
                  <tr key={m.source_field} style={{ background: i % 2 === 0 ? "var(--bg)" : "var(--surface)" }}>
                    <td className="px-3 py-2 font-medium">{m.source_field}</td>
                    <td className="px-3 py-2">
                      {editingRow === m.source_field ? (
                        <div className="flex gap-1">
                          <select
                            className="rounded px-2 py-1 text-xs border"
                            style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--text)" }}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          >
                            <option value="">-- no mapping --</option>
                            {targetCols.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                          <button onClick={() => saveEdit(m.source_field)} className="px-2 rounded text-green-400 hover:bg-green-500/10">Save</button>
                        </div>
                      ) : (
                        <span className={m.target_field ? "text-green-400" : "text-gray-500"}>{m.target_field || "—"}</span>
                      )}
                    </td>
                    <td className="px-3 py-2"><ConfBadge val={m.confidence} /></td>
                    <td className="px-3 py-2">
                      {m.user_defined ? (
                        <span className="text-purple-400">Custom</span>
                      ) : m.accepted ? (
                        <span className="text-green-400">Accepted</span>
                      ) : (
                        <span className="text-red-400">Rejected</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        <button onClick={() => accept(m.source_field)} className="p-1 rounded hover:bg-green-500/10 text-green-400">
                          <CheckCircle2 size={13} />
                        </button>
                        <button onClick={() => reject(m.source_field)} className="p-1 rounded hover:bg-red-500/10 text-red-400">
                          <XCircle size={13} />
                        </button>
                        <button onClick={() => startEdit(m.source_field, m.target_field)} className="p-1 rounded hover:bg-blue-500/10 text-blue-400">
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {mappings.some((m) => m.reasoning) && (
            <details className="text-xs" style={{ color: "var(--muted)" }}>
              <summary className="cursor-pointer hover:text-white">Show reasoning</summary>
              <ul className="mt-2 space-y-1 pl-3">
                {mappings.map((m) => m.reasoning && (
                  <li key={m.source_field}><strong className="text-gray-300">{m.source_field}</strong>: {m.reasoning}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      {targetCols.length === 0 && (
        <div className="flex items-center justify-center py-20">
          <p className="text-sm" style={{ color: "var(--muted)" }}>Upload or define the target table structure to begin mapping</p>
        </div>
      )}
    </div>
  );
}

function ConfBadge({ val }: { val: number }) {
  const pct = Math.round(val * 100);
  const color = pct >= 80 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444";
  return <span className="font-bold" style={{ color }}>{pct}%</span>;
}
