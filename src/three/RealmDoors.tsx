import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface DoubleGateProps {
  z: number;
  isOpen: boolean;
  frameColor?: string;
  barColor?: string;
  width?: number;
  height?: number;
  onLockedClick?: () => void;
  onHover?: (over: boolean) => void;
}

// Heavy twin wrought-iron sanctuary doors that physically swing wide when a realm unlocks
export function DoubleRealmGate({
  z,
  isOpen,
  frameColor = '#1e1417',
  barColor = '#a88a63',
  width = 5.4,
  height = 8.4,
  onLockedClick,
  onHover,
}: DoubleGateProps) {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const hw = width / 2;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetAngle = isOpen ? 1.38 : 0;
    if (leftRef.current && rightRef.current) {
      leftRef.current.rotation.y = THREE.MathUtils.damp(leftRef.current.rotation.y, -targetAngle, 2.8, dt);
      rightRef.current.rotation.y = THREE.MathUtils.damp(rightRef.current.rotation.y, targetAngle, 2.8, dt);
    }
  });

  const renderLeaf = (side: -1 | 1) => (
    <group position={[side === -1 ? hw / 2 : -hw / 2, height / 2 - 4.2, 0]}>
      <mesh
        onPointerOver={(e) => {
          if (isOpen) return;
          e.stopPropagation();
          onHover?.(true);
        }}
        onPointerOut={() => onHover?.(false)}
        onClick={(e) => {
          if (isOpen) return;
          e.stopPropagation();
          onLockedClick?.();
        }}
      >
        <boxGeometry args={[hw - 0.14, height, 0.14]} />
        <meshStandardMaterial color={frameColor} roughness={0.5} metalness={0.62} transparent opacity={isOpen ? 0.5 : 0.72} />
      </mesh>
      {[-0.8, 0, 0.8].map((ox) => (
        <mesh key={ox} position={[ox, 0, 0.09]}>
          <boxGeometry args={[0.07, height - 0.4, 0.06]} />
          <meshStandardMaterial color={barColor} roughness={0.26} metalness={0.94} />
        </mesh>
      ))}
      <mesh position={[side === -1 ? hw * 0.36 : -hw * 0.36, 0, 0.14]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color={barColor} roughness={0.22} metalness={0.95} emissive={barColor} emissiveIntensity={isOpen ? 0.55 : 0.22} />
      </mesh>
    </group>
  );

  return (
    <group position={[0, 0, z]}>
      <group ref={leftRef} position={[-hw, 0, 0]}>
        {renderLeaf(-1)}
      </group>
      <group ref={rightRef} position={[hw, 0, 0]}>
        {renderLeaf(1)}
      </group>
    </group>
  );
}
