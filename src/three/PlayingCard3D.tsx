import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import type { CardTextureSet } from '../three/textures';
import { createCardEdgeGeometry, createCardFaceGeometry } from '../three/geometries';

export interface PlayingCardShared {
  edgeGeo: THREE.ExtrudeGeometry;
  faceGeo: THREE.ShapeGeometry;
  goldEdgeMat: THREE.MeshStandardMaterial;
  frontHeroMat: THREE.MeshStandardMaterial;
  backMat: THREE.MeshStandardMaterial;
  suitMats: Record<'hearts' | 'spades' | 'diamonds' | 'clubs', THREE.MeshStandardMaterial>;
  dispose: () => void;
}

export function createPlayingCardShared(textures: CardTextureSet): PlayingCardShared {
  const edgeGeo = createCardEdgeGeometry(2.5, 3.5, 0.068, 0.14);
  const faceGeo = createCardFaceGeometry(2.47, 3.47, 0.132);

  const goldEdgeMat = new THREE.MeshStandardMaterial({
    color: '#a88a63',
    metalness: 0.88,
    roughness: 0.28,
    emissive: '#3b1c0e',
    emissiveIntensity: 0.08,
  });

  const frontHeroMat = new THREE.MeshStandardMaterial({
    map: textures.frontMap,
    roughnessMap: textures.frontRoughness,
    metalnessMap: textures.frontMetalness,
    bumpMap: textures.frontBump,
    bumpScale: 0.025,
    metalness: 0.72,
    roughness: 0.52,
    emissive: '#22090f',
    emissiveIntensity: 0.16,
  });

  const backMat = new THREE.MeshStandardMaterial({
    map: textures.backMap,
    roughnessMap: textures.backRoughness,
    metalnessMap: textures.backMetalness,
    bumpMap: textures.backBump,
    bumpScale: 0.022,
    metalness: 0.68,
    roughness: 0.56,
    emissive: '#1e080d',
    emissiveIntensity: 0.14,
  });

  const makeSuitMat = (tex: THREE.CanvasTexture) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      metalness: 0.42,
      roughness: 0.48,
      emissive: '#1a090d',
      emissiveIntensity: 0.12,
    });

  const suitMats = {
    hearts: makeSuitMat(textures.suitMaps.hearts),
    spades: makeSuitMat(textures.suitMaps.spades),
    diamonds: makeSuitMat(textures.suitMaps.diamonds),
    clubs: makeSuitMat(textures.suitMaps.clubs),
  };

  return {
    edgeGeo,
    faceGeo,
    goldEdgeMat,
    frontHeroMat,
    backMat,
    suitMats,
    dispose: () => {
      edgeGeo.dispose();
      faceGeo.dispose();
      goldEdgeMat.dispose();
      frontHeroMat.dispose();
      backMat.dispose();
      suitMats.hearts.dispose();
      suitMats.spades.dispose();
      suitMats.diamonds.dispose();
      suitMats.clubs.dispose();
    },
  };
}

interface PlayingCard3DProps {
  shared: PlayingCardShared;
  variant?: 'hero' | 'hearts' | 'spades' | 'diamonds' | 'clubs';
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
  onClick?: () => void;
}

export function PlayingCard3D({
  shared,
  variant = 'hero',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  castShadow = false,
  receiveShadow = false,
  onPointerOver,
  onPointerOut,
  onClick,
}: PlayingCard3DProps) {
  const faceMat = variant === 'hero' ? shared.frontHeroMat : shared.suitMats[variant];
  const faceOffset = 0.049;

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
    >
      <mesh geometry={shared.edgeGeo} material={shared.goldEdgeMat} castShadow={castShadow} receiveShadow={receiveShadow} />
      <mesh
        geometry={shared.faceGeo}
        material={faceMat}
        position={[0, 0, faceOffset]}
        receiveShadow={receiveShadow}
      />
      <mesh
        geometry={shared.faceGeo}
        material={shared.backMat}
        position={[0, 0, -faceOffset]}
        rotation={[0, Math.PI, 0]}
        receiveShadow={receiveShadow}
      />
    </group>
  );
}

// Standalone helper when a group renders a single gilded custom card with extra trim
export function OrnateCardBorder({ width = 2.54, height = 3.54, depth = 0.095 }: { width?: number; height?: number; depth?: number }) {
  const cornerGeo = useMemo(() => new THREE.OctahedronGeometry(0.065, 0), []);
  useEffect(() => () => cornerGeo.dispose(), [cornerGeo]);
  const hw = width / 2 - 0.14;
  const hh = height / 2 - 0.14;
  return (
    <group>
      {[
        [-hw, hh],
        [hw, hh],
        [-hw, -hh],
        [hw, -hh],
      ].map(([x, y], i) => (
        <mesh key={i} geometry={cornerGeo} position={[x, y, depth * 0.56]} scale={[0.85, 0.85, 0.45]}>
          <meshStandardMaterial color="#a88a63" metalness={0.95} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}
