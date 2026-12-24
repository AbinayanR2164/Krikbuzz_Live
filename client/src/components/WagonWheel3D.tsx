import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { ShotVector } from "../lib/shotMap";

interface WagonWheel3DProps {
  shots: ShotVector[];
}

const FIELD_RADIUS = 5.2;

function ShotArc({ shot, isLatest }: { shot: ShotVector; isLatest: boolean }) {
  const { tubeGeo, endPos } = useMemo(() => {
    const start = new THREE.Vector3(0, 0.08, 0.35);
    const len = FIELD_RADIUS * shot.distance;
    const end = new THREE.Vector3(
      Math.cos(shot.angleRad) * len,
      0.08,
      Math.sin(shot.angleRad) * len
    );
    const mid = new THREE.Vector3(
      end.x * 0.52,
      0.16 + shot.height * 3.1,
      end.z * 0.52
    );
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const radius = isLatest ? 0.055 : shot.eventType === "6" || shot.eventType === "4" ? 0.04 : 0.025;
    const geo = new THREE.TubeGeometry(curve, 24, radius, 6, false);
    return { tubeGeo: geo, endPos: end };
  }, [shot, isLatest]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={shot.color}
          emissive={shot.color}
          emissiveIntensity={isLatest ? 0.65 : 0.28}
          transparent
          opacity={isLatest ? 1 : 0.78}
        />
      </mesh>
      <mesh position={[endPos.x, 0.11, endPos.z]}>
        <sphereGeometry args={[isLatest ? 0.14 : 0.09, 10, 10]} />
        <meshStandardMaterial
          color={shot.color}
          emissive={shot.color}
          emissiveIntensity={isLatest ? 0.9 : 0.35}
        />
      </mesh>
    </group>
  );
}

function StadiumField() {
  const ringGeo = useMemo(() => new THREE.RingGeometry(FIELD_RADIUS - 0.08, FIELD_RADIUS, 64), []);
  const innerRingGeo = useMemo(
    () => new THREE.RingGeometry(FIELD_RADIUS * 0.52 - 0.04, FIELD_RADIUS * 0.52, 48),
    []
  );

  useEffect(() => {
    return () => {
      ringGeo.dispose();
      innerRingGeo.dispose();
    };
  }, [ringGeo, innerRingGeo]);

  return (
    <group>
      {/* Turf oval */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[FIELD_RADIUS + 0.55, 64]} />
        <meshStandardMaterial color="#0F231B" roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Boundary rope */}
      <mesh geometry={ringGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <meshBasicMaterial color="#19C37D" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* 30-yard circle */}
      <mesh geometry={innerRingGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <meshBasicMaterial color="#9BB0A5" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Central pitch strip */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.58, 1.5]} />
        <meshStandardMaterial color="#C8B189" roughness={0.95} />
      </mesh>

      {/* Stumps (both ends) */}
      {[-0.68, 0.68].map((z) =>
        [-0.08, 0, 0.08].map((x) => (
          <mesh key={`${z}-${x}`} position={[x, 0.14, z]}>
            <cylinderGeometry args={[0.015, 0.015, 0.28, 6]} />
            <meshStandardMaterial color="#F2F7F4" />
          </mesh>
        ))
      )}
    </group>
  );
}

export default function WagonWheel3D({ shots }: WagonWheel3DProps) {
  const [hidden, setHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false
  );

  // Guardrail: pause render loop when tab is hidden
  useEffect(() => {
    function onVisibility() {
      setHidden(document.hidden);
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <div className="h-full w-full overflow-hidden rounded-xl bg-[#0D1311]">
      <Canvas
        dpr={[1, 2]}
        frameloop={hidden ? "never" : "always"}
        camera={{ position: [0, 6.2, 7.6], fov: 44 }}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        aria-hidden="true"
      >
        <color attach="background" args={["#0D1311"]} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[5, 9, 6]} intensity={1.3} />
        <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#19C37D" />

        <StadiumField />
        {shots.map((shot, idx) => (
          <ShotArc key={shot.seq} shot={shot} isLatest={idx === shots.length - 1} />
        ))}

        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          minDistance={5.5}
          maxDistance={13.5}
          maxPolarAngle={Math.PI / 2.25}
          minPolarAngle={0.28}
        />
      </Canvas>
    </div>
  );
}
