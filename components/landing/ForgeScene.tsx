'use client';

/**
 * Hero: one Flutter screen, exploded into its widget tree (the lecture's own
 * "one screen, two views"): MaterialApp → Scaffold → Center → Text, floating
 * over molten metal with sparks rising. `spread` (0..1) is driven by GSAP from
 * outside: 1 = exploded tree, 0 = layers pressed together into one phone.
 */

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Sparkles } from '@react-three/drei';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import * as THREE from 'three';

type Layer = {
  label: string;
  code: string;
  color: string;
  edge: string;
};

const LAYERS: Layer[] = [
  {
    label: 'MaterialApp',
    code: 'MaterialApp(home: …)',
    color: '#141e33',
    edge: '#3a4a70',
  },
  {
    label: 'Scaffold',
    code: 'Scaffold(appBar: …, body: …)',
    color: '#172340',
    edge: '#5e8bff',
  },
  {
    label: 'Center',
    code: 'Center(child: …)',
    color: '#1b2847',
    edge: '#a57cf0',
  },
  {
    label: "Text('Hello World')",
    code: "Text('Hello World')",
    color: '#1f2c4f',
    edge: '#ff6a2b',
  },
];

const W = 1.9;
const H = 3.7;
const GAP = 0.62;

function Molten() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,214,140,1)');
    grd.addColorStop(0.25, 'rgba(255,143,77,0.95)');
    grd.addColorStop(0.55, 'rgba(255,106,43,0.45)');
    grd.addColorStop(1, 'rgba(255,106,43,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = 1 + Math.sin(clock.elapsedTime * 1.3) * 0.04;
    ref.current.scale.set(s, s, 1);
  });
  return (
    <mesh ref={ref} position={[0, -2.35, -0.6]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[6, 6]} />
      <meshBasicMaterial
        map={tex}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

function Screen() {
  // The top layer is a real little app screen: app bar, text, button.
  return (
    <group position={[0, 0, 0.035]}>
      <mesh position={[0, H / 2 - 0.32, 0]}>
        <planeGeometry args={[W - 0.16, 0.42]} />
        <meshStandardMaterial
          color="#5e8bff"
          emissive="#2a4cb0"
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, -0.95, 0]}>
        <planeGeometry args={[0.9, 0.26]} />
        <meshStandardMaterial
          color="#ff6a2b"
          emissive="#ff6a2b"
          emissiveIntensity={0.8}
        />
      </mesh>
    </group>
  );
}

function Stack({
  spread,
  pointer,
  reduced,
  labels,
}: {
  spread: MutableRefObject<number>;
  pointer: MutableRefObject<{ x: number; y: number }>;
  reduced: boolean;
  labels: MutableRefObject<(HTMLDivElement | null)[]>;
}) {
  const group = useRef<THREE.Group>(null);
  const layers = useRef<(THREE.Group | null)[]>([]);
  const { size, camera } = useThree();
  const narrow = size.width < 520;
  const anchor = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = spread.current;
    // Exploded: tilted isometric view. Pressed: facing the viewer like a phone.
    const tiltX =
      THREE.MathUtils.lerp(-0.05, -0.62, s) + pointer.current.y * 0.12;
    const tiltY = THREE.MathUtils.lerp(0, 0.62, s) + pointer.current.x * 0.22;
    const k = reduced ? 1 : Math.min(1, dt * 4);
    g.rotation.x += (tiltX - g.rotation.x) * k;
    g.rotation.y += (tiltY - g.rotation.y) * k;
    layers.current.forEach((l, i) => {
      if (l) l.position.z = (i - (LAYERS.length - 1) / 2) * GAP * s;
    });
    // Labels are plain DOM nodes over the canvas, placed by projecting each
    // layer's top-right corner to the screen (and kept inside the frame).
    g.updateMatrixWorld();
    labels.current.forEach((el, i) => {
      const layer = layers.current[i];
      if (!el || !layer) return;
      anchor.set(W / 2 + 0.08, H / 2 - 0.3, 0);
      layer.localToWorld(anchor);
      anchor.project(camera);
      const x = Math.min(
        ((anchor.x + 1) / 2) * size.width + 8,
        size.width - el.offsetWidth - 6
      );
      const y = ((1 - anchor.y) / 2) * size.height - el.offsetHeight / 2;
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      el.style.opacity = String(Math.max(0, (s - 0.35) / 0.65));
    });
  });

  return (
    <group ref={group} scale={narrow ? 0.78 : 1}>
      {LAYERS.map((layer, i) => (
        <group key={layer.label} ref={(el) => void (layers.current[i] = el)}>
          <RoundedBox args={[W, H, 0.05]} radius={0.16} smoothness={4}>
            <meshPhysicalMaterial
              color={layer.color}
              metalness={0.55}
              roughness={0.32}
              clearcoat={0.6}
              clearcoatRoughness={0.4}
              transparent
              opacity={i === LAYERS.length - 1 ? 1 : 0.82}
            />
          </RoundedBox>
          {/* Glowing edge: the layer's temper color. */}
          <lineSegments position={[0, 0, 0.027]}>
            <edgesGeometry
              args={[new THREE.PlaneGeometry(W - 0.02, H - 0.02)]}
            />
            <lineBasicMaterial color={layer.edge} transparent opacity={0.9} />
          </lineSegments>
          {i === LAYERS.length - 1 && <Screen />}
        </group>
      ))}
    </group>
  );
}

export default function ForgeScene({
  spread,
  reduced,
}: {
  spread: MutableRefObject<number>;
  reduced: boolean;
}) {
  const pointer = useRef({ x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  // Stop rendering when the hero is scrolled away (battery, laptops in class).
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrap}
      className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black_78%,transparent)]"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.2, 8.2], fov: 38 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        frameloop={reduced || !visible ? 'demand' : 'always'}
      >
        <ambientLight intensity={0.55} />
        <directionalLight
          position={[3, 5, 6]}
          intensity={1.4}
          color="#dfe8ff"
        />
        <pointLight
          position={[0, -2.6, 1.2]}
          intensity={28}
          distance={9}
          color="#ff7a33"
        />
        <pointLight
          position={[-3, 2, 3]}
          intensity={10}
          distance={10}
          color="#5e8bff"
        />
        <Stack
          spread={spread}
          pointer={pointer}
          reduced={reduced}
          labels={labels}
        />
        <Molten />
        <Sparkles
          count={reduced ? 0 : 70}
          scale={[4.5, 5, 2.5]}
          position={[0, -0.6, 0]}
          size={3.2}
          speed={0.9}
          color="#ffb27a"
          opacity={0.9}
          noise={[0.4, 1.4, 0.4]}
        />
      </Canvas>
      {LAYERS.map((layer, i) => (
        <div
          key={layer.label}
          ref={(el) => void (labels.current[i] = el)}
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border bg-bg/85 px-2.5 py-1 font-mono text-[12px] text-muted opacity-0 backdrop-blur-sm will-change-transform"
          style={{ borderColor: layer.edge }}
        >
          {layer.code}
        </div>
      ))}
    </div>
  );
}
