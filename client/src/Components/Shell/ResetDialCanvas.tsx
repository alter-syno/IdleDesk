"use client";

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { AuthDialStatus } from "@/Components/Shell/AuthDialContext";

export interface DialAgentRing {
  id: string;
  name: string;
  remainingRatio: number;
  color: string;
}

interface ResetDialCanvasProps {
  rings: DialAgentRing[];
  selectedId: string;
  onSelect: (id: string) => void;
  formProgress: number;
  formStatus: AuthDialStatus;
  paused: boolean;
  isDark: boolean;
  springBack?: boolean;
}

const ARC_START = Math.PI * 0.42;
const ARC_SPAN = Math.PI * 1.66;
const RING_RADII = [1.32, 1.0, 0.7, 0.42];
const RING_THICKNESS = [0.095, 0.085, 0.075, 0.068];

interface OpenArcMeshProps {
  radius: number;
  tube: number;
  ratio: number;
  color: string;
  trackColor: string;
  isSelected: boolean;
  dimmed: boolean;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
  wasDragged: () => boolean;
}

function OpenArcMesh({
  radius,
  tube,
  ratio,
  color,
  trackColor,
  isSelected,
  dimmed,
  onSelect,
  onHover,
  wasDragged,
}: OpenArcMeshProps) {
  const clamped = Math.max(0.04, Math.min(1, ratio));

  const trackGeo = useMemo(
    () => new THREE.TorusGeometry(radius, tube * 0.68, 16, 72, ARC_SPAN),
    [radius, tube]
  );
  const fillGeo = useMemo(
    () => new THREE.TorusGeometry(radius, tube, 20, 72, ARC_SPAN * clamped),
    [radius, tube, clamped]
  );
  const hitGeo = useMemo(
    () => new THREE.TorusGeometry(radius, tube * 3.2, 8, 48, ARC_SPAN),
    [radius, tube]
  );

  useEffect(() => {
    return () => {
      trackGeo.dispose();
      fillGeo.dispose();
      hitGeo.dispose();
    };
  }, [trackGeo, fillGeo, hitGeo]);

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (wasDragged()) return;
    onSelect();
  }

  return (
    <group rotation={[0, 0, ARC_START]}>
      <mesh geometry={trackGeo}>
        <meshStandardMaterial
          color={trackColor}
          roughness={0.65}
          metalness={0.1}
          transparent={dimmed}
          opacity={dimmed ? 0.35 : 1}
        />
      </mesh>
      <mesh geometry={fillGeo} position={[0, 0, isSelected ? 0.06 : 0.02]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 0.38 : dimmed ? 0.04 : 0.14}
          roughness={0.32}
          metalness={0.22}
          transparent={dimmed}
          opacity={dimmed ? 0.35 : 1}
        />
      </mesh>
      <mesh
        geometry={hitGeo}
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(true);
        }}
        onPointerOut={(event) => {
          event.stopPropagation();
          onHover(false);
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function DialScene({
  rings,
  selectedId,
  onSelect,
  formProgress,
  formStatus,
  paused,
  isDark,
  springBack = false,
}: ResetDialCanvasProps) {
  const groupRef = useRef<THREE.Group>(null);
  const dragRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    totalMove: number;
  }>({
    active: false,
    lastX: 0,
    lastY: 0,
    totalMove: 0,
  });
  const targetRotRef = useRef({ x: -0.1, y: -0.14 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const trackColor = isDark ? "#262932" : "#e2e5ec";
  const baseColor =
    formStatus === "error" ? "#ef4444" : formStatus === "success" ? "#16a34a" : "#2452f5";

  const baselineGeo = useMemo(() => new THREE.CapsuleGeometry(0.068, 2.25, 8, 16), []);
  const outerHaloGeo = useMemo(
    () =>
      new THREE.TorusGeometry(
        1.58,
        0.032,
        12,
        72,
        ARC_SPAN * Math.max(0.06, formStatus === "success" ? 1 : formProgress)
      ),
    [formProgress, formStatus]
  );

  useEffect(() => {
    return () => {
      baselineGeo.dispose();
      outerHaloGeo.dispose();
    };
  }, [baselineGeo, outerHaloGeo]);

  useEffect(() => {
    document.body.style.cursor = hoveredId ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredId]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    if (!paused && !dragRef.current.active && formStatus !== "error") {
      if (springBack) {
        targetRotRef.current.y = -0.08;
        targetRotRef.current.x = -0.08;
      } else {
        targetRotRef.current.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.2 - 0.1;
        targetRotRef.current.x = Math.cos(state.clock.elapsedTime * 0.35) * 0.07 - 0.1;
      }
    }

    const step = Math.min(1, delta * 5.5);
    grp.rotation.x += (targetRotRef.current.x - grp.rotation.x) * step;
    grp.rotation.y += (targetRotRef.current.y - grp.rotation.y) * step;
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.9 : 1.05} />
      <directionalLight position={[4, 5, 6]} intensity={isDark ? 1.15 : 1.3} />
      <directionalLight position={[-4, -3, 3]} intensity={0.4} color="#5bb8ff" />

      <group
        ref={groupRef}
        onPointerDown={(event) => {
          dragRef.current = {
            active: true,
            lastX: event.clientX,
            lastY: event.clientY,
            totalMove: 0,
          };
        }}
        onPointerMove={(event) => {
          if (!dragRef.current.active) return;
          const dx = event.clientX - dragRef.current.lastX;
          const dy = event.clientY - dragRef.current.lastY;
          dragRef.current.totalMove += Math.hypot(dx, dy);
          dragRef.current.lastX = event.clientX;
          dragRef.current.lastY = event.clientY;
          targetRotRef.current.y = Math.max(
            -0.65,
            Math.min(0.65, targetRotRef.current.y + dx * 0.008)
          );
          targetRotRef.current.x = Math.max(
            -0.4,
            Math.min(0.4, targetRotRef.current.x + dy * 0.008)
          );
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
      >
        <group position={[0, 0.28, 0]}>
          <group rotation={[0, 0, ARC_START]}>
            <mesh geometry={outerHaloGeo}>
              <meshStandardMaterial
                color={baseColor}
                emissive={baseColor}
                emissiveIntensity={0.22}
                roughness={0.35}
              />
            </mesh>
          </group>

          {rings.map((ring, idx) => {
            const isSel = ring.id === selectedId || hoveredId === ring.id;
            const hasActiveSelection = Boolean(selectedId) && rings.length > 1;
            return (
              <OpenArcMesh
                key={ring.id}
                radius={RING_RADII[idx] ?? 0.64}
                tube={RING_THICKNESS[idx] ?? 0.075}
                ratio={ring.remainingRatio}
                color={
                  formStatus === "error" && ring.id === selectedId
                    ? "#ef4444"
                    : isSel
                      ? "#2452f5"
                      : ring.color
                }
                trackColor={trackColor}
                isSelected={isSel}
                dimmed={hasActiveSelection && !isSel}
                onSelect={() => onSelect(ring.id)}
                onHover={(hovered) => setHoveredId(hovered ? ring.id : null)}
                wasDragged={() => dragRef.current.totalMove > 5}
              />
            );
          })}
        </group>

        <mesh geometry={baselineGeo} position={[0, -1.68, 0]} rotation={[0, 0, Math.PI / 2]}>
          <meshStandardMaterial
            color={baseColor}
            emissive={baseColor}
            emissiveIntensity={0.14}
            roughness={0.35}
            metalness={0.2}
          />
        </mesh>
      </group>
    </>
  );
}

export default function ResetDialCanvas(props: ResetDialCanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 6.4], fov: 40 }}
      frameloop={props.paused ? "demand" : "always"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      className="h-full w-full touch-none select-none"
    >
      <DialScene {...props} />
    </Canvas>
  );
}
