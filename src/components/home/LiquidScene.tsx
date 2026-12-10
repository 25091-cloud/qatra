"use client";

import { Environment, Lightformer, MeshDistortMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";

type Drop = { from: THREE.Vector3; born: number };

/** A blood drop: rounded bottom, pointed tip, spun around its axis. */
function useDropGeometry(lite: boolean) {
  return useMemo(() => {
    const steps = lite ? 40 : 72;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI;
      // classic teardrop curve, tip on top
      const x = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15) * 0.86;
      const y = Math.cos(t) * 1.15;
      pts.push(new THREE.Vector2(Math.max(x, 0.0001), y));
    }
    const g = new THREE.LatheGeometry(pts, lite ? 48 : 96);
    g.computeVertexNormals();
    return g;
  }, [lite]);
}

function material(lite: boolean) {
  return {
    color: "#b0061f",
    emissive: "#4a0010",
    emissiveIntensity: 0.6,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 2.2,
    ...(lite ? {} : { sheen: 1, sheenColor: "#ff7a8c", sheenRoughness: 0.35, iridescence: 0.2 }),
  };
}

function Scene({ pulseKey, mirror, lite }: { pulseKey?: string | null; mirror?: boolean; lite: boolean }) {
  const geo = useDropGeometry(lite);
  const mat = material(lite);
  const group = useRef<THREE.Group>(null);
  const main = useRef<THREE.Mesh>(null);
  const satellite = useRef<THREE.Mesh>(null);
  const drops = useRef<(Drop | null)[]>([null, null, null]);
  const dropMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const nextSlot = useRef(0);
  const swell = useRef(0);
  const target = useMemo(() => new THREE.Vector3(0, 0.1, 0), []);

  // Each new donor launches a small drop that falls into the big one.
  useEffect(() => {
    if (!pulseKey) return;
    const a = Math.random() * Math.PI - Math.PI; // from above-ish
    drops.current[nextSlot.current] = {
      from: new THREE.Vector3(Math.cos(a) * 3.2, 3 + Math.random(), 0.8),
      born: performance.now(),
    };
    nextSlot.current = (nextSlot.current + 1) % 3;
  }, [pulseKey]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, state.pointer.x * 0.45, 0.04);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -state.pointer.y * 0.2, 0.04);
      group.current.position.y = Math.sin(t * 0.8) * 0.08;
    }
    swell.current = Math.max(0, swell.current - dt * 0.9);
    if (main.current) {
      const s = 1.25 * (1 + swell.current * 0.08);
      // a soft "breath" squash like a liquid
      main.current.scale.set(s * (1 + Math.sin(t * 1.6) * 0.015), s * (1 - Math.sin(t * 1.6) * 0.015), s);
      main.current.rotation.y = t * 0.25;
      main.current.rotation.z = (mirror ? 0.12 : -0.12) + Math.sin(t * 0.5) * 0.04;
    }
    if (satellite.current) {
      satellite.current.position.set((mirror ? -1.35 : 1.35) + Math.cos(t * 0.6) * 0.1, 1.3 + Math.sin(t * 0.9) * 0.12, -0.6);
      satellite.current.rotation.z = (mirror ? 0.3 : -0.3) + Math.sin(t * 0.7) * 0.1;
    }
    const now = performance.now();
    drops.current.forEach((d, i) => {
      const m = dropMeshes.current[i];
      if (!m) return;
      if (!d) {
        m.visible = false;
        return;
      }
      const p = Math.min(1, (now - d.born) / 1400);
      const ease = p * p * (3 - 2 * p);
      m.visible = p < 1;
      m.position.lerpVectors(d.from, target, ease);
      m.scale.setScalar(Math.max(0.001, 0.3 * (1 - Math.max(0, (p - 0.8) / 0.2))));
      if (p >= 1) {
        drops.current[i] = null;
        swell.current = 1;
      }
    });
  });

  return (
    <group ref={group}>
      <mesh ref={main} geometry={geo}>
        <MeshDistortMaterial {...mat} distort={lite ? 0.08 : 0.12} speed={1.6} />
      </mesh>
      <mesh ref={satellite} geometry={geo} scale={0.32}>
        <meshPhysicalMaterial {...mat} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { dropMeshes.current[i] = el; }} geometry={geo} visible={false}>
          <meshPhysicalMaterial {...mat} />
        </mesh>
      ))}
    </group>
  );
}

/** If WebGL fails (old phone, lost context), show nothing rather than break the page. */
class SafeBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function LiquidScene({
  pulseKey,
  reduced,
  mirror,
  fallback,
}: {
  pulseKey?: string | null;
  reduced?: boolean;
  mirror?: boolean;
  fallback: ReactNode;
}) {
  const lite = useMemo(
    () =>
      typeof window !== "undefined" &&
      (window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4),
    [],
  );
  const ok = useMemo(() => typeof window !== "undefined" && hasWebGL(), []);
  if (!ok) return <>{fallback}</>;

  return (
    <SafeBoundary fallback={fallback}>
      <Canvas
        dpr={lite ? [1, 1.25] : [1, 1.75]}
        camera={{ position: [0, 0, 6.4], fov: 38 }}
        gl={{ antialias: !lite, alpha: true, powerPreference: lite ? "low-power" : "high-performance" }}
        frameloop={reduced ? "demand" : "always"}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault());
        }}
      >
        <ambientLight intensity={0.25} />
        <directionalLight position={[-3, 4, 5]} intensity={2.2} color="#ffe3e7" />
        <directionalLight position={[4, -2, -3]} intensity={4} color="#ff2244" />
        <Scene pulseKey={pulseKey} mirror={mirror} lite={lite} />
        <Environment resolution={lite ? 128 : 256}>
          <group rotation={[-Math.PI / 3, 0, 1]}>
            <Lightformer form="circle" intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
            <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
            <Lightformer form="rect" color="#ff2244" intensity={6} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={[8, 2, 1]} />
            <Lightformer form="rect" color="#ffd0d6" intensity={3} rotation-y={-Math.PI / 2} position={[5, 1, -1]} scale={[10, 1, 1]} />
            <Lightformer form="rect" color="#ff1f3d" intensity={5} rotation-y={-Math.PI / 2} position={[5, -2, -1]} scale={[10, 0.6, 1]} />
          </group>
        </Environment>
      </Canvas>
    </SafeBoundary>
  );
}
