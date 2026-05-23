"use client";
import clsx from "clsx";
import { BarChart2, GitMerge, Map, LineChart, TrendingUp } from "lucide-react";

export type TabId = "analysis" | "standardize" | "mapping" | "visualize" | "trends";

const TABS: { id: TabId; label: string; Icon: React.ElementType }[] = [
  { id: "analysis", label: "Analysis", Icon: BarChart2 },
  { id: "standardize", label: "Standardize", Icon: GitMerge },
  { id: "mapping", label: "Mapping", Icon: Map },
  { id: "visualize", label: "Visualize", Icon: LineChart },
  { id: "trends", label: "Trends", Icon: TrendingUp },
];

interface Props {
  active: TabId;
  onChange: (tab: TabId) => void;
}

export default function TabNav({ active, onChange }: Props) {
  return (
    <nav
      className="flex gap-1 px-4 pt-3 border-b"
      style={{ borderColor: "var(--border)", background: "var(--surface)" }}
    >
      {TABS.map(({ id, label, Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-all",
              isActive
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5"
            )}
          >
            <Icon size={15} />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
