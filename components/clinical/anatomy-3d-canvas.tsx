"use client";

import * as React from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { BodyFindingItem } from "@/utils/services/medical";

export interface AnatomyPointSelection {
  x: number;
  y: number;
  z: number;
  bodyRegion: string;
}

export interface Anatomy3dCanvasProps {
  findings: BodyFindingItem[];
  canEdit: boolean;
  selectedFindingId?: string | null;
  onSelectPoint?: (point: AnatomyPointSelection) => void;
  onSelectFinding?: (id: string) => void;
}

const FRESNEL_VERTEX = `
varying vec3 vNormal;
varying vec3 vViewPosition;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPosition = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}
`;

const FRESNEL_FRAGMENT = `
uniform vec3 uColor;
uniform vec3 uRimColor;
varying vec3 vNormal;
varying vec3 vViewPosition;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(vViewPosition);
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);
  vec3 col = mix(uColor, uRimColor, fresnel);
  float alpha = 0.16 + fresnel * 0.62;
  gl_FragColor = vec4(col, alpha);
}
`;

const SEVERITY_COLORS: Record<string, string> = {
  LOW: "#38bdf8",
  MODERATE: "#f59e0b",
  HIGH: "#ef4444",
  CRITICAL: "#dc2626",
};

interface PartSpec {
  key: string;
  region: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  geometry: "sphere" | "capsule" | "box";
  args: number[];
}

const BODY_PARTS: PartSpec[] = [
  { key: "head", region: "HEAD_NECK", position: [0, 1.48, 0], geometry: "sphere", args: [0.22, 24, 24] },
  { key: "neck", region: "HEAD_NECK", position: [0, 1.2, 0], geometry: "capsule", args: [0.09, 0.14, 8, 16] },
  { key: "chest", region: "CHEST", position: [0, 0.8, 0], geometry: "capsule", args: [0.26, 0.42, 12, 24] },
  { key: "abdomen", region: "ABDOMEN", position: [0, 0.34, 0], geometry: "capsule", args: [0.23, 0.3, 12, 24] },
  { key: "spine", region: "BACK_SPINE", position: [0, 0.56, -0.18], geometry: "box", args: [0.16, 0.88, 0.08] },
  { key: "l_arm", region: "LEFT_ARM", position: [0.42, 0.66, 0], rotation: [0, 0, -0.12], geometry: "capsule", args: [0.08, 0.66, 8, 16] },
  { key: "r_arm", region: "RIGHT_ARM", position: [-0.42, 0.66, 0], rotation: [0, 0, 0.12], geometry: "capsule", args: [0.08, 0.66, 8, 16] },
  { key: "l_leg", region: "LEFT_LEG", position: [0.16, -0.46, 0], geometry: "capsule", args: [0.105, 0.88, 10, 18] },
  { key: "r_leg", region: "RIGHT_LEG", position: [-0.16, -0.46, 0], geometry: "capsule", args: [0.105, 0.88, 10, 18] },
];

function AnatomicalFigure({
  findings,
  canEdit,
  selectedFindingId,
  onSelectPoint,
  onSelectFinding,
}: Anatomy3dCanvasProps) {
  const groupRef = React.useRef<THREE.Group>(null);
  const dragging = React.useRef(false);
  const lastX = React.useRef(0);

  const fresnelMaterial = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color("#64748b") },
          uRimColor: { value: new THREE.Color("#38bdf8") },
        },
        vertexShader: FRESNEL_VERTEX,
        fragmentShader: FRESNEL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  React.useEffect(() => {
    return () => {
      fresnelMaterial.dispose();
    };
  }, [fresnelMaterial]);

  const handlePartClick = (region: string) => (event: ThreeEvent<MouseEvent>) => {
    if (!canEdit || !onSelectPoint) return;
    event.stopPropagation();
    const p = event.point;
    onSelectPoint({
      x: Number(p.x.toFixed(3)),
      y: Number(p.y.toFixed(3)),
      z: Number(p.z.toFixed(3)),
      bodyRegion: region,
    });
  };

  return (
    <group
      ref={groupRef}
      position={[0, -0.25, 0]}
      onPointerDown={(e) => {
        dragging.current = true;
        lastX.current = e.clientX;
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerLeave={() => {
        dragging.current = false;
      }}
      onPointerMove={(e) => {
        if (!dragging.current || !groupRef.current) return;
        const delta = e.clientX - lastX.current;
        lastX.current = e.clientX;
        groupRef.current.rotation.y += delta * 0.01;
      }}
    >
      {BODY_PARTS.map((part) => (
        <mesh
          key={part.key}
          position={part.position}
          rotation={part.rotation}
          material={fresnelMaterial}
          onClick={handlePartClick(part.region)}
        >
          {part.geometry === "sphere" && (
            <sphereGeometry args={part.args as [number, number, number]} />
          )}
          {part.geometry === "capsule" && (
            <capsuleGeometry args={part.args as [number, number, number, number]} />
          )}
          {part.geometry === "box" && (
            <boxGeometry args={part.args as [number, number, number]} />
          )}
        </mesh>
      ))}

      {findings.map((finding) => {
        const isSelected = selectedFindingId === finding.id;
        const color =
          finding.status === "RESOLVED"
            ? "#10b981"
            : SEVERITY_COLORS[finding.severity] ?? "#f59e0b";
        return (
          <mesh
            key={finding.id}
            position={[finding.coordX ?? 0, finding.coordY ?? 0.6, finding.coordZ ?? 0.25]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectFinding?.(finding.id);
            }}
          >
            <sphereGeometry args={[isSelected ? 0.075 : 0.055, 16, 16]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={isSelected ? 1.2 : 0.6}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export default function Anatomy3dCanvas(props: Anatomy3dCanvasProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.25, 3.6], fov: 42 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 5, 4]} intensity={0.9} />
      <AnatomicalFigure {...props} />
    </Canvas>
  );
}
