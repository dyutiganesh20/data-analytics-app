"use client";
import { Database } from "lucide-react";

export default function Header() {
  return (
    <header className="flex items-center gap-3 px-5 py-3 border-b" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg" style={{ background: "var(--accent)" }}>
          <Database size={18} className="text-white" />
        </div>
        <span className="font-bold text-lg tracking-tight">Data Analytics Studio</span>
      </div>
      <span className="ml-auto text-xs px-2 py-1 rounded" style={{ background: "var(--surface2)", color: "var(--muted)" }}>
        Powered by Claude AI
      </span>
    </header>
  );
}
