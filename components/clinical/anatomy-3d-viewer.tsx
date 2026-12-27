"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Cube } from "@phosphor-icons/react";
import type { BodyFindingItem } from "@/utils/services/medical";
import type { AnatomyPointSelection } from "@/components/clinical/anatomy-3d-canvas";

const LazyAnatomyCanvas = dynamic(
  () => import("@/components/clinical/anatomy-3d-canvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
        Loading 3D Anatomy Viewer...
      </div>
    ),
  }
);

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

let cachedWebglSupport: boolean | null = null;

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedWebglSupport !== null) return cachedWebglSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    cachedWebglSupport = Boolean(gl);
    if (gl && "getExtension" in gl) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return cachedWebglSupport;
  } catch {
    cachedWebglSupport = false;
    return false;
  }
}

export interface Anatomy3dViewerProps {
  findings: BodyFindingItem[];
  canEdit: boolean;
  selectedFindingId?: string | null;
  onSelectPoint?: (point: AnatomyPointSelection) => void;
  onSelectFinding?: (id: string) => void;
}

function subscribeNoop() {
  return () => {};
}

export function Anatomy3dViewer(props: Anatomy3dViewerProps) {
  const webglReady = React.useSyncExternalStore(
    subscribeNoop,
    detectWebGL,
    () => null
  );

  const fallback = (
    <div
      data-testid="anatomy-webgl-fallback"
      className="flex h-[260px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-subtle/50 px-4 text-center text-xs text-muted-foreground"
    >
      <Cube className="h-6 w-6 text-status-info" aria-hidden="true" />
      <p className="font-medium text-foreground">List Overview Mode</p>
      <p>
        3D WebGL view is unavailable in this browser environment. All anatomical findings remain fully editable in the list below.
      </p>
    </div>
  );

  if (webglReady === false) {
    return fallback;
  }

  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-xl border border-border bg-gradient-to-b from-slate-950/90 to-slate-900/90">
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded-md border border-white/10 bg-black/40 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-sm">
        <Cube className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
        <span>
          {props.canEdit
            ? "Drag to rotate · Click body to pin finding"
            : "Drag to rotate · Tap pin to inspect"}
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[11px] text-slate-200">
        {props.findings.filter((f) => f.status !== "RESOLVED").length} active
      </div>
      {webglReady ? (
        <WebGLErrorBoundary fallback={fallback}>
          <LazyAnatomyCanvas {...props} />
        </WebGLErrorBoundary>
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-slate-300">
          Initializing 3D anatomy...
        </div>
      )}
    </div>
  );
}
