"use client";

import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Shadow } from "@react-three/drei";
import { DoubleSide, type Group, type MeshStandardMaterial } from "three";
import type { Gift } from "../lib/gift";
import { bouquet } from "./geometry";

type Props = { gift: Gift; onFail: () => void };

// Keep Three's standard lighting and color management. Use the coordinates
// of each individual petal instead of a repeated texture over the entire head.
const botanicalFinish: MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  shader.vertexShader =
    "attribute vec4 botanical; varying vec4 vPatch;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vPatch = vec4(botanical.xy / 255., botanical.zw);
    `,
    );
  shader.fragmentShader =
    `
    varying vec4 vPatch;
    float grain(vec2 p) {
      vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973));
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
  ` +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float x = vPatch.x * 2. - 1.;
      float t = vPatch.y;
      float kind = vPatch.z;
      float seed = vPatch.w;
      vec2 st = vPatch.xy;
      float fuzz = grain(floor(st * 122.) + seed);
      diffuseColor.rgb *= 0.96 + 0.08 * fuzz;
      if (kind > 0.5 && kind < 2.5) {
        // Small branching ridges and the lighter, thinner petal rim.
        float vein = x * (22. - 6. * t) + 0.32 * sin(seed + t * 9. + x * 5.);
        float visibility = 1. - smoothstep(0.23, 1., fwidth(vein));
        float ridge = 1. - smoothstep(0., 0.19, abs(fract(vein) - 0.5));
        diffuseColor.rgb *= 1. - 0.115 * ridge * visibility;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., 0.87, 0.79),
          0.08 * smoothstep(0.89, 1., t));
        if (kind > 1.5) {
          vec2 cell = st * vec2(11., 22.) + seed;
          vec2 jitter = vec2(grain(floor(cell)), grain(floor(cell) + 41.));
          float spot = 1. - smoothstep(0.06, 0.22, length(fract(cell) - 0.19 - 0.62 * jitter));
          float throat = (1. - smoothstep(0.22, 0.65, t)) * (1. - smoothstep(0.22, 0.8, abs(x)));
          diffuseColor.rgb *= mix(vec3(1.), vec3(0.93, 0.79, 0.38), throat);
          diffuseColor.rgb *= mix(vec3(1.), vec3(0.39, 0.12, 0.05), spot * throat);
        }
      } else if (kind > 2.5 && kind < 3.5) {
        float midrib = 1. - smoothstep(0.01, 0.065, abs(x));
        float vein = fract(t * 13. - 2.3 * abs(x) + 0.22 * sin(9. * t + seed));
        diffuseColor.rgb *= 1. + 0.63 * midrib + 0.24 * (1. - smoothstep(0., 0.14, abs(vein - 0.5)));
      }
    `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
      #include <roughnessmap_fragment>
      roughnessFactor = kind > 3.5 ? 0.41 : (kind > 2.5 ? 0.61 : roughnessFactor);
    `,
      )
      .replace(
        "#include <aomap_fragment>",
        `
      #include <aomap_fragment>
      // Approximate diffuse transmission on the thin parts of backlit petals.
      if (kind > 0.5 && kind < 2.5) {
        float back = max(0., -dot(normal, directionalLights[0].direction));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., 0.81, 0.68) * back * (0.04 + 0.24 * t);
      }
    `,
      );
};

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
  const shadowDirty = useRef(true);
  const scale = Math.min(viewport.width / 3.93, viewport.height / 5.2);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    // Orbiting moves only the camera. Reuse the light's depth map until
    // the bouquet itself changes, including the final reduced-motion pose.
    shadowDirty.current = true;
    invalidate();
  }, [geometry, scale, invalidate]);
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

  useFrame((state, dt) => {
    if (!group.current || document.hidden) return;
    state.gl.shadowMap.autoUpdate = false;
    state.gl.shadowMap.needsUpdate = elapsed.current < 2 || shadowDirty.current;
    shadowDirty.current = false;
    elapsed.current = Math.min(2, elapsed.current + dt);
    const t = elapsed.current / 2;
    const open = 1 - 0.16 * (1 - t) ** 6;
    group.current.scale.set(open, 1, open);
    group.current.rotation.z = 0.034 * Math.sin(7 * t) * (1 - t);
    if (t < 1) invalidate();
  });

  return (
    <group scale={scale}>
      <Shadow
        position={[0.08, -2.04, 0]}
        scale={[2.3, 1.35, 1]}
        color="#533b25"
        opacity={0.22}
      />
      <group ref={group}>
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial
            onBeforeCompile={botanicalFinish}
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
        shadows="percentage"
        frameloop="demand"
        dpr={[1, low ? 1.15 : 1.65]}
        camera={{ position: [0, 2.2, 8], fov: 32, near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        fallback="WebGL unavailable"
        aria-label="Interactive bouquet. Drag to rotate."
      >
        <hemisphereLight args={["#f2f6ff", "#eddbc3", 1.05]} />
        <directionalLight
          position={[-3, 5, 3]}
          intensity={2.68}
          color="#fff2db"
          castShadow
          shadow-mapSize-width={low ? 512 : 1024}
          shadow-mapSize-height={low ? 512 : 1024}
          shadow-camera-left={-2.6}
          shadow-camera-right={2.6}
          shadow-camera-top={2.6}
          shadow-camera-bottom={-2.6}
          shadow-camera-near={3}
          shadow-camera-far={10}
          shadow-bias={-0.00035}
          shadow-normalBias={0.009}
          shadow-radius={low ? 2 : 4}
          shadow-intensity={0.78}
        />
        <directionalLight
          position={[3, 3, -4]}
          intensity={1.48}
          color="#fff1ec"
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
