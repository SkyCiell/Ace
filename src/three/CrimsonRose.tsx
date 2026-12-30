import { useMemo, useRef, useEffect, memo } from 'react';
import * as THREE from 'three';
import { createRosePetalGeometry, createTwistedBranchGeometry } from './geometries';

interface CrimsonRoseProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  withStem?: boolean;
  metalFinish?: boolean;
  petalColorInner?: string;
  petalColorOuter?: string;
}

interface RosePool {
  petalGeo: THREE.BufferGeometry;
  stemGeo: THREE.BufferGeometry;
  thornGeo: THREE.ConeGeometry;
  calyxGeo: THREE.ConeGeometry;
  velvetMat: THREE.MeshStandardMaterial;
  metalPetalMat: THREE.MeshStandardMaterial;
  stemOrganicMat: THREE.MeshStandardMaterial;
  stemMetalMat: THREE.MeshStandardMaterial;
  matrices: THREE.Matrix4[];
  layers: number[];
}

let cachedPool: RosePool | null = null;

function getRosePool(): RosePool {
  if (cachedPool) return cachedPool;

  const petalGeo = createRosePetalGeometry(0.38, 0.46, 0.16);
  const stemGeo = createTwistedBranchGeometry(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.08, -0.55, 0.06),
      new THREE.Vector3(0.06, -1.25, -0.05),
      new THREE.Vector3(-0.04, -2.05, 0.02),
    ],
    0.048,
    0.032,
    12,
    6,
  );
  const thornGeo = new THREE.ConeGeometry(0.026, 0.11, 5);
  const calyxGeo = new THREE.ConeGeometry(0.14, 0.22, 6);

  // Single instanced vertex-tinted velvet material replaces 3 separate sheen shaders per rose
  const velvetMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.56,
    metalness: 0.12,
    emissive: '#28070d',
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });

  const metalPetalMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.24,
    metalness: 0.92,
    side: THREE.DoubleSide,
  });

  const stemOrganicMat = new THREE.MeshStandardMaterial({
    color: '#1b1415',
    roughness: 0.74,
    metalness: 0.16,
  });

  const stemMetalMat = new THREE.MeshStandardMaterial({
    color: '#383335',
    roughness: 0.28,
    metalness: 0.88,
  });

  const golden = Math.PI * (3 - Math.sqrt(5));
  const count = 24;
  const matrices: THREE.Matrix4[] = [];
  const layers: number[] = [];
  const dummy = new THREE.Object3D();
  const inner = new THREE.Object3D();
  dummy.add(inner);

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    dummy.position.set(0, THREE.MathUtils.lerp(0.04, -0.06, t), 0);
    dummy.rotation.set(0, i * golden, 0);
    inner.position.set(0, 0, THREE.MathUtils.lerp(0.055, 0.24, Math.pow(t, 0.9)));
    inner.rotation.set(THREE.MathUtils.lerp(0.16, 0.98, Math.pow(t, 0.95)), 0, 0);
    inner.scale.setScalar(THREE.MathUtils.lerp(0.62, 1.32, t));
    dummy.updateMatrixWorld(true);
    matrices.push(inner.matrixWorld.clone());
    layers.push(t < 0.34 ? 0 : t < 0.7 ? 1 : 2);
  }

  cachedPool = {
    petalGeo,
    stemGeo,
    thornGeo,
    calyxGeo,
    velvetMat,
    metalPetalMat,
    stemOrganicMat,
    stemMetalMat,
    matrices,
    layers,
  };
  return cachedPool;
}

export const CrimsonRose = memo(function CrimsonRose({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  withStem = true,
  metalFinish = false,
  petalColorInner = '#3b1018',
  petalColorOuter = '#871d27',
}: CrimsonRoseProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const pool = useMemo(() => getRosePool(), []);

  useEffect(() => {
    const im = meshRef.current;
    if (!im) return;
    const c0 = new THREE.Color(metalFinish ? '#1a1618' : petalColorInner);
    const c1 = new THREE.Color(metalFinish ? '#2b2629' : petalColorOuter);
    const c2 = new THREE.Color(metalFinish ? '#706a6c' : '#6b141e');
    for (let i = 0; i < pool.matrices.length; i++) {
      im.setMatrixAt(i, pool.matrices[i]);
      im.setColorAt(i, pool.layers[i] === 0 ? c0 : pool.layers[i] === 1 ? c1 : c2);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [pool, metalFinish, petalColorInner, petalColorOuter]);

  const stemMat = metalFinish ? pool.stemMetalMat : pool.stemOrganicMat;

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* One draw call for all 24 curled phyllotaxis petals */}
      <instancedMesh
        ref={meshRef}
        args={[pool.petalGeo, metalFinish ? pool.metalPetalMat : pool.velvetMat, pool.matrices.length]}
      />
      <mesh geometry={pool.calyxGeo} material={stemMat} position={[0, -0.1, 0]} />
      {withStem && (
        <group position={[0, -0.05, 0]}>
          <mesh geometry={pool.stemGeo} material={stemMat} />
          <mesh geometry={pool.thornGeo} material={stemMat} position={[0.04, -0.45, 0.04]} rotation={[0.4, 0, -1.2]} />
          <mesh geometry={pool.thornGeo} material={stemMat} position={[-0.07, -0.92, -0.02]} rotation={[-0.2, 0.3, 1.3]} />
          <mesh geometry={pool.thornGeo} material={stemMat} position={[0.05, -1.42, -0.03]} rotation={[0.2, -0.3, -1.25]} />
        </group>
      )}
    </group>
  );
});
