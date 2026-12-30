import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { worldState, realmFromZ, setActiveRealmIfChanged } from '../state/experienceStore';
import { ambientAudio } from '../audio/ambientAudio';

// Authoritative monotonic scroll-to-Z keyframes with exact start and end states per realm
export const SCROLL_CAMERA_KEYS: { p: number; z: number; x: number; pitch: number }[] = [
  { p: 0.0, z: 10.6, x: 0.0, pitch: -0.02 },
  { p: 0.23, z: -29.5, x: -0.5, pitch: -0.05 },
  { p: 0.455, z: -74.0, x: 0.7, pitch: -0.04 },
  { p: 0.68, z: -118.2, x: -0.7, pitch: -0.05 },
  { p: 0.87, z: -162.8, x: 0.4, pitch: -0.05 },
  { p: 1.0, z: -186.6, x: 0.0, pitch: -0.34 },
];

function evaluateCameraKey(p: number): { z: number; x: number; pitch: number } {
  const clamped = Math.max(0, Math.min(1, p));
  for (let i = 0; i < SCROLL_CAMERA_KEYS.length - 1; i++) {
    const a = SCROLL_CAMERA_KEYS[i];
    const b = SCROLL_CAMERA_KEYS[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const u = (clamped - a.p) / Math.max(0.0001, b.p - a.p);
      return {
        z: THREE.MathUtils.lerp(a.z, b.z, u),
        x: THREE.MathUtils.lerp(a.x, b.x, u),
        pitch: THREE.MathUtils.lerp(a.pitch, b.pitch, u),
      };
    }
  }
  const last = SCROLL_CAMERA_KEYS[SCROLL_CAMERA_KEYS.length - 1];
  return { z: last.z, x: last.x, pitch: last.pitch };
}

const OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: -1.35, z: -44, r: 2.3 },
  { x: 1.45, z: -88, r: 2.1 },
  { x: -1.1, z: -132, r: 2.1 },
  { x: 1.25, z: -176, r: 2.0 },
  { x: 0, z: -195.2, r: 2.8 },
];

export function ExplorationRig({ onReady }: { onReady: () => void }) {
  const { camera, gl, size } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const readyFired = useRef(false);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const lastRealmRef = useRef(worldState.activeRealm);
  const userLookOffsetYaw = useRef(0);
  const userLookOffsetPitch = useRef(0);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    pointerType: string;
    axis: 'none' | 'look' | 'scroll';
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  }>({
    active: false,
    pointerId: -1,
    pointerType: 'mouse',
    axis: 'none',
    x: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT') return;
      if (e.code === 'KeyR') {
        userLookOffsetYaw.current = 0;
        userLookOffsetPitch.current = 0;
        worldState.scrollOffsetX = 0;
        worldState.scrollOffsetZ = 0;
        return;
      }
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    // Never intercept wheel or vertical touch events so native scroll and Lenis remain authoritative.
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (dragRef.current.active) return;
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        axis: e.pointerType === 'mouse' ? 'look' : 'none',
        x: e.clientX,
        y: e.clientY,
        yaw: userLookOffsetYaw.current,
        pitch: userLookOffsetPitch.current,
      };
      worldState.isDraggingLook = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      worldState.targetPointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      worldState.targetPointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      const d = dragRef.current;
      if (!d.active || e.pointerId !== d.pointerId) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;

      // On touch/pen, lock intent once movement crosses threshold so vertical scrolls never spin the camera.
      if (d.axis === 'none') {
        if (Math.hypot(dx, dy) < 8) return;
        d.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'look' : 'scroll';
      }
      if (d.axis !== 'look') return;

      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        worldState.isDraggingLook = true;
      }
      const sensX = d.pointerType === 'touch' ? 0.0052 : 0.0042;
      const sensY = d.pointerType === 'touch' ? 0.0036 : 0.0032;
      userLookOffsetYaw.current = Math.max(-0.95, Math.min(0.95, d.yaw - dx * sensX));
      userLookOffsetPitch.current = Math.max(-0.36, Math.min(0.32, d.pitch - dy * sensY));
    };
    const endDrag = (e: PointerEvent) => {
      if (dragRef.current.active && e.pointerId !== dragRef.current.pointerId) return;
      dragRef.current.active = false;
      dragRef.current.axis = 'none';
      setTimeout(() => {
        worldState.isDraggingLook = false;
      }, 24);
    };
    const onDblClick = () => {
      userLookOffsetYaw.current = 0;
      userLookOffsetPitch.current = 0;
      worldState.scrollOffsetX = 0;
      worldState.scrollOffsetZ = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    dom.addEventListener('dblclick', onDblClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      dom.removeEventListener('dblclick', onDblClick);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!readyFired.current) {
      readyFired.current = true;
      onReady();
    }

    worldState.pointerX = THREE.MathUtils.damp(worldState.pointerX, worldState.targetPointerX, 5.5, dt);
    worldState.pointerY = THREE.MathUtils.damp(worldState.pointerY, worldState.targetPointerY, 5.5, dt);

    // Tight damping synchronized directly to normalized scroll progress prevents lingering camera drift
    const prevP = worldState.progress;
    const dampLambda = worldState.reducedMotion ? 50 : 12;
    worldState.progress = THREE.MathUtils.damp(worldState.progress, worldState.rawProgress, dampLambda, dt);
    const deltaP = worldState.progress - prevP;
    const speedP = deltaP / Math.max(dt, 0.008);
    worldState.velocity = THREE.MathUtils.damp(worldState.velocity, Math.max(-2.5, Math.min(2.5, speedP * 2.4)), 8.5, dt);
    worldState.absVelocity = Math.min(1, Math.abs(worldState.velocity) * 0.42);

    const key = evaluateCameraKey(worldState.progress);

    // Gentle local WASD/Arrow sidestepping inside the current chamber without overriding vertical scroll
    const keys = keysRef.current;
    let moveF = 0;
    let moveR = 0;
    if (keys.has('KeyW') || worldState.touchForward) moveF += 1;
    if (keys.has('KeyS') || worldState.touchBack) moveF -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight') || worldState.touchRight) moveR += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft') || worldState.touchLeft) moveR -= 1;

    forwardVec.set(-Math.sin(worldState.yaw), 0, -Math.cos(worldState.yaw)).normalize();
    rightVec.set(Math.cos(worldState.yaw), 0, -Math.sin(worldState.yaw)).normalize();

    if (moveF !== 0 || moveR !== 0) {
      worldState.moveGoal = null;
      const len = Math.hypot(moveF, moveR);
      const localSpeed = 6.2;
      worldState.scrollOffsetX += ((forwardVec.x * moveF + rightVec.x * moveR) / len) * localSpeed * dt;
      worldState.scrollOffsetZ += ((forwardVec.z * moveF + rightVec.z * moveR) / len) * localSpeed * dt;
    } else if (worldState.moveGoal) {
      const dx = worldState.moveGoal.ox - worldState.scrollOffsetX;
      const dz = worldState.moveGoal.oz - worldState.scrollOffsetZ;
      const d = Math.hypot(dx, dz);
      if (d < 0.15) {
        worldState.moveGoal = null;
      } else {
        const s = Math.min(d, 7.5 * dt);
        worldState.scrollOffsetX += (dx / d) * s;
        worldState.scrollOffsetZ += (dz / d) * s;
      }
    }

    // Smoothly relax local lateral exploration back toward corridor center while actively scrolling fast
    if (Math.abs(deltaP) > 0.0025 && moveF === 0 && moveR === 0) {
      worldState.scrollOffsetX = THREE.MathUtils.damp(worldState.scrollOffsetX, 0, 2.8, dt);
      worldState.scrollOffsetZ = THREE.MathUtils.damp(worldState.scrollOffsetZ, 0, 2.8, dt);
      userLookOffsetYaw.current = THREE.MathUtils.damp(userLookOffsetYaw.current, 0, 2.6, dt);
      userLookOffsetPitch.current = THREE.MathUtils.damp(userLookOffsetPitch.current, 0, 2.6, dt);
    }

    // Clamp local room offset so player stays grounded inside the chamber bounds
    worldState.scrollOffsetX = Math.max(-5.8, Math.min(5.8, worldState.scrollOffsetX));
    worldState.scrollOffsetZ = Math.max(-4.5, Math.min(4.5, worldState.scrollOffsetZ));

    const aspect = size.width / Math.max(1, size.height);
    worldState.aspect = aspect;
    worldState.isPortrait = aspect < 1.0;

    // Gentle FOV & pullback adaptation keeps every chamber and altar framed in portrait & wide screens.
    const perspCam = camera as THREE.PerspectiveCamera;
    if (perspCam.isPerspectiveCamera) {
      const targetFov =
        aspect < 0.62 ? 62 : aspect < 0.85 ? 56 : aspect < 1.15 ? 52 : aspect > 2.0 ? 44 : aspect >= 1.65 ? 46 : 48;
      if (Math.abs(perspCam.fov - targetFov) > 0.08) {
        perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFov, 8, dt);
        perspCam.updateProjectionMatrix();
      }
    }

    // Apply proportional pullback across all realms when narrow portrait screens crop side sculptures.
    const narrowFactor = Math.max(0, 1.18 - aspect);
    const altarEase = worldState.progress > 0.9 ? 0.55 : 0.72;
    const portraitPull = narrowFactor * 5.2 * (worldState.progress < 0.14 ? 1.0 : altarEase);

    let camX = key.x + worldState.scrollOffsetX;
    let camZ = key.z + worldState.scrollOffsetZ + portraitPull;

    for (const obs of OBSTACLES) {
      const dx = camX - obs.x;
      const dz = camZ - obs.z;
      const d = Math.hypot(dx, dz);
      if (d < obs.r && d > 0.001) {
        camX = obs.x + (dx / d) * obs.r;
        camZ = obs.z + (dz / d) * obs.r;
      }
    }

    worldState.px = camX;
    worldState.pz = camZ;

    worldState.targetYaw = userLookOffsetYaw.current;
    worldState.targetPitch = Math.max(-0.55, Math.min(0.42, key.pitch + userLookOffsetPitch.current));
    worldState.yaw = THREE.MathUtils.damp(worldState.yaw, worldState.targetYaw, 9.0, dt);
    worldState.pitch = THREE.MathUtils.damp(worldState.pitch, worldState.targetPitch, 9.0, dt);

    const active = realmFromZ(worldState.pz);
    if (active !== lastRealmRef.current) {
      lastRealmRef.current = active;
      if (setActiveRealmIfChanged(active)) {
        ambientAudio.setRealm(active);
      }
    }
    ambientAudio.updateScrollEnergy(worldState.absVelocity);

    const introPull = (1 - worldState.introProgress) * (worldState.reducedMotion ? 0 : 1.9);
    const swayX = worldState.reducedMotion ? 0 : worldState.pointerX * 0.16;
    const swayY = worldState.reducedMotion ? 0 : worldState.pointerY * 0.09;

    camera.position.set(camX + swayX, worldState.py - swayY, camZ + introPull);
    lookTarget.set(
      camera.position.x - Math.sin(worldState.yaw) * Math.cos(worldState.pitch) * 10,
      camera.position.y + Math.sin(worldState.pitch) * 10,
      camera.position.z - Math.cos(worldState.yaw) * Math.cos(worldState.pitch) * 10,
    );
    camera.lookAt(lookTarget);
  });

  // Floor plane permits subtle local sidestep clicks inside the chamber without changing vertical scroll
  return (
    <mesh
      position={[0, -4.38, -94]}
      rotation={[-Math.PI / 2, 0, 0]}
      visible={false}
      onClick={(e) => {
        if (worldState.isDraggingLook) return;
        const key = evaluateCameraKey(worldState.progress);
        worldState.moveGoal = {
          ox: Math.max(-5.5, Math.min(5.5, e.point.x - key.x)),
          oz: Math.max(-4.2, Math.min(4.2, e.point.z - key.z)),
        };
      }}
    >
      <planeGeometry args={[28, 224]} />
      <meshBasicMaterial />
    </mesh>
  );
}
