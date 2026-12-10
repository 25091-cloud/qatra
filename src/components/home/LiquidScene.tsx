"use client";

import { Environment, Lightformer, MeshDistortMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

type Drop = { mesh: THREE.Mesh | null; from: THREE.Vector3; born: number };

const glass = {
  color: "#b0061f",
  emissive: "#4a0010",
  emissiveIntensity: 0.6,
  roughness: 0.12,
  metalness: 0.05,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  sheen: 1,
  sheenColor: "#ff7a8c",
  sheenRoughness: 0.35,
  iridescence: 0.25,
  envMapIntensity: 2.2,
};

function Liquid({ pulseKey, mirror }: { pulseKey?: string | null; mirror?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const blob = useRef<THREE.Mesh>(null);
  const satellite = useRef<THREE.Mesh>(null);
  const drops = useRef<Drop[]>([]);
  const dropMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const swell = useRef(0);
  const first = useRef(true);

  // Each new donor launches a droplet that flies in and merges with the body.
  useEffect(() => {
    if (!pulseKey) return;
    if (first.current) {
      first.current = false;
    }
    const a = Math.random() * Math.PI * 2;
    const slot = drops.current.length % 3;
    drops.current[slot] = {
      mesh: dropMeshes.current[slot],
      from: new THREE.Vector3(Math.cos(a) * 4.2, Math.sin(a) * 2.6, 1.2),
      born: performance.now(),
    };
  }, [pulseKey]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, state.pointer.x * 0.5, 0.04);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -state.pointer.y * 0.3, 0.04);
      group.current.position.y = Math.sin(t * 0.6) * 0.08;
    }
    swell.current = Math.max(0, swell.current - dt * 0.8);
    if (blob.current) {
      const s = 1 + swell.current * 0.12;
      blob.current.scale.set(1.5 * s, 0.95 * s, 0.95 * s);
      blob.current.rotation.z = (mirror ? 0.35 : -0.35) + Math.sin(t * 0.3) * 0.08;
    }
    if (satellite.current) {
      satellite.current.position.set((mirror ? -1.75 : 1.75) + Math.cos(t * 0.5) * 0.15, 1.2 + Math.sin(t * 0.7) * 0.12, -0.4);
      satellite.current.rotation.z = 0.5 + Math.sin(t * 0.4) * 0.1;
    }
    const now = performance.now();
    drops.current.forEach((d, i) => {
      const m = dropMeshes.current[i];
      if (!d || !m) return;
      const p = Math.min(1, (now - d.born) / 1500);
      const ease = 1 - Math.pow(1 - p, 3);
      m.visible = p < 1;
      m.position.lerpVectors(d.from, new THREE.Vector3(0, 0, 0), ease);
      const s = 0.32 * (1 - Math.max(0, (p - 0.75) / 0.25));
      m.scale.setScalar(Math.max(0.001, s));
      if (p >= 1 && d.born) {
        d.born = 0;
        swell.current = 1;
      }
    });
  });

  return (
    <group ref={group}>
      <mesh ref={blob} rotation={[0.2, 0, -0.35]}>
        <icosahedronGeometry args={[1, 64]} />
        <MeshDistortMaterial {...glass} distort={0.38} speed={1.4} />
      </mesh>
      <mesh ref={satellite} scale={[0.5, 0.3, 0.3]}>
        <icosahedronGeometry args={[1, 32]} />
        <MeshDistortMaterial {...glass} distort={0.25} speed={2} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { dropMeshes.current[i] = el; }} visible={false}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshPhysicalMaterial {...glass} />
        </mesh>
      ))}
    </group>
  );
}

export default function LiquidScene({ pulseKey, reduced, mirror }: { pulseKey?: string | null; reduced?: boolean; mirror?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6.6], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={reduced ? "demand" : "always"}
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[-3, 4, 5]} intensity={2.2} color="#ffe3e7" />
      <directionalLight position={[4, -2, -3]} intensity={4} color="#ff2244" />
      <Liquid pulseKey={pulseKey} mirror={mirror} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
          <Lightformer form="rect" color="#ff2244" intensity={6} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={[8, 2, 1]} />
          <Lightformer form="rect" color="#ffd0d6" intensity={3} rotation-y={-Math.PI / 2} position={[5, 1, -1]} scale={[10, 1, 1]} />
          <Lightformer form="rect" color="#ff1f3d" intensity={5} rotation-y={-Math.PI / 2} position={[5, -2, -1]} scale={[10, 0.6, 1]} />
        </group>
      </Environment>
    </Canvas>
  );
}
