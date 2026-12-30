import { useMemo, useRef, useEffect, useState, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayingCard3D, type PlayingCardShared } from '../three/PlayingCard3D';
import { CrimsonRose } from '../three/CrimsonRose';
import { PortalGateway } from '../three/PortalGateway';
import { DoubleRealmGate } from '../three/RealmDoors';
import {
  createGothicArchFrameGeometry,
  createHeartSculptureGeometry,
  createRosePetalGeometry,
} from '../three/geometries';
import { createMarbleSurface } from '../three/textures';
import { createSymbolFaceTexture } from '../three/worldTextures';
import { worldState, getHeartsSymbolAtStep, setHoverPrompt } from '../state/experienceStore';
import { markPuzzleSolved, collectCard, showToast, openModal, useGameState } from '../state/gameStore';
import { HEARTS_SYMBOLS, checkHeartsSeal } from '../puzzles/puzzleLogic';
import { ambientAudio } from '../audio/ambientAudio';

interface HeartsChamberProps {
  shared: PlayingCardShared;
  petalCount?: number;
}

const CENTER_Z = -44;

function SymbolPillar({
  index,
  position,
  solved,
  faceMats,
  onRotate,
}: {
  index: 0 | 1 | 2;
  position: [number, number, number];
  solved: boolean;
  faceMats: THREE.MeshStandardMaterial[];
  onRotate: (idx: 0 | 1 | 2) => void;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const [stepDisplay, setStepDisplay] = useState(worldState.heartsPillarSteps[index]);

  useFrame((_, delta) => {
    if (!rotorRef.current) return;
    const step = worldState.heartsPillarSteps[index];
    const targetRot = -(step * Math.PI) / 3;
    rotorRef.current.rotation.y = THREE.MathUtils.damp(rotorRef.current.rotation.y, targetRot, 7, Math.min(delta, 0.05));
  });

  const sym = getHeartsSymbolAtStep(stepDisplay);

  return (
    <group position={position}>
      {/* Fixed stone plinth */}
      <mesh position={[0, -1.65, 0]}>
        <cylinderGeometry args={[0.78, 0.92, 1.4, 8]} />
        <meshStandardMaterial color="#210910" roughness={0.62} metalness={0.32} />
      </mesh>
      {/* Rotating hexagonal drum carrying all 6 engraved vow symbols */}
      <group
        ref={rotorRef}
        position={[0, -0.35, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt(solved ? `Pillar locked: ${sym}` : `Rotate pillar ${index + 1} (${sym})`);
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          onRotate(index);
          setStepDisplay(worldState.heartsPillarSteps[index]);
        }}
      >
        <mesh rotation={[0, Math.PI / 6, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 1.24, 6]} />
          <meshStandardMaterial
            color={solved ? '#4b111c' : '#2a0c14'}
            roughness={0.48}
            metalness={0.42}
            emissive={solved ? '#871d27' : '#000000'}
            emissiveIntensity={solved ? 0.35 : 0}
          />
        </mesh>
        {faceMats.map((mat, faceIdx) => {
          const a = (faceIdx * Math.PI) / 3;
          const r = 0.65;
          return (
            <mesh
              key={faceIdx}
              position={[Math.sin(a) * r, 0, Math.cos(a) * r]}
              rotation={[0, a, 0]}
              material={mat}
            >
              <planeGeometry args={[0.62, 0.9]} />
            </mesh>
          );
        })}
      </group>
      {/* Gold cap */}
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.78, 0.74, 0.14, 6]} />
        <meshStandardMaterial
          color={solved ? '#e8ddd0' : '#a88a63'}
          metalness={0.94}
          roughness={0.22}
          emissive={solved ? '#a88a63' : '#000000'}
          emissiveIntensity={solved ? 0.45 : 0}
        />
      </mesh>
    </group>
  );
}

export const HeartsChamber = memo(function HeartsChamber({ shared, petalCount = 150 }: HeartsChamberProps) {
  const { save } = useGameState();
  const rootRef = useRef<THREE.Group>(null);
  const isSolved = Boolean(save.solvedPuzzles.hearts);
  const queenCollected = Boolean(save.collectedCards['hearts-queen']);

  const heartRef = useRef<THREE.Group>(null);
  const queenRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const ringCRef = useRef<THREE.Mesh>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { archGeo, heartGeo, petalGeo, petalMat, marble, archPositions, petalData, faceMats, cleanupMats } = useMemo(() => {
    const aGeo = createGothicArchFrameGeometry(4.6, 11.4, 0.56, 0.62);
    const hGeo = createHeartSculptureGeometry(1.75, 0.48);
    const pGeo = createRosePetalGeometry(0.28, 0.34, 0.25);
    const pMat = new THREE.MeshStandardMaterial({
      color: '#871d27',
      roughness: 0.5,
      metalness: 0.14,
      emissive: '#3b0b12',
      emissiveIntensity: 0.28,
      side: THREE.DoubleSide,
    });
    const mSurf = createMarbleSurface('#240910', '#871d27', 5, 5);
    const textures = HEARTS_SYMBOLS.map((sym) => createSymbolFaceTexture(sym));
    const mats = textures.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.42,
          metalness: 0.25,
          emissive: '#2a090e',
          emissiveIntensity: 0.3,
        }),
    );

    const positions: { x: number; z: number; rotY: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const sideSign = i < 4 ? -1 : 1;
      const angle = sideSign * (0.42 + (i % 4) * 0.34);
      positions.push({ x: Math.sin(angle) * 10.8, z: Math.cos(angle) * -10.2, rotY: angle });
    }

    let seed = 3141;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const data = Array.from({ length: petalCount }, () => ({
      angle: rand() * Math.PI * 2,
      radius: 2.2 + rand() * 8.6,
      height: -3.2 + rand() * 9.8,
      speed: 0.18 + rand() * 0.38,
      scale: 0.65 + rand() * 1.1,
      phase: rand() * Math.PI * 2,
    }));

    return {
      archGeo: aGeo,
      heartGeo: hGeo,
      petalGeo: pGeo,
      petalMat: pMat,
      marble: mSurf,
      archPositions: positions,
      petalData: data,
      faceMats: mats,
      cleanupMats: () => {
        textures.forEach((t) => t.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }, [petalCount]);

  useEffect(() => {
    return () => {
      archGeo.dispose();
      heartGeo.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      marble.dispose();
      cleanupMats();
    };
  }, [archGeo, heartGeo, petalGeo, petalMat, marble, cleanupMats]);

  const handleRotatePillar = (idx: 0 | 1 | 2) => {
    if (isSolved) {
      openModal({ type: 'choice', realm: 'hearts' });
      return;
    }
    const nextSteps = [...worldState.heartsPillarSteps] as [number, number, number];
    nextSteps[idx] = (nextSteps[idx] + 1) % 6;
    worldState.heartsPillarSteps = nextSteps;
    ambientAudio.playPuzzleClick(0.88 + idx * 0.12);

    const selection = [
      getHeartsSymbolAtStep(nextSteps[0]),
      getHeartsSymbolAtStep(nextSteps[1]),
      getHeartsSymbolAtStep(nextSteps[2]),
    ] as [typeof HEARTS_SYMBOLS[number], typeof HEARTS_SYMBOLS[number], typeof HEARTS_SYMBOLS[number]];

    const res = checkHeartsSeal(selection);
    if (res.solved) {
      markPuzzleSolved('hearts', 'spades');
      ambientAudio.playUnlockSwell();
      showToast(
        'The crimson seal gives way',
        'Pick up the Queen of Hearts rising above the dais. The iron doors into Spades have opened.',
        6000,
      );
      setHoverPrompt(null);
    } else if (res.matches > 0) {
      showToast('Resonance', `${res.matches} of 3 pillars face the right vow. Rotate to align Thorn, Chalice, Ash.`);
    }
  };

  useFrame((state) => {
    const isNear = worldState.pz < 14 && worldState.pz > -106;
    if (rootRef.current) rootRef.current.visible = isNear;
    if (!isNear) return;
    const t = worldState.reducedMotion ? 0 : state.clock.elapsedTime;
    if (heartRef.current) {
      heartRef.current.position.set(-1.35, 0.55 + Math.sin(t * 0.85) * 0.22, 0);
      heartRef.current.rotation.y = t * 0.28;
      heartRef.current.scale.setScalar(1 + Math.sin(t * 1.65) * 0.032);
    }
    if (ringARef.current && ringBRef.current && ringCRef.current) {
      const velBoost = worldState.absVelocity * 1.4;
      ringARef.current.rotation.set(t * 0.24 + velBoost, t * 0.18, 0.4);
      ringBRef.current.rotation.set(-t * 0.18, t * 0.32 + velBoost, -0.7);
      ringCRef.current.rotation.set(0.9, -t * 0.22, t * 0.26 + velBoost);
    }
    if (queenRef.current) {
      const showQueen = isSolved && !queenCollected;
      queenRef.current.visible = showQueen;
      if (showQueen) {
        queenRef.current.position.y = 3.05 + Math.sin(t * 1.4) * 0.16;
        queenRef.current.rotation.y = t * 0.55;
      }
    }
    if (petalsRef.current) {
      for (let i = 0; i < petalData.length; i++) {
        const d = petalData[i];
        const a = d.angle + t * d.speed * 0.42;
        dummy.position.set(
          Math.cos(a) * d.radius - 1.0,
          d.height + Math.sin(t * d.speed + d.phase) * 0.6,
          Math.sin(a) * d.radius * 0.56 - 0.8,
        );
        dummy.rotation.set(t * d.speed + d.phase, a, Math.cos(t * 0.6 + d.phase));
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        petalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={rootRef} position={[0, 0, CENTER_Z]}>
      <pointLight position={[-2.5, 6.2, 6.5]} intensity={14} decay={1.5} distance={26} color="#e8ddd0" />
      <pointLight position={[-1.4, 1.4, 2.2]} intensity={20} decay={1.6} distance={22} color="#871d27" />
      <pointLight position={[5.5, 1.5, -4]} intensity={14} decay={1.5} distance={22} color="#b87980" />

      <mesh position={[0, -4.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial
          map={marble.map}
          roughnessMap={marble.roughnessMap}
          bumpMap={marble.bumpMap}
          bumpScale={0.05}
          roughness={0.86}
          metalness={0.22}
        />
      </mesh>

      <mesh position={[-1.35, -4.12, 0]} receiveShadow>
        <cylinderGeometry args={[4.4, 5.1, 0.58, 32]} />
        <meshStandardMaterial color="#2a0a12" roughness={0.42} metalness={0.42} />
      </mesh>
      <mesh position={[-1.35, -3.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.15, 4.38, 48]} />
        <meshStandardMaterial color="#a88a63" roughness={0.25} metalness={0.92} />
      </mesh>

      {/* Three physical rotating 3D Symbol Pillars: click directly in the scene to turn */}
      <SymbolPillar index={0} position={[-3.3, -2.05, 5.4]} solved={isSolved} faceMats={faceMats} onRotate={handleRotatePillar} />
      <SymbolPillar index={1} position={[-1.35, -2.05, 6.2]} solved={isSolved} faceMats={faceMats} onRotate={handleRotatePillar} />
      <SymbolPillar index={2} position={[0.6, -2.05, 5.4]} solved={isSolved} faceMats={faceMats} onRotate={handleRotatePillar} />

      <group>
        {archPositions.map((pos, i) => (
          <group key={i} position={[pos.x - 1.2, -4.4, pos.z]} rotation={[0, -pos.rotY * 0.82, 0]}>
            <mesh geometry={archGeo}>
              <meshStandardMaterial color="#350d15" roughness={0.5} metalness={0.35} />
            </mesh>
            <group position={[0, 4.4, 0.14]} scale={1.15}>
              <PlayingCard3D shared={shared} variant="hearts" />
            </group>
          </group>
        ))}
        <mesh position={[-1.35, 6.2, -2.5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[9.4, 0.18, 8, 48]} />
          <meshStandardMaterial color="#a88a63" metalness={0.92} roughness={0.26} />
        </mesh>
      </group>

      <group
        ref={heartRef}
        position={[-1.35, 0.55, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt(isSolved ? 'Make or review the Heart vow' : 'Align the three symbol pillars ahead');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          if (isSolved) openModal({ type: 'choice', realm: 'hearts' });
          else showToast('Heart Reliquary', 'Inspect the three relics around the room, then click the three hexagonal pillars to align Thorn, Chalice, and Ash.');
        }}
      >
        <mesh geometry={heartGeo}>
          <meshStandardMaterial color="#871d27" roughness={0.18} metalness={0.28} emissive={isSolved ? '#781822' : '#4a0912'} emissiveIntensity={isSolved ? 0.68 : 0.36} />
        </mesh>
        <mesh ref={ringARef}>
          <torusGeometry args={[2.85, 0.055, 10, 48]} />
          <meshStandardMaterial color="#a88a63" metalness={0.94} roughness={0.22} />
        </mesh>
        <mesh ref={ringBRef}>
          <torusGeometry args={[3.45, 0.038, 8, 48]} />
          <meshStandardMaterial color="#e8ddd0" metalness={0.86} roughness={0.28} />
        </mesh>
        <mesh ref={ringCRef}>
          <torusGeometry args={[4.05, 0.042, 8, 48]} />
          <meshStandardMaterial color="#b87980" metalness={0.78} roughness={0.34} />
        </mesh>
      </group>

      {/* Physical pickupable Queen of Hearts card */}
      <group
        ref={queenRef}
        position={[-1.35, 3.05, 0]}
        scale={0.72}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt('Pick up Queen of Hearts');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          collectCard('hearts-queen', false, 'Queen of Hearts');
          ambientAudio.playDiscovery();
          setHoverPrompt(null);
        }}
      >
        <PlayingCard3D shared={shared} variant="hearts" />
      </group>

      {[
        [-4.9, -3.55, 2.6, 1.05],
        [-3.4, -3.65, 3.8, 0.88],
        [1.9, -3.55, 3.2, 1.12],
        [-5.6, -2.9, -2.2, 1.2],
        [3.1, -3.2, -1.6, 0.96],
        [-0.8, -3.72, 4.4, 0.85],
        [-6.6, -1.6, 4.2, 1.22],
        [4.2, 2.8, 3.4, 0.95],
      ].map(([x, y, z, s], i) => (
        <CrimsonRose
          key={i}
          position={[x, y, z]}
          rotation={[0.25 + (i % 3) * 0.14, i * 0.8, (i % 2 === 0 ? 1 : -1) * 0.25]}
          scale={s}
          withStem={i < 5}
        />
      ))}

      <instancedMesh ref={petalsRef} args={[petalGeo, petalMat, petalCount]} frustumCulled={false} />

      <PortalGateway
        z={-14.2}
        expandRange={[0.35, 0.48]}
        frameColor="#1c1215"
        trimColor="#aaa5a5"
        outerW={8.8}
        outerH={11.4}
        border={0.54}
      />

      {/* Locked iron doors leading into Spades */}
      <DoubleRealmGate
        z={-14.0}
        isOpen={isSolved}
        frameColor="#191618"
        barColor="#aaa5a5"
        onHover={(over) => setHoverPrompt(over ? 'Locked: Align the three Hearts pillars' : null)}
        onLockedClick={() => openModal({ type: 'locked', target: 'spades' })}
      />
    </group>
  );
});
