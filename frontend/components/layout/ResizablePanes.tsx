"use client";
import { PanelGroup, Panel, PanelResizeHandle } from "react-resizable-panels";

interface Props {
  left: React.ReactNode;
  right: React.ReactNode;
  defaultLeftSize?: number;
}

export default function ResizablePanes({ left, right, defaultLeftSize = 35 }: Props) {
  return (
    <PanelGroup direction="horizontal" className="flex-1 overflow-hidden" style={{ height: "100%" }}>
      <Panel defaultSize={defaultLeftSize} minSize={20}>
        <div className="h-full overflow-y-auto" style={{ background: "var(--surface)" }}>
          {left}
        </div>
      </Panel>
      <PanelResizeHandle className="panel-resize-handle" />
      <Panel minSize={30}>
        <div className="h-full overflow-y-auto" style={{ background: "var(--bg)" }}>
          {right}
        </div>
      </Panel>
    </PanelGroup>
  );
}
