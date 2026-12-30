import { useMemo, useRef, useEffect, useState, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayingCard3D, type PlayingCardShared } from '../three/PlayingCard3D';
import { CrimsonRose } from '../three/CrimsonRose';
import { DoubleRealmGate } from '../three/RealmDoors';
import { createClubSculptureGeometry, createTwistedBranchGeometry } from '../three/geometries';
import { createMarbleSurface } from '../three/textures';
import { createWaystoneTexture } from '../three/worldTextures';
import { worldState, setHoverPrompt } from '../state/experienceStore';
import {
  markPuzzleSolved,
  collectCard,
  showToast,
  openModal,
  useGameState,
  isRealmUnlocked,
  isFinalHandUnlocked,
} from '../state/gameStore';
import {
  checkClubsStep,
  checkFinalHand,
  FINAL_SOCKETS,
  type CompassDirection,
  type SocketSuit,
} from '../puzzles/puzzleLogic';
import { CARD_BY_ID } from '../data/cards';
import { ambientAudio } from '../audio/ambientAudio';

interface ClubsForestProps {
  shared: PlayingCardShared;
}

const CENTER_Z = -176;

const WAYSTONES: { z: number; x: number; dir: CompassDirection; label: string }[] = [
  { z: 4.5, x: -3.2, dir: 'East', label: 'Pale Rose' },
  { z: -0.5, x: 3.1, dir: 'South', label: 'Sunken Root' },
  { z: -5.2, x: -2.4, dir: 'North', label: 'Trefoil Arch' },
];

export const ClubsForest = memo(function ClubsForest({ shared }: ClubsForestProps) {
  const { save } = useGameState();
  const rootRef = useRef<THREE.Group>(null);
  const isUnlocked = isRealmUnlocked('clubs', save);
  const isSolved = Boolean(save.solvedPuzzles.clubs);
  const sovereignCollected = Boolean(save.collectedCards['clubs-sovereign']);
  const finalReady = isFinalHandUnlocked(save);
  const finalSolved = Boolean(save.solvedPuzzles.final);

  const [pathStep, setPathStep] = useState(worldState.clubsPathStep);
  const [placements, setPlacements] = useState<Record<SocketSuit, string | null>>(worldState.finalPlacements);

  const clubRef = useRef<THREE.Group>(null);
  const sovereignRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Group>(null);
  const codaCardRefs = useRef<(THREE.Group | null)[]>([]);

  const { clubGeo, barkMat, mossMat, forestFloor, trees, vines, waystoneMats, cleanupWaystones } = useMemo(() => {
    const cGeo = createClubSculptureGeometry(1.75, 0.36);
    const bMat = new THREE.MeshStandardMaterial({ color: '#1b1115', roughness: 0.86, metalness: 0.14 });
    const mMat = new THREE.MeshStandardMaterial({ color: '#34141d', roughness: 0.78, metalness: 0.08 });
    const fl = createMarbleSurface('#161013', '#3b1018', 6, 6);

    const treeDefs: [THREE.Vector3[], number, number][] = [
      [[new THREE.Vector3(-7.6, -4.4, 8), new THREE.Vector3(-6.8, -0.5, 6.2), new THREE.Vector3(-4.2, 4.4, 5.2), new THREE.Vector3(-0.6, 7.6, 4.2)], 0.72, 0.14],
      [[new THREE.Vector3(7.6, -4.4, 8), new THREE.Vector3(6.4, -0.2, 6.0), new THREE.Vector3(4.0, 4.6, 5.0), new THREE.Vector3(0.6, 7.6, 4.2)], 0.72, 0.14],
      [[new THREE.Vector3(-8.8, -4.4, 1.4), new THREE.Vector3(-7.2, 0.2, 0.2), new THREE.Vector3(-4.6, 5.2, -0.6), new THREE.Vector3(-0.4, 8.2, -1.2)], 0.85, 0.16],
      [[new THREE.Vector3(8.8, -4.4, 1.4), new THREE.Vector3(7.0, 0.6, 0.2), new THREE.Vector3(4.2, 5.4, -0.6), new THREE.Vector3(0.5, 8.2, -1.2)], 0.85, 0.16],
      [[new THREE.Vector3(-7.8, -4.4, -6.2), new THREE.Vector3(-6.2, 0.4, -7.2), new THREE.Vector3(-3.8, 5.0, -7.8), new THREE.Vector3(-0.2, 7.8, -8.2)], 0.78, 0.14],
      [[new THREE.Vector3(7.8, -4.4, -6.2), new THREE.Vector3(6.4, 0.2, -7.0), new THREE.Vector3(3.6, 5.2, -7.8), new THREE.Vector3(0.3, 7.8, -8.2)], 0.78, 0.14],
      [[new THREE.Vector3(-6.5, -4.4, -14.2), new THREE.Vector3(-5.0, 0.2, -15.0), new THREE.Vector3(-2.6, 4.8, -15.8), new THREE.Vector3(0.2, 7.4, -16.0)], 0.74, 0.14],
      [[new THREE.Vector3(6.5, -4.4, -14.2), new THREE.Vector3(5.2, 0.4, -15.0), new THREE.Vector3(2.8, 4.8, -15.8), new THREE.Vector3(-0.2, 7.4, -16.0)], 0.74, 0.14],
    ];

    const vineDefs: [THREE.Vector3[], number, number][] = [
      [[new THREE.Vector3(-4.2, -4.4, 2.2), new THREE.Vector3(-3.4, -2.5, 1.8), new THREE.Vector3(-4.1, -0.6, 1.1)], 0.16, 0.04],
      [[new THREE.Vector3(4.4, -4.4, 1.2), new THREE.Vector3(3.5, -2.6, 0.6), new THREE.Vector3(4.2, -0.5, 0.1)], 0.14, 0.04],
      [[new THREE.Vector3(-2.8, -4.4, -4.8), new THREE.Vector3(-2.2, -2.2, -4.4), new THREE.Vector3(-3.0, -0.2, -4.6)], 0.14, 0.03],
      [[new THREE.Vector3(2.6, -4.4, -5.2), new THREE.Vector3(2.1, -2.4, -4.8), new THREE.Vector3(2.9, -0.5, -4.4)], 0.13, 0.03],
    ];

    const textures = WAYSTONES.map((w) => createWaystoneTexture(w.dir as 'East' | 'South' | 'North', w.label));
    const mats = textures.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.44,
          metalness: 0.16,
          emissive: '#3a2228',
          emissiveIntensity: 0.48,
        }),
    );

    return {
      clubGeo: cGeo,
      barkMat: bMat,
      mossMat: mMat,
      forestFloor: fl,
      trees: treeDefs.map(([pts, r0, r1]) => createTwistedBranchGeometry(pts, r0, r1, 28, 9)),
      vines: vineDefs.map(([pts, r0, r1]) => createTwistedBranchGeometry(pts, r0, r1, 18, 6)),
      waystoneMats: mats,
      cleanupWaystones: () => {
        textures.forEach((t) => t.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      clubGeo.dispose();
      barkMat.dispose();
      mossMat.dispose();
      forestFloor.dispose();
      trees.forEach((g) => g.dispose());
      vines.forEach((g) => g.dispose());
      cleanupWaystones();
    };
  }, [clubGeo, barkMat, mossMat, forestFloor, trees, vines, cleanupWaystones]);

  useEffect(() => {
    if (isSolved) setPathStep(3);
  }, [isSolved]);

  useEffect(() => {
    if (finalSolved) {
      setPlacements({
        hearts: 'hearts-queen',
        spades: 'spades-jack',
        diamonds: 'diamonds-king',
        clubs: 'clubs-sovereign',
      });
    }
  }, [finalSolved]);

  const handleWaystoneClick = (dir: CompassDirection, label: string) => {
    if (!isUnlocked) {
      showToast('Forest sealed', 'Complete The Golden Archive first to walk the hidden trail.');
      return;
    }
    if (isSolved) {
      openModal({ type: 'choice', realm: 'clubs' });
      return;
    }
    const res = checkClubsStep(pathStep, dir);
    if (res.correct) {
      if (res.completed) {
        setPathStep(3);
        worldState.clubsPathStep = 3;
        markPuzzleSolved('clubs');
        ambientAudio.playUnlockSwell();
        showToast(
          'The canopy parts',
          'Pick up the Sovereign of Clubs rising ahead. The Final Hand altar now stands open past the trees.',
          6000,
        );
      } else {
        const next = pathStep + 1;
        setPathStep(next);
        worldState.clubsPathStep = next;
        ambientAudio.playDiscovery();
        showToast(`${dir} waystone lit`, `${label} answers. Follow the next mossy beacon onward.`);
      }
      setHoverPrompt(null);
    } else {
      setPathStep(0);
      worldState.clubsPathStep = 0;
      ambientAudio.playErrorThud();
      showToast('Mist closes', 'Follow the trail from the codex: East (Pale Rose), South (Sunken Root), North (Trefoil Arch).');
    }
  };

  const handleSocketClick = (socket: SocketSuit) => {
    if (!finalReady) {
      showToast('Altar sealed', 'Light the three mossy waystones to unseal The Final Hand.');
      return;
    }
    const heldCrown = worldState.selectedCrownId;
    if (heldCrown) {
      const next = { ...placements, [socket]: heldCrown };
      setPlacements(next);
      worldState.finalPlacements = next;
      worldState.selectedCrownId = null;
      ambientAudio.playPuzzleClick(1.1);
      const res = checkFinalHand(next);
      if (res.solved) {
        ambientAudio.playUnlockSwell();
        showToast(
          'All four crowns seated',
          'Click the central Ace resting on the altar to choose the covenant and seal an ending.',
          6000,
        );
      } else {
        showToast(`Placed on ${socket} throne`, `${res.matches} of 4 crowns sit in their native chamber.`);
      }
      return;
    }
    if (placements[socket]) {
      worldState.selectedCrownId = placements[socket];
      const next = { ...placements, [socket]: null };
      setPlacements(next);
      worldState.finalPlacements = next;
      ambientAudio.playParchmentCue(0.45);
      showToast('Picked up card', `Holding ${CARD_BY_ID[worldState.selectedCrownId!]?.title ?? 'card'}. Click a throne socket.`);
    } else {
      openModal({ type: 'puzzle', realm: 'final' });
    }
  };

  useFrame((state) => {
    const isNear = worldState.pz < -118;
    if (rootRef.current) rootRef.current.visible = isNear;
    if (!isNear) return;
    const t = worldState.reducedMotion ? 0 : state.clock.elapsedTime;
    if (clubRef.current) {
      clubRef.current.position.set(1.25, 0.35 + Math.sin(t * 0.65) * 0.18, 0.2);
      clubRef.current.rotation.y = t * 0.22;
    }
    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.08;
    }
    if (sovereignRef.current) {
      const show = isSolved && !sovereignCollected;
      sovereignRef.current.visible = show;
      if (show) {
        sovereignRef.current.position.y = 3.15 + Math.sin(t * 1.4) * 0.16;
        sovereignRef.current.rotation.y = t * 0.55;
      }
    }

    const ending = worldState.activeEnding;
    codaCardRefs.current.forEach((grp, i) => {
      if (!grp) return;
      const u = i - 2;
      let tx = u * 0.72;
      let ty = -Math.abs(u) * 0.16;
      let tz = i * 0.032;
      let rx = 0;
      let ry = 0;
      let rz = -u * 0.16;

      if (ending === 'reunion') {
        const angle = (i / 5) * Math.PI * 2 + t * 0.25;
        tx = Math.cos(angle) * 2.15;
        ty = Math.sin(angle) * 1.15;
        tz = 1.65 + Math.sin(angle * 2) * 0.35;
        rx = Math.PI / 2 - 0.35;
        ry = t * 0.22 + i * 0.25;
        rz = 0;
      } else if (ending === 'severance') {
        tx = u * 1.25;
        ty = Math.sin(t * 0.8 + i) * 0.35 + (i % 2 === 0 ? 0.5 : -0.2);
        tz = 1.4 + Math.abs(u) * 0.42;
        rx = Math.PI / 2 - 0.42;
        ry = u * 0.38;
        rz = u * 0.28;
      } else if (ending === 'vault') {
        tx = 0;
        ty = 0;
        tz = 0.65 + i * 0.085;
        rx = Math.PI / 2;
        ry = 0;
        rz = 0;
      }

      grp.position.x = THREE.MathUtils.lerp(grp.position.x, tx, 0.06);
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, ty, 0.06);
      grp.position.z = THREE.MathUtils.lerp(grp.position.z, tz, 0.06);
      grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, rx, 0.06);
      grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, ry, 0.06);
      grp.rotation.z = THREE.MathUtils.lerp(grp.rotation.z, rz, 0.06);
    });
  });

  const socketXs = [-2.2, -0.75, 0.75, 2.2];

  return (
    <group ref={rootRef} position={[0, 0, CENTER_Z]}>
      <pointLight position={[1.2, 6.2, 5.2]} intensity={14} decay={1.5} distance={26} color="#e8ddd0" />
      <pointLight position={[-4.8, 2.5, 1.5]} intensity={16} decay={1.5} distance={24} color="#871d27" />
      <pointLight position={[3.8, 1.8, -5.0]} intensity={14} decay={1.5} distance={22} color="#b87980" />
      <pointLight position={[0.4, 3.2, 4.4]} intensity={12} decay={1.6} distance={16} color="#a88a63" />
      <pointLight position={[0, 4.2, -18.2]} intensity={10} decay={1.6} distance={14} color="#e8ddd0" />

      <mesh position={[0, -4.4, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 62]} />
        <meshStandardMaterial
          map={forestFloor.map}
          roughnessMap={forestFloor.roughnessMap}
          bumpMap={forestFloor.bumpMap}
          bumpScale={0.07}
          roughness={0.86}
          metalness={0.08}
        />
      </mesh>

      {trees.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={barkMat} />
      ))}

      {vines.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={mossMat} />
      ))}

      {[
        { x: -4.2, y: -2.0, z: 1.8, rx: -0.14, ry: 0.42, rz: 0.14, v: 'clubs' as const },
        { x: 4.4, y: -2.1, z: 0.8, rx: 0.1, ry: -0.45, rz: -0.12, v: 'clubs' as const },
        { x: -2.9, y: -2.2, z: -4.9, rx: -0.08, ry: 0.25, rz: 0.18, v: 'spades' as const },
        { x: 2.7, y: -2.2, z: -5.1, rx: 0.12, ry: -0.28, rz: -0.16, v: 'hearts' as const },
      ].map((m, idx) => (
        <group key={idx} position={[m.x, m.y, m.z]} rotation={[m.rx, m.ry, m.rz]} scale={1.12}>
          <PlayingCard3D shared={shared} variant={m.v} />
        </group>
      ))}

      <mesh position={[1.25, -4.08, 0.2]}>
        <cylinderGeometry args={[3.4, 4.1, 0.68, 24]} />
        <meshStandardMaterial color="#1f1317" roughness={0.74} metalness={0.22} />
      </mesh>

      {/* Three interactive mossy directional waystone lanterns: click in order East -> South -> North */}
      {WAYSTONES.map((w, i) => {
        const lit = isSolved || pathStep > i;
        return (
          <group
            key={w.dir}
            position={[w.x, -3.55, w.z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoverPrompt(lit ? `${w.dir} waystone illuminated` : `Light ${w.dir} waystone (${w.label})`);
            }}
            onPointerOut={() => setHoverPrompt(null)}
            onClick={(e) => {
              if (worldState.isDraggingLook) return;
              e.stopPropagation();
              handleWaystoneClick(w.dir, w.label);
            }}
          >
            <mesh position={[0, 0.72, 0]}>
              <cylinderGeometry args={[0.32, 0.42, 1.55, 6]} />
              <meshStandardMaterial color="#1f1519" roughness={0.8} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0.92, 0.4]} material={waystoneMats[i]}>
              <planeGeometry args={[0.62, 0.62]} />
            </mesh>
            <mesh position={[0, 1.72, 0]}>
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial
                color={lit ? '#e8ddd0' : '#4a383f'}
                emissive={lit ? '#a88a63' : '#000000'}
                emissiveIntensity={lit ? 1.25 : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Central Carved Club Trefoil Reliquary */}
      <group
        ref={clubRef}
        position={[1.25, 0.35, 0.2]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt(isSolved ? 'Make or review Forest promise' : 'Click the three mossy waystones: East, South, North');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          if (isSolved) openModal({ type: 'choice', realm: 'clubs' });
          else showToast('Forgotten Trail', 'Walk up and click the three carved waystones directly: Pale Rose (East), Sunken Root (South), Trefoil Arch (North).');
        }}
      >
        <mesh geometry={clubGeo}>
          <meshStandardMaterial color="#34141d" roughness={0.34} metalness={0.58} emissive="#22080f" emissiveIntensity={0.3} />
        </mesh>
        <mesh geometry={clubGeo} scale={[1.06, 1.06, 0.42]}>
          <meshStandardMaterial color="#a88a63" roughness={0.22} metalness={0.94} />
        </mesh>
        <group ref={haloRef}>
          <mesh>
            <torusGeometry args={[2.9, 0.04, 10, 64]} />
            <meshStandardMaterial color="#b87980" roughness={0.42} metalness={0.72} />
          </mesh>
        </group>
      </group>

      {/* Physical pickupable Sovereign of Clubs */}
      <group
        ref={sovereignRef}
        position={[1.25, 3.15, 0.2]}
        scale={0.72}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt('Pick up Sovereign of Clubs');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          collectCard('clubs-sovereign', false, 'Sovereign of Clubs');
          ambientAudio.playDiscovery();
          setHoverPrompt(null);
        }}
      >
        <PlayingCard3D shared={shared} variant="clubs" />
      </group>

      {[
        [-3.6, -3.55, 3.2, 0.96],
        [-1.8, -3.72, 2.8, 0.8],
        [3.4, -3.58, 2.6, 1.05],
        [4.8, -3.45, -1.6, 1.15],
        [-4.9, -3.5, -2.5, 1.08],
      ].map(([x, y, z, s], i) => (
        <CrimsonRose
          key={i}
          position={[x, y, z]}
          rotation={[0.28, i * 1.1, 0.14]}
          scale={s}
          petalColorInner="#3b1018"
          petalColorOuter="#b87980"
        />
      ))}

      {/* Rooted gate shielding The Final Hand until Clubs waystones ignite */}
      <DoubleRealmGate
        z={-9.5}
        isOpen={isSolved}
        frameColor="#1e1217"
        barColor="#a88a63"
        onHover={(over) => setHoverPrompt(over ? 'Locked: Light the three forest waystones' : null)}
        onLockedClick={() => openModal({ type: 'locked', target: 'altar' })}
      />

      {/* Final Hand 3D Sanctuary Altar */}
      <group position={[0, -3.55, -19.2]}>
        <mesh position={[0, -0.45, 0]}>
          <boxGeometry args={[6.4, 0.82, 3.6]} />
          <meshStandardMaterial color="#1d1215" roughness={0.48} metalness={0.42} />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <boxGeometry args={[6.6, 0.08, 3.8]} />
          <meshStandardMaterial color="#a88a63" roughness={0.26} metalness={0.94} />
        </mesh>

        {/* Four recessed interactive 3D Crown Throne Sockets right on the altar surface */}
        {FINAL_SOCKETS.map((socket, idx) => {
          const placed = Boolean(placements[socket]);
          return (
            <mesh
              key={socket}
              position={[socketXs[idx], 0.05, 1.25]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoverPrompt(
                  worldState.selectedCrownId
                    ? `Place card on ${socket} throne`
                    : placed
                      ? `Swap ${socket} throne`
                      : `Empty ${socket} throne (select a Crown card)`,
                );
              }}
              onPointerOut={() => setHoverPrompt(null)}
              onClick={(e) => {
                if (worldState.isDraggingLook) return;
                e.stopPropagation();
                handleSocketClick(socket);
              }}
            >
              <planeGeometry args={[1.0, 1.32]} />
              <meshStandardMaterial
                color={placed ? '#871d27' : '#2a181c'}
                emissive={placed ? '#a88a63' : '#000000'}
                emissiveIntensity={placed ? 0.5 : 0}
                metalness={0.62}
                roughness={0.34}
              />
            </mesh>
          );
        })}

        {/* Five converging altar cards (click to turn the covenant when ready) */}
        <group
          position={[0, 0.14, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (finalReady) setHoverPrompt('Click altar Ace to seal the Final Hand covenant');
          }}
          onPointerOut={() => setHoverPrompt(null)}
          onClick={(e) => {
            if (worldState.isDraggingLook) return;
            e.stopPropagation();
            if (finalReady) {
              ambientAudio.playUnlockSwell();
              openModal({ type: 'puzzle', realm: 'final' });
            }
          }}
        >
          {(['hearts', 'spades', 'hero', 'diamonds', 'clubs'] as const).map((variant, i) => {
            const u = i - 2;
            return (
              <group
                key={variant}
                ref={(el) => {
                  codaCardRefs.current[i] = el;
                }}
                position={[u * 0.72, -Math.abs(u) * 0.16, i * 0.032]}
                rotation={[0, 0, -u * 0.16]}
                scale={0.62}
              >
                <PlayingCard3D shared={shared} variant={variant} />
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
});
