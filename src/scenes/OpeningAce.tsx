import { useMemo, useRef, useEffect, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayingCard3D, OrnateCardBorder, type PlayingCardShared } from '../three/PlayingCard3D';
import { CrimsonRose } from '../three/CrimsonRose';
import { PortalGateway } from '../three/PortalGateway';
import { DoubleRealmGate } from '../three/RealmDoors';
import { createRosePetalGeometry } from '../three/geometries';
import { worldState, requestCardFlip, setHoverPrompt } from '../state/experienceStore';
import { revealCardReverse, showToast, useGameState } from '../state/gameStore';
import { ambientAudio } from '../audio/ambientAudio';

interface OpeningAceProps {
  shared: PlayingCardShared;
  petalCount?: number;
}

export const OpeningAce = memo(function OpeningAce({ shared, petalCount = 46 }: OpeningAceProps) {
  const { save } = useGameState();
  const rootRef = useRef<THREE.Group>(null);
  const heroCardRef = useRef<THREE.Group>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const sealRef = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const gateOpen = worldState.heartsGateOpen || Boolean(save.solvedPuzzles.hearts);

  const { petalGeo, petalMat, petalData } = useMemo(() => {
    const geo = createRosePetalGeometry(0.32, 0.38, 0.24);
    const mat = new THREE.MeshStandardMaterial({
      color: '#7e1722',
      roughness: 0.54,
      metalness: 0.12,
      emissive: '#3b0b12',
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide,
    });
    let seed = 901;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const data = Array.from({ length: petalCount }, () => ({
      angle: rand() * Math.PI * 2,
      radius: 2.8 + rand() * 5.8,
      y: (rand() - 0.5) * 7.2,
      z: -1.5 - rand() * 14,
      speed: 0.2 + rand() * 0.45,
      scale: 0.6 + rand() * 1.15,
      phase: rand() * Math.PI * 2,
    }));
    return { petalGeo: geo, petalMat: mat, petalData: data };
  }, [petalCount]);

  useEffect(() => {
    return () => {
      petalGeo.dispose();
      petalMat.dispose();
    };
  }, [petalGeo, petalMat]);

  useFrame((state, delta) => {
    const isNear = worldState.pz > -54;
    if (rootRef.current) rootRef.current.visible = isNear;
    if (!isNear) return;
    const dt = Math.min(delta, 0.05);
    const t = worldState.reducedMotion ? 0 : state.clock.elapsedTime;
    const intro = worldState.reducedMotion ? 1 : worldState.introProgress;

    worldState.aceFlipped = THREE.MathUtils.damp(worldState.aceFlipped, worldState.targetAceFlipped, 5.5, dt);
    worldState.aceDragX = THREE.MathUtils.damp(worldState.aceDragX, worldState.targetAceDragX, 6.0, dt);
    worldState.aceDragY = THREE.MathUtils.damp(worldState.aceDragY, worldState.targetAceDragY, 6.0, dt);

    if (heroCardRef.current) {
      const openLift = gateOpen ? 3.8 : 0;
      const introTilt = (1 - intro) * (Math.PI * 0.52);
      const idleFloat = Math.sin(t * 0.62) * 0.14;
      const flipRot = worldState.aceFlipped * Math.PI;
      const portrait = worldState.isPortrait;
      const compact = worldState.viewportClass === 'small-mobile' || worldState.viewportClass === 'mobile';

      const targetY = (compact ? 1.55 : portrait ? 1.25 : 0.48) + idleFloat + openLift * 0.22;
      const targetScale =
        (0.94 + intro * 0.06) *
        (gateOpen ? (compact ? 0.8 : 0.92) : compact ? 0.96 : portrait ? 1.18 : 1.48);

      heroCardRef.current.position.set(gateOpen ? (compact ? -2.9 : -4.2) : 0, targetY, gateOpen ? -2.8 : 0);
      heroCardRef.current.rotation.y =
        introTilt +
        flipRot +
        worldState.aceDragY +
        (gateOpen ? 0.48 : 0) +
        Math.sin(t * 0.35) * 0.06;
      heroCardRef.current.rotation.x = worldState.aceDragX;
      heroCardRef.current.rotation.z = Math.sin(t * 0.42) * 0.025;
      heroCardRef.current.scale.setScalar(targetScale);
    }

    if (sealRef.current) {
      sealRef.current.rotation.z = t * 0.45;
      sealRef.current.visible = !gateOpen;
    }

    if (petalsRef.current) {
      for (let i = 0; i < petalData.length; i++) {
        const d = petalData[i];
        const a = d.angle + t * 0.12 * d.speed;
        dummy.position.set(
          Math.cos(a) * d.radius,
          d.y + Math.sin(t * d.speed + d.phase) * 0.4,
          d.z,
        );
        dummy.rotation.set(t * d.speed + d.phase, a, Math.cos(t * 0.5 + d.phase) * 0.9);
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        petalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const handleOpenThreshold = () => {
    if (gateOpen) return;
    worldState.heartsGateOpen = true;
    ambientAudio.playUnlockSwell();
    showToast(
      'Threshold unsealed',
      'The twin gothic doors swing open. Scroll downward or walk ahead into The Red Chamber.',
    );
    worldState.scrollToProgress?.(0.23, worldState.reducedMotion);
    setHoverPrompt(null);
  };

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      <pointLight position={[3.2, 4.6, 5.4]} intensity={18} decay={1.5} distance={20} color="#e8ddd0" />
      <pointLight position={[-4.2, 0.2, 2.8]} intensity={14} decay={1.5} distance={18} color="#871d27" />
      <pointLight position={[0.4, 3.2, -5.2]} intensity={16} decay={1.5} distance={18} color="#a88a63" />

      {/* Interactive massive Ace of Spades: click to flip and reveal reverse inscription */}
      <group
        ref={heroCardRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt(worldState.targetAceFlipped > 0.5 ? 'Click Ace to show face' : 'Click Ace to flip and read reverse');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          const toBack = worldState.targetAceFlipped < 0.5;
          requestCardFlip();
          ambientAudio.playParchmentCue(0.75);
          if (toBack) {
            revealCardReverse('ace-spades');
            showToast(
              'Ace reverse inscription',
              'What binds a house may also unbind it. Click the gilded gate seal ahead to enter The Red Chamber.',
            );
          }
        }}
      >
        <PlayingCard3D shared={shared} variant="hero" castShadow receiveShadow />
        <OrnateCardBorder />
      </group>

      {/* Physical gilded keyhole pedestal right beside the Ace to unseal the Hearts doors */}
      <mesh
        ref={sealRef}
        position={[3.65, -0.35, 0.6]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt('Unseal Threshold Gate into Hearts');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          handleOpenThreshold();
        }}
      >
        <octahedronGeometry args={[0.46, 0]} />
        <meshStandardMaterial
          color="#a88a63"
          metalness={0.95}
          roughness={0.2}
          emissive="#a88a63"
          emissiveIntensity={0.62}
        />
      </mesh>
      {!gateOpen && (
        <mesh position={[3.65, -2.55, 0.6]}>
          <cylinderGeometry args={[0.26, 0.42, 3.6, 8]} />
          <meshStandardMaterial color="#250c12" roughness={0.5} metalness={0.5} />
        </mesh>
      )}

      {/* Sculpted dark crimson roses */}
      <CrimsonRose position={[-3.9, -2.05, 2.9]} rotation={[0.62, 0.42, -0.25]} scale={1.15} />
      <CrimsonRose position={[-2.95, -2.6, 3.6]} rotation={[0.74, 0.2, -0.45]} scale={0.86} petalColorOuter="#6e1520" />
      <CrimsonRose position={[4.15, 2.05, 2.0]} rotation={[0.92, -0.48, 0.35]} scale={1.08} withStem={false} />
      <CrimsonRose position={[3.35, -2.35, 1.8]} rotation={[0.58, -0.36, 0.32]} scale={0.94} petalColorInner="#2a0a10" />

      <instancedMesh ref={petalsRef} args={[petalGeo, petalMat, petalCount]} frustumCulled={false} />

      <PortalGateway
        z={-7.8}
        expandRange={[0.10, 0.23]}
        frameColor="#280a10"
        trimColor="#a88a63"
        outerW={8.4}
        outerH={10.8}
        border={0.56}
      />

      {/* Real swinging double-leaf threshold door */}
      <DoubleRealmGate
        z={-7.6}
        isOpen={gateOpen}
        frameColor="#230b11"
        barColor="#a88a63"
        onHover={(over) => setHoverPrompt(over ? 'Click to unseal The Red Chamber' : null)}
        onLockedClick={handleOpenThreshold}
      />

      <mesh position={[0, -4.6, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 36]} />
        <meshStandardMaterial color="#171315" roughness={0.88} metalness={0.18} />
      </mesh>
    </group>
  );
});
