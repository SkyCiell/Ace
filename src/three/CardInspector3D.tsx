import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { CollectibleCardDef } from '../data/cards';
import { createCollectibleCardTextures } from './cardArt';
import { createCardEdgeGeometry, createCardFaceGeometry } from './geometries';

function InspectedCardMesh({
  card,
  flipped,
  dragRef,
}: {
  card: CollectibleCardDef;
  flipped: boolean;
  dragRef: React.MutableRefObject<{ rotX: number; rotY: number; zoom: number }>;
}) {
  const grpRef = useRef<THREE.Group>(null);
  const flipCur = useRef(0);
  const zoomCur = useRef(1.12);

  const { edgeGeo, faceGeo, goldMat, frontMat, backMat, cleanup } = useMemo(() => {
    const tex = createCollectibleCardTextures(card);
    const eGeo = createCardEdgeGeometry(2.5, 3.5, 0.068, 0.14);
    const fGeo = createCardFaceGeometry(2.47, 3.47, 0.132);
    const gMat = new THREE.MeshStandardMaterial({
      color: card.tier === 'Onyx' ? '#aaa5a5' : '#a88a63',
      metalness: 0.92,
      roughness: 0.24,
    });
    const frMat = new THREE.MeshStandardMaterial({
      map: tex.frontMap,
      metalness: 0.42,
      roughness: 0.42,
    });
    const bkMat = new THREE.MeshStandardMaterial({
      map: tex.backMap,
      metalness: 0.36,
      roughness: 0.48,
    });
    return {
      edgeGeo: eGeo,
      faceGeo: fGeo,
      goldMat: gMat,
      frontMat: frMat,
      backMat: bkMat,
      cleanup: () => {
        tex.dispose();
        eGeo.dispose();
        fGeo.dispose();
        gMat.dispose();
        frMat.dispose();
        bkMat.dispose();
      },
    };
  }, [card]);

  useEffect(() => cleanup, [cleanup]);

  useFrame((state, delta) => {
    if (!grpRef.current) return;
    const dt = Math.min(delta, 0.05);
    flipCur.current = THREE.MathUtils.damp(flipCur.current, flipped ? Math.PI : 0, 6.2, dt);
    zoomCur.current = THREE.MathUtils.damp(zoomCur.current, dragRef.current.zoom, 7.5, dt);
    grpRef.current.rotation.y = THREE.MathUtils.damp(
      grpRef.current.rotation.y,
      flipCur.current + dragRef.current.rotY,
      6.5,
      dt,
    );
    grpRef.current.rotation.x = THREE.MathUtils.damp(
      grpRef.current.rotation.x,
      dragRef.current.rotX,
      6.5,
      dt,
    );
    grpRef.current.scale.setScalar(zoomCur.current);
    grpRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.07;
  });

  return (
    <group ref={grpRef} scale={1.12}>
      <mesh geometry={edgeGeo} material={goldMat} />
      <mesh geometry={faceGeo} material={frontMat} position={[0, 0, 0.049]} />
      <mesh geometry={faceGeo} material={backMat} position={[0, 0, -0.049]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

export function CardInspector3D({
  card,
  flipped,
  onToggleFlip,
  dprCap = 1.5,
  antialias = true,
}: {
  card: CollectibleCardDef;
  flipped: boolean;
  onToggleFlip: () => void;
  dprCap?: number;
  antialias?: boolean;
}) {
  const dragRef = useRef({ rotX: 0, rotY: 0, zoom: 1.12 });
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const gesture = useRef<{
    pointerId: number;
    x: number;
    y: number;
    t: number;
    startRX: number;
    startRY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    dragRef.current = { rotX: 0, rotY: 0, zoom: 1.12 };
    pointers.current.clear();
    pinchStart.current = null;
    gesture.current = null;
  }, [card.id]);

  const pointerDist = () => {
    const pts = Array.from(pointers.current.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  };

  return (
    <div
      className="ace-inspector-canvas"
      role="group"
      tabIndex={0}
      aria-label={`Interactive 3D view of ${card.title}. Drag to rotate, swipe or press Space to flip, pinch or press plus and minus to zoom.`}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onToggleFlip();
        } else if (e.key === '+' || e.key === '=') {
          dragRef.current.zoom = Math.min(1.42, dragRef.current.zoom + 0.1);
        } else if (e.key === '-' || e.key === '_') {
          dragRef.current.zoom = Math.max(0.88, dragRef.current.zoom - 0.1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          dragRef.current.rotX = Math.max(-0.85, dragRef.current.rotX - 0.18);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          dragRef.current.rotX = Math.min(0.85, dragRef.current.rotX + 0.18);
        }
      }}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2) {
          gesture.current = null;
          pinchStart.current = { dist: Math.max(1, pointerDist()), zoom: dragRef.current.zoom };
          return;
        }
        gesture.current = {
          pointerId: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          t: performance.now(),
          startRX: dragRef.current.rotX,
          startRY: dragRef.current.rotY,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.current.size === 2 && pinchStart.current) {
          const ratio = pointerDist() / pinchStart.current.dist;
          dragRef.current.zoom = Math.max(0.88, Math.min(1.42, pinchStart.current.zoom * ratio));
          return;
        }

        const g = gesture.current;
        if (!g || g.pointerId !== e.pointerId) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) g.moved = true;
        dragRef.current.rotY = Math.max(-1.6, Math.min(1.6, g.startRY + dx * 0.01));
        dragRef.current.rotX = Math.max(-0.9, Math.min(0.9, g.startRX + dy * 0.008));
      }}
      onPointerUp={(e) => {
        const g = gesture.current;
        pointers.current.delete(e.pointerId);
        if (pointers.current.size < 2) pinchStart.current = null;
        if (g && g.pointerId === e.pointerId) {
          const dx = e.clientX - g.x;
          const dy = e.clientY - g.y;
          const elapsed = performance.now() - g.t;
          const isQuickSwipe = elapsed < 420 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25;
          if (!g.moved || isQuickSwipe) {
            if (isQuickSwipe) dragRef.current.rotY = 0;
            onToggleFlip();
          }
          gesture.current = null;
        }
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size < 2) pinchStart.current = null;
        if (gesture.current?.pointerId === e.pointerId) gesture.current = null;
      }}
      onWheel={(e) => {
        e.stopPropagation();
        dragRef.current.zoom = Math.max(0.88, Math.min(1.42, dragRef.current.zoom - e.deltaY * 0.0008));
      }}
    >
      <Canvas
        dpr={[1, dprCap]}
        camera={{ fov: 36, position: [0, 0, 7.2] }}
        gl={{ antialias, alpha: true }}
      >
        <ambientLight intensity={0.7} color="#3b1018" />
        <directionalLight position={[4, 5, 6]} intensity={2.6} color="#e8ddd0" />
        <directionalLight position={[-4, -2, -3]} intensity={2.2} color="#871d27" />
        <Environment resolution={128} frames={1} environmentIntensity={0.65}>
          <Lightformer form="rect" intensity={2.4} color="#e8ddd0" position={[4, 4, 4]} scale={[8, 4, 1]} target={[0, 0, 0]} />
          <Lightformer form="ring" intensity={2.0} color="#a88a63" position={[0, 6, -2]} scale={8} rotation={[Math.PI / 2, 0, 0]} />
        </Environment>
        <InspectedCardMesh card={card} flipped={flipped} dragRef={dragRef} />
      </Canvas>
    </div>
  );
}
