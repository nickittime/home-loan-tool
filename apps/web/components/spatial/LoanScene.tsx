'use client';

import { Canvas, invalidate, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import {
  AdditiveBlending, BoxGeometry, Color, EdgesGeometry, type Group, type LineBasicMaterial, MathUtils,
  type Mesh, type MeshStandardMaterial, type Points,
} from 'three';
import { PRINCIPAL_SHARE, SAVED_SHARE } from './sample';

type Vec = [number, number, number];
const SIZE = 0.86;
const BLANK = new Color('#d9d9d6');
const BORROWED = new Color('#2dd4bf');
const INTEREST = new Color('#f59e0b');
const KEPT = new Color('#fafafa');

/** Repeatable pseudo-random number in [0, 1), so the scene looks the same on every visit. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Exactly 100 places: four floors of 20, a stepped roof of 16 and a chimney of 4. */
function housePlaces(): Vec[] {
  const places: Vec[] = [];
  const layer = (y: number, xs: number[]) => {
    for (const z of [-1.5, -0.5, 0.5, 1.5]) for (const x of xs) places.push([x, y, z]);
  };
  for (let floor = 0; floor < 4; floor++) layer(floor, [-2, -1, 0, 1, 2]);
  layer(4, [-1, 0, 1]);
  layer(5, [0]);
  for (let i = 0; i < 4; i++) places.push([2, 3.66 + i * 0.45, -1.5]);
  return places;
}

/** Four arrangements, one per chapter: loose, house, interest lifted off, part of the interest kept. */
function arrangements() {
  const house = housePlaces();
  const loose = house.map((_, i): Vec => [
    (noise(i) - 0.5) * 8.5, noise(i + 100) * 7 - 1, (noise(i + 200) - 0.5) * 6 - 2,
  ]);
  const split = house.map(([x, y, z], i): Vec => (i < PRINCIPAL_SHARE ? [x, y, z] : [x, y + 2.2, z]));
  const kept = split.map(([x, y, z], i): Vec => (
    i < 100 - SAVED_SHARE ? [x, y, z] : [x + 1.3 + noise(i) * 0.9, y + noise(i + 7) * 1.2 - 0.2, z + 0.8]
  ));
  return [loose, house, split, kept];
}

const colourAt = (chapter: number, i: number) => {
  if (chapter === 0) return BLANK;
  if (i < PRINCIPAL_SHARE) return BORROWED;
  return chapter === 3 && i >= 100 - SAVED_SHARE ? KEPT : INTEREST;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

function Blocks({ progress, drift }: { progress: MutableRefObject<number>; drift: boolean }) {
  const group = useRef<Group>(null);
  const places = useMemo(arrangements, []);
  const box = useMemo(() => new BoxGeometry(SIZE, SIZE, SIZE), []);
  const chimney = useMemo(() => new BoxGeometry(SIZE * 0.6, 0.42, SIZE * 0.6), []);
  const edges = useMemo(() => new EdgesGeometry(box), [box]);
  const chimneyEdges = useMemo(() => new EdgesGeometry(chimney), [chimney]);
  const shown = useRef(0);
  const clock = useRef(0);
  const { viewport, size } = useThree();
  const wide = size.width >= 880;

  useFrame(({ pointer }, delta) => {
    const g = group.current;
    if (!g) return;
    // With motion off the scene jumps straight to the chapter and holds still.
    shown.current = drift ? MathUtils.damp(shown.current, progress.current, 5, delta) : Math.round(progress.current);
    if (drift) clock.current += delta;
    const t = clock.current;
    const from = Math.min(2, Math.floor(shown.current));
    const mix = smooth(MathUtils.clamp(shown.current - from, 0, 1));
    const loose = 1 - MathUtils.clamp(shown.current, 0, 1);
    const lifted = MathUtils.clamp(shown.current - 1, 0, 1);

    g.children.forEach((child, i) => {
      const a = places[from]![i]!;
      const b = places[from + 1]![i]!;
      child.position.set(
        MathUtils.lerp(a[0], b[0], mix),
        MathUtils.lerp(a[1], b[1], mix) + Math.sin(t * 0.7 + i) * 0.18 * loose,
        MathUtils.lerp(a[2], b[2], mix),
      );
      child.rotation.set((noise(i + 300) * 3 + t * 0.12) * loose, (noise(i + 400) * 3 + t * 0.16) * loose, 0);
      const [solid, line] = child.children as [Mesh, Mesh];
      const material = solid.material as MeshStandardMaterial;
      material.color.copy(colourAt(from, i)).lerp(colourAt(from + 1, i), mix);
      material.emissive.copy(material.color);
      material.emissiveIntensity = MathUtils.lerp(0.04, 0.28, 1 - loose);
      material.opacity = MathUtils.lerp(0.08, 0.94, 1 - loose);
      (line.material as unknown as LineBasicMaterial).opacity = MathUtils.lerp(0.3, 0.5, 1 - loose);
    });

    const turn = -0.65 + (drift ? Math.sin(t * 0.22) * 0.22 + pointer.x * 0.25 : 0);
    g.rotation.y = drift ? MathUtils.damp(g.rotation.y, turn, 3, delta) : turn;
    g.rotation.x = 0.08 - (drift ? pointer.y * 0.08 : 0);
    const scale = (wide ? 1 : 0.62) * MathUtils.lerp(1, 0.84, lifted) * MathUtils.lerp(1, wide ? 0.9 : 0.8, loose);
    g.scale.setScalar(scale);
    g.position.set(
      wide ? viewport.width * (0.2 + 0.05 * loose) : 0,
      -MathUtils.lerp(2.6, 3.7, lifted) * scale + (wide ? 0 : viewport.height * (0.17 + 0.08 * loose)),
      0,
    );
  });

  return (
    <group ref={group}>
      {places[0]!.map((_, i) => (
        <group key={i}>
          <mesh geometry={i >= 96 ? chimney : box}>
            <meshStandardMaterial transparent roughness={0.3} metalness={0.35} />
          </mesh>
          <lineSegments geometry={i >= 96 ? chimneyEdges : edges}>
            <lineBasicMaterial color="#fafafa" transparent />
          </lineSegments>
        </group>
      ))}
    </group>
  );
}

/** Slowly drifting specks that give the empty space some depth. */
function Dust({ drift }: { drift: boolean }) {
  const points = useRef<Points>(null);
  const positions = useMemo(() => {
    const data = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) {
      data.set([(noise(i + 1) - 0.5) * 34, (noise(i + 501) - 0.5) * 20, (noise(i + 901) - 0.5) * 14 - 4], i * 3);
    }
    return data;
  }, []);
  useFrame((_, delta) => {
    if (!drift || !points.current) return;
    points.current.rotation.y += delta * 0.012;
    points.current.position.y = (points.current.position.y + delta * 0.08) % 1;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#fafafa" size={0.045} transparent opacity={0.65} depthWrite={false} blending={AdditiveBlending} />
    </points>
  );
}

export default function LoanScene({ progress, chapter, drift }: {
  progress: MutableRefObject<number>; chapter: number; drift: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Stop drawing once the scene has scrolled away.
  useEffect(() => {
    const el = host.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // When only drawing on demand, a new chapter has to ask for a frame.
  useEffect(() => invalidate(), [chapter, drift]);

  return (
    <div ref={host} className="scene-canvas">
      <Canvas
        camera={{ position: [0, 2.2, 18], fov: 34 }}
        dpr={[1, 1.75]}
        frameloop={drift && visible ? 'always' : 'demand'}
        gl={{ alpha: true, antialias: true }}
        style={{ touchAction: 'pan-y' }}
        eventSource={typeof document === 'undefined' ? undefined : document.body}
        eventPrefix="client"
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 8, 6]} intensity={2.1} />
        <pointLight position={[-7, 2, 4]} intensity={50} color="#fafafa" />
        <Blocks progress={progress} drift={drift} />
        <Dust drift={drift} />
      </Canvas>
    </div>
  );
}
