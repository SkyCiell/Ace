import { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCardPortalFrameGeometry } from './geometries';
import { worldState } from '../state/experienceStore';
import { smoothstep } from '../data/realms';

interface PortalGatewayProps {
  z: number;
  expandRange: [number, number];
  frameColor?: string;
  trimColor?: string;
  outerW?: number;
  outerH?: number;
  border?: number;
  twistOnScroll?: boolean;
  shape?: 'card' | 'diamond';
}

export function PortalGateway({
  z,
  expandRange,
  frameColor = '#2b0d14',
  trimColor = '#a88a63',
  outerW = 6.2,
  outerH = 8.4,
  border = 0.42,
  twistOnScroll = false,
  shape = 'card',
}: PortalGatewayProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { frameGeo, trimGeo, ornamentGeo } = useMemo(() => {
    const f = createCardPortalFrameGeometry(outerW, outerH, border, 0.3, 0.38);
    const t = createCardPortalFrameGeometry(outerW - border * 0.55, outerH - border * 0.55, 0.08, 0.34, 0.28);
    const o = new THREE.OctahedronGeometry(0.24, 0);
    return { frameGeo: f, trimGeo: t, ornamentGeo: o };
  }, [outerW, outerH, border]);

  useEffect(() => {
    return () => {
      frameGeo.dispose();
      trimGeo.dispose();
      ornamentGeo.dispose();
    };
  }, [frameGeo, trimGeo, ornamentGeo]);

  useFrame(() => {
    if (!groupRef.current) return;
    const t = smoothstep(expandRange[0], expandRange[1], worldState.progress);
    const baseRot = shape === 'diamond' ? Math.PI / 4 : 0;
    groupRef.current.rotation.z = baseRot + (twistOnScroll ? t * (Math.PI * 0.35) : 0);
    const s = 1 + Math.pow(t, 1.8) * 1.45;
    groupRef.current.scale.set(s, s, 1 + t * 0.35);
  });

  const hw = outerW / 2 - border * 0.45;
  const hh = outerH / 2 - border * 0.45;

  return (
    <group ref={groupRef} position={[0, 0, z]}>
      <mesh geometry={frameGeo}>
        <meshStandardMaterial color={frameColor} roughness={0.44} metalness={0.55} />
      </mesh>
      <mesh geometry={trimGeo} position={[0, 0, 0.06]}>
        <meshStandardMaterial
          color={trimColor}
          roughness={0.22}
          metalness={0.92}
          emissive={trimColor}
          emissiveIntensity={0.08}
        />
      </mesh>
      {[
        [-hw, hh],
        [hw, hh],
        [-hw, -hh],
        [hw, -hh],
      ].map(([x, y], i) => (
        <mesh key={i} geometry={ornamentGeo} position={[x, y, 0.24]} scale={[1, 1.25, 0.5]}>
          <meshStandardMaterial color={trimColor} metalness={0.96} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}
