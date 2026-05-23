"use client";
import { useState } from "react";
import { Play, ChevronDown, Check, Edit3 } from "lucide-react";
import * as api from "@/lib/api";
import clsx from "clsx";

interface Suggestion { field: string; issue: string; options: string[]; recommended: string; allow_custom: boolean; }
interface Rule { field: string; issue_type: string; chosen_option: string | null; custom_definition: string | null; }

interface TableRow { [key: string]: unknown }

export default function StandardizeTab() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [joinColumn, setJoinColumn] = useState("");
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [loadingApply, setLoadingApply] = useState(false);
  const [result, setResult] = useState<{ row_count: number; column_count: number; columns: string[]; preview: TableRow[] } | null>(null);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [showCustomFor, setShowCustomFor] = useState<string | null>(null);

  async function handleSuggest() {
    setLoadingSuggest(true);
    try {
      const res = await api.getStdSuggestions();
      const sugs: Suggestion[] = res.suggestions || [];
      setSuggestions(sugs);
      setRules(sugs.map((s) => ({
        field: s.field,
        issue_type: deriveIssueType(s.issue),
        chosen_option: s.recommended,
        custom_definition: null,
      })));
    } finally {
      setLoadingSuggest(false);
    }
  }

  async function handleApply() {
    setLoadingApply(true);
    try {
      const res = await api.applyStandardize({
        rules,
        join_column: joinColumn || null,
      });
      setResult(res);
    } finally {
      setLoadingApply(false);
    }
  }

  function setOption(field: string, option: string) {
    setRules((prev) => prev.map((r) => r.field === field ? { ...r, chosen_option: option, custom_definition: null } : r));
    setShowCustomFor(null);
  }

  function setCustom(field: string) {
    const val = customInputs[field] || "";
    setRules((prev) => prev.map((r) => r.field === field ? { ...r, custom_definition: val, chosen_option: null } : r));
    setShowCustomFor(null);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 space-y-5 overflow-y-auto flex-1">
        <div className="flex gap-3">
          <button
            onClick={handleSuggest}
            disabled={loadingSuggest}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-all"
            style={{ background: loadingSuggest ? "var(--surface2)" : "var(--accent)" }}
          >
            {loadingSuggest ? <Spin /> : <Play size={14} />}
            {loadingSuggest ? "Detecting issues…" : "Run Standardize"}
          </button>
          {suggestions.length > 0 && (
            <button
              onClick={handleApply}
              disabled={loadingApply}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white"
              style={{ background: loadingApply ? "var(--surface2)" : "#16a34a" }}
            >
              {loadingApply ? <Spin /> : <Check size={14} />}
              {loadingApply ? "Applying…" : "Apply & Merge"}
            </button>
          )}
        </div>

        {suggestions.length > 0 && (
          <>
            {/* Join column */}
            <div className="rounded-lg p-4 space-y-2" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
              <p className="text-sm font-semibold">Merge Strategy</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Optionally specify a column name to join tables on (leave empty to concatenate).
              </p>
              <input
                className="w-full rounded-lg px-3 py-2 text-sm border outline-none focus:border-blue-500"
                style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--text)" }}
                placeholder="e.g. employee_id (or leave blank to concat)"
                value={joinColumn}
                onChange={(e) => setJoinColumn(e.target.value)}
              />
            </div>

            {/* Standardization rules */}
            <div className="space-y-3">
              <p className="text-sm font-semibold">Standardization Suggestions</p>
              {suggestions.map((s) => {
                const rule = rules.find((r) => r.field === s.field);
                return (
                  <div key={s.field} className="rounded-lg p-4 space-y-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{s.field}</p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{s.issue}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {s.options.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => setOption(s.field, opt)}
                          className={clsx(
                            "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                            rule?.chosen_option === opt
                              ? "border-blue-500 bg-blue-500/20 text-blue-400"
                              : "border-gray-600 text-gray-300 hover:border-gray-400"
                          )}
                        >
                          {opt}
                          {opt === s.recommended && <span className="ml-1 text-green-400">(rec.)</span>}
                        </button>
                      ))}
                      {s.allow_custom && (
                        <button
                          onClick={() => setShowCustomFor(showCustomFor === s.field ? null : s.field)}
                          className={clsx(
                            "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1",
                            rule?.custom_definition
                              ? "border-purple-500 bg-purple-500/20 text-purple-400"
                              : "border-gray-600 text-gray-300 hover:border-gray-400"
                          )}
                        >
                          <Edit3 size={11} /> Defined by me
                        </button>
                      )}
                    </div>
                    {showCustomFor === s.field && (
                      <div className="flex gap-2">
                        <input
                          className="flex-1 rounded-lg px-3 py-2 text-xs border outline-none focus:border-purple-500 font-mono"
                          style={{ background: "var(--surface2)", borderColor: "var(--border)", color: "var(--text)" }}
                          placeholder='e.g. %d/%m/%Y or {"case":"upper"}'
                          value={customInputs[s.field] || ""}
                          onChange={(e) => setCustomInputs((p) => ({ ...p, [s.field]: e.target.value }))}
                        />
                        <button
                          onClick={() => setCustom(s.field)}
                          className="px-3 py-2 rounded-lg text-xs text-white"
                          style={{ background: "var(--accent)" }}
                        >
                          Apply
                        </button>
                      </div>
                    )}
                    {rule?.custom_definition && (
                      <p className="text-xs text-purple-400">Custom: <code>{rule.custom_definition}</code></p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Result preview */}
        {result && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <p className="text-sm font-semibold text-green-400">Merged Table Ready</p>
              <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--surface2)", color: "var(--muted)" }}>
                {result.row_count.toLocaleString()} rows · {result.column_count} cols
              </span>
            </div>
            <div className="overflow-auto rounded-lg border" style={{ borderColor: "var(--border)", maxHeight: "400px" }}>
              <table className="w-full text-xs whitespace-nowrap">
                <thead style={{ position: "sticky", top: 0, background: "var(--surface2)", zIndex: 1 }}>
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c} className="px-3 py-2 text-left font-medium" style={{ color: "var(--muted)" }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.preview.map((row, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? "var(--bg)" : "var(--surface)" }}>
                      {result.columns.map((c) => (
                        <td key={c} className="px-3 py-1.5 max-w-xs truncate">
                          {row[c] == null ? <span style={{ color: "var(--muted)" }}>null</span> : String(row[c])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loadingSuggest && suggestions.length === 0 && !result && (
          <EmptyState text="Click Run Standardize to detect issues and get suggestions" />
        )}
      </div>
    </div>
  );
}

function deriveIssueType(issue: string): string {
  const low = issue.toLowerCase();
  if (low.includes("date")) return "date_format";
  if (low.includes("case") || low.includes("casing")) return "casing";
  if (low.includes("white") || low.includes("space")) return "trim_whitespace";
  return "general";
}

function Spin() {
  return <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />;
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm" style={{ color: "var(--muted)" }}>{text}</p>
    </div>
  );
}
