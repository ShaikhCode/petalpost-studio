"use client";

import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { DoubleSide, type Group } from "three";
import type { Gift } from "../lib/gift";
import { bouquet } from "./geometry";

type Props = { gift: Gift; onFail: () => void };

class SceneBoundary extends Component<{
  children: ReactNode;
  onFail: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Arrangement({ gift, onFail, low }: Props & { low: boolean }) {
  const group = useRef<Group>(null);
  const { gl, viewport, invalidate } = useThree();
  const { flowers, wrap, ribbon, tone } = gift;
  const geometry = useMemo(
    () => bouquet({ flowers, wrap, ribbon, tone }, low),
    [flowers, wrap, ribbon, tone, low],
  );
  const elapsed = useRef(2);
  const scale = Math.min(viewport.width / 3.93, viewport.height / 4.8);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = () => onFail();
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onFail]);
  useEffect(() => {
    elapsed.current = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 2
      : 0;
    invalidate();
  }, [geometry, invalidate]);

  useFrame((_, dt) => {
    if (!group.current || document.hidden) return;
    elapsed.current = Math.min(2, elapsed.current + dt);
    const t = elapsed.current / 2;
    const open = 1 - 0.16 * (1 - t) ** 6;
    group.current.scale.set(open, 1, open);
    group.current.rotation.z = 0.034 * Math.sin(7 * t) * (1 - t);
    if (t < 1) invalidate();
  });

  return (
    <group scale={scale}>
      <group ref={group}>
        <mesh geometry={geometry}>
          <meshStandardMaterial
            vertexColors
            side={DoubleSide}
            roughness={0.77}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function Scene({ gift, onFail }: Props) {
  const low =
    typeof window !== "undefined" &&
    (window.innerWidth < 720 || navigator.hardwareConcurrency <= 4);
  return (
    <SceneBoundary onFail={onFail}>
      <Canvas
        frameloop="demand"
        dpr={[1, low ? 1.15 : 1.65]}
        camera={{ position: [0, 2.2, 8], fov: 32, near: 0.1, far: 30 }}
        gl={{ antialias: !low, alpha: true, powerPreference: "low-power" }}
        fallback="WebGL unavailable"
        aria-label="Interactive bouquet. Drag to rotate."
      >
        <hemisphereLight args={["#fff5ed", "#dfcdc0", 1.35]} />
        <directionalLight
          position={[-4, 5, 3]}
          intensity={2.25}
          color="#fff5dc"
        />
        <directionalLight
          position={[3, 3, -4]}
          intensity={1.8}
          color="#ffefe6"
        />
        <Arrangement gift={gift} onFail={onFail} low={low} />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={0.52}
          maxPolarAngle={1.84}
        />
      </Canvas>
    </SceneBoundary>
  );
}
