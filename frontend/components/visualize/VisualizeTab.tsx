"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, Legend,
} from "recharts";
import * as api from "@/lib/api";

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#a78bfa", "#38bdf8", "#fb923c"];

interface ChartSpec {
  type: "bar" | "line" | "area" | "pie";
  title: string;
  x_key: string;
  y_key: string;
  data: Record<string, unknown>[];
}

export default function VisualizeTab() {
  const [charts, setCharts] = useState<ChartSpec[]>([]);
  const [loading, setLoading] = useState(false);
  const [chartType, setChartType] = useState<Record<number, ChartSpec["type"]>>({});

  async function handleRun() {
    setLoading(true);
    try {
      const res = await api.getVisualizeData();
      if (res.available) {
        setCharts(res.charts || []);
      }
    } finally {
      setLoading(false);
    }
  }

  function getType(i: number, defaultType: ChartSpec["type"]): ChartSpec["type"] {
    return chartType[i] ?? defaultType;
  }

  return (
    <div className="p-5 space-y-5 overflow-y-auto h-full">
      <div className="flex items-center gap-3">
        <button
          onClick={handleRun}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white"
          style={{ background: loading ? "var(--surface2)" : "var(--accent)" }}
        >
          {loading ? <Spin /> : <Play size={14} />}
          {loading ? "Generating charts…" : "Generate Dashboards"}
        </button>
        <p className="text-xs" style={{ color: "var(--muted)" }}>Uses the standardized table</p>
      </div>

      {charts.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {charts.map((chart, i) => {
            const type = getType(i, chart.type);
            return (
              <div key={i} className="rounded-xl p-4 space-y-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{chart.title}</p>
                  <div className="flex gap-1">
                    {(["bar", "line", "area", "pie"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setChartType((p) => ({ ...p, [i]: t }))}
                        className="px-2 py-1 rounded text-xs capitalize transition-all"
                        style={{
                          background: type === t ? "var(--accent)" : "var(--surface2)",
                          color: type === t ? "white" : "var(--muted)",
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {type === "pie" ? (
                      <PieChart>
                        <Pie data={chart.data} dataKey={chart.y_key} nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                          {chart.data.map((_, ci) => <Cell key={ci} fill={COLORS[ci % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8 }} />
                        <Legend />
                      </PieChart>
                    ) : type === "area" ? (
                      <AreaChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey={chart.x_key} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                        <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8 }} />
                        <Area type="monotone" dataKey={chart.y_key} stroke="#3b82f6" fill="#3b82f633" />
                      </AreaChart>
                    ) : type === "line" ? (
                      <LineChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey={chart.x_key} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                        <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8 }} />
                        <Line type="monotone" dataKey={chart.y_key} stroke="#3b82f6" dot={false} strokeWidth={2} />
                      </LineChart>
                    ) : (
                      <BarChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey={chart.x_key} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                        <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8 }} />
                        <Bar dataKey={chart.y_key} fill="#3b82f6" radius={[4, 4, 0, 0]}>
                          {chart.data.map((_, ci) => <Cell key={ci} fill={COLORS[ci % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && charts.length === 0 && (
        <div className="flex items-center justify-center py-20">
          <p className="text-sm" style={{ color: "var(--muted)" }}>Run the Standardize tab first, then click Generate Dashboards</p>
        </div>
      )}
    </div>
  );
}

function Spin() {
  return <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />;
}
