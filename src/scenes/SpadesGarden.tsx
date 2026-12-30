import { useMemo, useRef, useEffect, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayingCard3D, type PlayingCardShared } from '../three/PlayingCard3D';
import { CrimsonRose } from '../three/CrimsonRose';
import { PortalGateway } from '../three/PortalGateway';
import { DoubleRealmGate } from '../three/RealmDoors';
import { createSpadeSculptureGeometry, createCardShardGeometry } from '../three/geometries';
import { createMarbleSurface } from '../three/textures';
import { worldState, setHoverPrompt } from '../state/experienceStore';
import { markPuzzleSolved, collectCard, showToast, openModal, useGameState, isRealmUnlocked } from '../state/gameStore';
import { checkSpadesDial } from '../puzzles/puzzleLogic';
import { ambientAudio } from '../audio/ambientAudio';

interface SpadesGardenProps {
  shared: PlayingCardShared;
  shardCount?: number;
}

const CENTER_Z = -88;
const DECK_COUNT = 16;

export const SpadesGarden = memo(function SpadesGarden({ shared, shardCount = 95 }: SpadesGardenProps) {
  const { save } = useGameState();
  const rootRef = useRef<THREE.Group>(null);
  const isUnlocked = isRealmUnlocked('spades', save);
  const isSolved = Boolean(save.solvedPuzzles.spades);
  const jackCollected = Boolean(save.collectedCards['spades-jack']);

  const spadeRef = useRef<THREE.Group>(null);
  const jackRef = useRef<THREE.Group>(null);
  const conduitRefs = useRef<(THREE.Group | null)[]>([]);
  const deckRefs = useRef<(THREE.Group | null)[]>([]);
  const shardsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { spadeGeo, shardGeo, shardMat, slate, obelisks, shardData } = useMemo(() => {
    const spGeo = createSpadeSculptureGeometry(1.9, 0.34);
    const shGeo = createCardShardGeometry();
    const shMat = new THREE.MeshStandardMaterial({
      color: '#252124',
      metalness: 0.92,
      roughness: 0.2,
    });
    const slSurf = createMarbleSurface('#141113', '#524e50', 6, 6);

    const obList: { x: number; z: number; h: number; tiltZ: number; rotY: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const z = 8 - i * 4.2;
      const spread = 5.4 + Math.sin(i * 0.9) * 1.4;
      obList.push({ x: -spread, z, h: 11.5 + (i % 2) * 3.8, tiltZ: -0.11, rotY: 0.25 });
      obList.push({ x: spread, z, h: 10.5 + ((i + 1) % 2) * 4.2, tiltZ: 0.11, rotY: -0.25 });
    }

    let seed = 7717;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const shData = Array.from({ length: shardCount }, () => ({
      x: (rand() - 0.5) * 19,
      y: -3.2 + rand() * 10.5,
      z: -14 + rand() * 26,
      rx: rand() * Math.PI,
      ry: rand() * Math.PI,
      speed: 0.18 + rand() * 0.5,
      scale: 0.38 + rand() * 1.15,
    }));

    return {
      spadeGeo: spGeo,
      shardGeo: shGeo,
      shardMat: shMat,
      slate: slSurf,
      obelisks: obList,
      shardData: shData,
    };
  }, [shardCount]);

  useEffect(() => {
    return () => {
      spadeGeo.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      slate.dispose();
    };
  }, [spadeGeo, shardGeo, shardMat, slate]);

  const rotateRing = (idx: 0 | 1 | 2) => {
    if (!isUnlocked) {
      showToast('Garden sealed', 'Solve The Red Chamber first to unlock The Obsidian Garden.');
      return;
    }
    if (isSolved) {
      openModal({ type: 'choice', realm: 'spades' });
      return;
    }
    const next = [...worldState.spadesRingSteps] as [number, number, number];
    next[idx] = (next[idx] + 1) % 6;
    worldState.spadesRingSteps = next;
    ambientAudio.playPuzzleClick(0.75 + idx * 0.22);

    const res = checkSpadesDial(next);
    if (res.solved) {
      markPuzzleSolved('spades', 'diamonds');
      ambientAudio.playUnlockSwell();
      showToast(
        'Conduit aligned',
        'Silver light pierces the spire. Pick up the Jack of Spades and pass through the Diamond gate.',
        6000,
      );
      setHoverPrompt(null);
    } else {
      showToast(
        ['Outer ring rotated', 'Middle ring rotated', 'Inner ring rotated'][idx],
        `${res.aligned} of 3 notches point straight North toward the spire.`,
      );
    }
  };

  useFrame((state, delta) => {
    const isNear = worldState.pz < -28 && worldState.pz > -150;
    if (rootRef.current) rootRef.current.visible = isNear;
    if (!isNear) return;
    const dt = Math.min(delta, 0.05);
    const t = worldState.reducedMotion ? 0 : state.clock.elapsedTime;

    if (spadeRef.current) {
      spadeRef.current.position.set(1.45, 0.75 + Math.sin(t * 0.7) * 0.16, 0);
      spadeRef.current.rotation.y = Math.sin(t * 0.25) * 0.08;
    }

    conduitRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const step = isSolved ? 0 : worldState.spadesRingSteps[idx];
      const targetAngle = -(step * Math.PI) / 3;
      grp.rotation.z = THREE.MathUtils.damp(grp.rotation.z, targetAngle, 6.5, dt);
    });

    if (jackRef.current) {
      const showJack = isSolved && !jackCollected;
      jackRef.current.visible = showJack;
      if (showJack) {
        jackRef.current.position.y = 3.25 + Math.sin(t * 1.4) * 0.16;
        jackRef.current.rotation.y = t * 0.55;
      }
    }

    const fanOpen = isSolved ? 0.92 : 0.28 + Math.sin(t * 0.25) * 0.04;
    for (let i = 0; i < DECK_COUNT; i++) {
      const grp = deckRefs.current[i];
      if (!grp) continue;
      const u = i / (DECK_COUNT - 1) - 0.5;
      const spreadAngle = u * (0.45 + fanOpen * 2.35);
      const radius = THREE.MathUtils.lerp(2.2, 7.1, fanOpen);
      const x = 1.45 + Math.sin(spreadAngle) * radius;
      const y = THREE.MathUtils.lerp(u * 6.5, -1.6 + Math.cos(spreadAngle) * 4.5, fanOpen);
      const z = Math.cos(spreadAngle) * -2.8 - Math.abs(u) * 3.8;
      grp.position.set(x, y, z);
      grp.rotation.set(
        THREE.MathUtils.lerp(0, Math.PI * 0.18, fanOpen),
        spreadAngle + t * 0.1,
        THREE.MathUtils.lerp(0, -spreadAngle * 0.75, fanOpen),
      );
    }

    if (shardsRef.current) {
      const drift = worldState.velocity * 0.35;
      for (let i = 0; i < shardData.length; i++) {
        const s = shardData[i];
        dummy.position.set(
          s.x + Math.sin(t * s.speed + i) * 0.35,
          s.y + Math.cos(t * s.speed * 0.8 + i) * 0.42,
          s.z,
        );
        dummy.rotation.set(s.rx + t * s.speed * 0.5 + drift, s.ry + t * s.speed * 0.4, i * 0.3);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        shardsRef.current.setMatrixAt(i, dummy.matrix);
      }
      shardsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const ringLabels = ['Outer', 'Middle', 'Inner'];

  return (
    <group ref={rootRef} position={[0, 0, CENTER_Z]}>
      <pointLight position={[3.6, 7.6, 6.4]} intensity={14} decay={1.5} distance={28} color="#e8ddd0" />
      <pointLight position={[-5.5, 4.2, -2.5]} intensity={16} decay={1.5} distance={24} color="#aaa5a5" />
      <pointLight position={[1.4, 3.6, 8.2]} intensity={11} decay={1.6} distance={20} color="#e8ddd0" />
      <pointLight position={[1.4, -0.5, 3.0]} intensity={10} decay={1.6} distance={18} color="#871d27" />

      <mesh position={[0, -4.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial
          map={slate.map}
          roughnessMap={slate.roughnessMap}
          bumpMap={slate.bumpMap}
          bumpScale={0.04}
          roughness={0.94}
          metalness={0.16}
        />
      </mesh>

      {obelisks.map((o, idx) => (
        <group key={idx} position={[o.x, -4.4, o.z]} rotation={[0, o.rotY, o.tiltZ]}>
          <mesh position={[0, o.h / 2, 0]}>
            <cylinderGeometry args={[0.08, 0.72, o.h, 4]} />
            <meshStandardMaterial color="#191518" roughness={0.28} metalness={0.86} />
          </mesh>
          <mesh position={[0, o.h * 0.46, 0.24]}>
            <boxGeometry args={[0.045, o.h * 0.88, 0.045]} />
            <meshStandardMaterial color="#aaa5a5" roughness={0.22} metalness={0.96} />
          </mesh>
        </group>
      ))}

      {[-8, 0, 8].map((rz, idx) => (
        <mesh key={idx} position={[0, 7.6, rz]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[12.8, 0.22, 0.22]} />
          <meshStandardMaterial color="#aaa5a5" roughness={0.24} metalness={0.94} />
        </mesh>
      ))}

      {/* Central monolithic obsidian Spade + 3 directly clickable rotating iron conduit rings */}
      <group ref={spadeRef} position={[1.45, 0.75, 0]}>
        <mesh
          geometry={spadeGeo}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoverPrompt(isSolved ? 'Make or review Garden verdict' : 'Click any surrounding iron ring to align North');
          }}
          onPointerOut={() => setHoverPrompt(null)}
          onClick={(e) => {
            if (worldState.isDraggingLook) return;
            e.stopPropagation();
            if (isSolved) openModal({ type: 'choice', realm: 'spades' });
            else showToast('Obsidian Conduit', 'Click the Outer, Middle, and Inner iron rings directly until all three notches point straight North.');
          }}
        >
          <meshStandardMaterial color="#1f1b1e" roughness={0.26} metalness={0.88} />
        </mesh>
        <mesh geometry={spadeGeo} scale={[1.06, 1.06, 0.55]}>
          <meshStandardMaterial color="#aaa5a5" roughness={0.28} metalness={0.94} />
        </mesh>

        {/* North spire reference triangle marker */}
        <mesh position={[0, 3.88, 0.1]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.18, 0.36, 3]} />
          <meshStandardMaterial color={isSolved ? '#e8ddd0' : '#a88a63'} emissive="#a88a63" emissiveIntensity={isSolved ? 1.1 : 0.4} />
        </mesh>

        {[3.35, 2.75, 2.18].map((radius, idx) => (
          <group
            key={radius}
            ref={(el) => {
              conduitRefs.current[idx] = el;
            }}
          >
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoverPrompt(isSolved ? `${ringLabels[idx]} ring locked North` : `Rotate ${ringLabels[idx]} conduit ring`);
              }}
              onPointerOut={() => setHoverPrompt(null)}
              onClick={(e) => {
                if (worldState.isDraggingLook) return;
                e.stopPropagation();
                rotateRing(idx as 0 | 1 | 2);
              }}
            >
              <torusGeometry args={[radius, 0.14, 8, 64]} />
              <meshStandardMaterial
                color={isSolved ? '#e8ddd0' : idx === 1 ? '#a88a63' : '#aaa5a5'}
                metalness={0.92}
                roughness={0.24}
                emissive={isSolved ? '#a88a63' : '#000000'}
                emissiveIntensity={isSolved ? 0.5 : 0}
              />
            </mesh>
            {/* Bright North notch tab */}
            <mesh position={[0, radius, 0.12]}>
              <boxGeometry args={[0.24, 0.42, 0.18]} />
              <meshStandardMaterial
                color={isSolved ? '#e8ddd0' : '#a88a63'}
                metalness={0.96}
                roughness={0.18}
                emissive={isSolved ? '#e8ddd0' : '#a88a63'}
                emissiveIntensity={0.45}
              />
            </mesh>
          </group>
        ))}

        {isSolved && (
          <mesh position={[0, 4.2, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 10.6, 8]} />
            <meshBasicMaterial color="#e8ddd0" transparent opacity={0.46} />
          </mesh>
        )}
      </group>

      {/* Physical pickupable Jack of Spades */}
      <group
        ref={jackRef}
        position={[1.45, 3.25, 0]}
        scale={0.72}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt('Pick up Jack of Spades');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          collectCard('spades-jack', false, 'Jack of Spades');
          ambientAudio.playDiscovery();
          setHoverPrompt(null);
        }}
      >
        <PlayingCard3D shared={shared} variant="spades" />
      </group>

      {Array.from({ length: DECK_COUNT }).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            deckRefs.current[i] = el;
          }}
          scale={0.78}
        >
          <PlayingCard3D shared={shared} variant="spades" />
        </group>
      ))}

      <CrimsonRose position={[-3.2, -3.5, 4.2]} rotation={[0.3, 0.8, 0.2]} scale={1.1} metalFinish />
      <CrimsonRose position={[5.1, -3.2, 2.2]} rotation={[0.25, -0.5, -0.2]} scale={1.2} metalFinish />
      <CrimsonRose position={[-4.5, -3.6, -3.5]} rotation={[0.4, 0.2, 0.1]} scale={0.92} metalFinish withStem={false} />

      <instancedMesh ref={shardsRef} args={[shardGeo, shardMat, shardCount]} frustumCulled={false} />

      <PortalGateway
        z={-14.2}
        expandRange={[0.57, 0.7]}
        frameColor="#1c1614"
        trimColor="#a88a63"
        outerW={8.4}
        outerH={8.4}
        border={0.56}
        shape="diamond"
        twistOnScroll
      />

      <DoubleRealmGate
        z={-14.0}
        isOpen={isSolved}
        frameColor="#1a1614"
        barColor="#a88a63"
        onHover={(over) => setHoverPrompt(over ? 'Locked: Align all three iron conduit rings North' : null)}
        onLockedClick={() => openModal({ type: 'locked', target: 'diamonds' })}
      />
    </group>
  );
});
