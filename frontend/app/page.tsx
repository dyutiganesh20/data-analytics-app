"use client";
import { useState } from "react";
import Header from "@/components/layout/Header";
import TabNav, { TabId } from "@/components/layout/TabNav";
import AnalysisTab from "@/components/analysis/AnalysisTab";
import StandardizeTab from "@/components/standardize/StandardizeTab";
import MappingTab from "@/components/mapping/MappingTab";
import VisualizeTab from "@/components/visualize/VisualizeTab";
import TrendsTab from "@/components/trends/TrendsTab";

export default function Home() {
  const [tab, setTab] = useState<TabId>("analysis");

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header />
      <TabNav active={tab} onChange={setTab} />
      <main className="flex-1 overflow-hidden">
        {tab === "analysis" && <AnalysisTab />}
        {tab === "standardize" && <StandardizeTab />}
        {tab === "mapping" && <MappingTab />}
        {tab === "visualize" && <VisualizeTab />}
        {tab === "trends" && <TrendsTab />}
      </main>
    </div>
  );
}
