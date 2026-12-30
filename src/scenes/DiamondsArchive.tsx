import { useMemo, useRef, useEffect, useState, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayingCard3D, type PlayingCardShared } from '../three/PlayingCard3D';
import { PortalGateway } from '../three/PortalGateway';
import { DoubleRealmGate } from '../three/RealmDoors';
import { createDiamondParquetSurface } from '../three/textures';
import { createArchivePlateTexture } from '../three/worldTextures';
import { worldState, setHoverPrompt } from '../state/experienceStore';
import { markPuzzleSolved, collectCard, showToast, openModal, useGameState, isRealmUnlocked } from '../state/gameStore';
import { DIAMONDS_PLATES, checkDiamondsOrder, type DiamondsPlate } from '../puzzles/puzzleLogic';
import { ambientAudio } from '../audio/ambientAudio';

interface DiamondsArchiveProps {
  shared: PlayingCardShared;
}

const CENTER_Z = -132;

export const DiamondsArchive = memo(function DiamondsArchive({ shared }: DiamondsArchiveProps) {
  const { save } = useGameState();
  const rootRef = useRef<THREE.Group>(null);
  const isUnlocked = isRealmUnlocked('diamonds', save);
  const isSolved = Boolean(save.solvedPuzzles.diamonds);
  const kingCollected = Boolean(save.collectedCards['diamonds-king']);

  const [order, setOrder] = useState<DiamondsPlate[]>(worldState.diamondsOrder);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const orreryRef = useRef<THREE.Group>(null);
  const kingRef = useRef<THREE.Group>(null);
  const innerDiamondRef = useRef<THREE.Group>(null);
  const frameOuterRef = useRef<THREE.Mesh>(null);
  const frameInnerRef = useRef<THREE.Mesh>(null);
  const platesRef = useRef<THREE.Group>(null);
  const stacksRef = useRef<THREE.Group>(null);

  const parquet = useMemo(() => createDiamondParquetSurface(7, 7), []);
  const { plateMats, cleanupPlates } = useMemo(() => {
    const map: Record<DiamondsPlate, THREE.MeshStandardMaterial> = {} as Record<DiamondsPlate, THREE.MeshStandardMaterial>;
    const texList: THREE.CanvasTexture[] = [];
    DIAMONDS_PLATES.forEach((p) => {
      const tex = createArchivePlateTexture(p);
      texList.push(tex);
      map[p] = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.34,
        metalness: 0.42,
        emissive: '#3b2410',
        emissiveIntensity: 0.25,
      });
    });
    return {
      plateMats: map,
      cleanupPlates: () => {
        texList.forEach((t) => t.dispose());
        Object.values(map).forEach((m) => m.dispose());
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      parquet.dispose();
      cleanupPlates();
    };
  }, [parquet, cleanupPlates]);

  useEffect(() => {
    if (isSolved) {
      setOrder(['Mirror', 'Key', 'Scale', 'Crown']);
      setSelectedIdx(null);
    }
  }, [isSolved]);

  const archiveColumns = useMemo(() => {
    const list: { x: number; z: number; y: number; rotY: number; count: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const z = 8 - i * 5.2;
      list.push({ x: -5.6, z, y: -1.8 + (i % 2) * 1.4, rotY: 0.48, count: 4 });
      list.push({ x: 5.8, z, y: -1.2 + ((i + 1) % 2) * 1.3, rotY: -0.48, count: 4 });
    }
    return list;
  }, []);

  const handleLecternClick = (idx: number) => {
    if (!isUnlocked) {
      showToast('Archive sealed', 'Align The Obsidian Garden first to enter The Golden Archive.');
      return;
    }
    if (isSolved) {
      openModal({ type: 'choice', realm: 'diamonds' });
      return;
    }
    ambientAudio.playPuzzleClick(1.0 + idx * 0.08);
    if (selectedIdx === null) {
      setSelectedIdx(idx);
      worldState.selectedPlateSlot = idx;
      showToast(`Picked up ${order[idx]}`, 'Click another lectern stand to swap its place in the ledger.');
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      worldState.selectedPlateSlot = null;
      return;
    }
    const next = [...order];
    const tmp = next[selectedIdx];
    next[selectedIdx] = next[idx];
    next[idx] = tmp;
    setOrder(next);
    setSelectedIdx(null);
    worldState.selectedPlateSlot = null;
    worldState.diamondsOrder = next;

    const res = checkDiamondsOrder(next);
    if (res.solved) {
      markPuzzleSolved('diamonds', 'clubs');
      ambientAudio.playUnlockSwell();
      showToast(
        'Ledger aligned',
        'Pick up the King of Diamonds above the orrery. The archway into The Forgotten Forest has swung open.',
        6000,
      );
      setHoverPrompt(null);
    } else {
      showToast('Ledger shifted', `${res.matches} of 4 plates stand in true chronological order.`);
    }
  };

  useFrame((state) => {
    const isNear = worldState.pz < -72 && worldState.pz > -194;
    if (rootRef.current) rootRef.current.visible = isNear;
    if (!isNear) return;
    const t = worldState.reducedMotion ? 0 : state.clock.elapsedTime;
    const vel = worldState.absVelocity * 1.4;

    if (orreryRef.current) {
      orreryRef.current.position.set(-1.1, 0.9 + Math.sin(t * 0.75) * 0.18, 0);
    }
    if (innerDiamondRef.current) {
      innerDiamondRef.current.rotation.y = t * 0.42;
      innerDiamondRef.current.rotation.x = Math.sin(t * 0.35) * 0.14;
    }
    if (frameOuterRef.current && frameInnerRef.current) {
      frameOuterRef.current.rotation.set(t * 0.16 + vel, t * 0.24, Math.PI / 4);
      frameInnerRef.current.rotation.set(-t * 0.22, -t * 0.32 - vel, Math.PI / 4);
    }
    if (kingRef.current) {
      const showKing = isSolved && !kingCollected;
      kingRef.current.visible = showKing;
      if (showKing) {
        kingRef.current.position.y = 3.5 + Math.sin(t * 1.4) * 0.15;
        kingRef.current.rotation.y = t * 0.55;
      }
    }
    if (stacksRef.current) {
      stacksRef.current.children.forEach((child, idx) => {
        child.position.y = archiveColumns[idx].y + Math.sin(t * 0.48 + idx) * 0.22;
      });
    }
    if (platesRef.current) {
      platesRef.current.rotation.z = isSolved ? 0 : t * 0.22;
      platesRef.current.children.forEach((child, i) => {
        const r = isSolved ? 2.65 : 3.25;
        const a = (i / 4) * Math.PI * 2;
        child.position.set(
          THREE.MathUtils.lerp(child.position.x, Math.cos(a) * r, 0.08),
          THREE.MathUtils.lerp(child.position.y, Math.sin(a) * r, 0.08),
          0.35,
        );
      });
    }
  });

  const lecternXs = [-3.3, -1.65, 0, 1.65];

  return (
    <group ref={rootRef} position={[0, 0, CENTER_Z]}>
      <pointLight position={[-1.2, 7.2, 5.8]} intensity={14} decay={1.5} distance={30} color="#f0e2c8" />
      <pointLight position={[5.2, 3.8, -3.5]} intensity={13} decay={1.5} distance={24} color="#a88a63" />
      <pointLight position={[-5.2, 1.4, -1.2]} intensity={10} decay={1.6} distance={22} color="#e8ddd0" />

      <mesh position={[0, -4.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial
          map={parquet.map}
          roughnessMap={parquet.roughnessMap}
          bumpMap={parquet.bumpMap}
          bumpScale={0.04}
          roughness={0.82}
          metalness={0.24}
        />
      </mesh>

      {/* Four physical antique brass card-placement lecterns holding engraved 3D plates */}
      {order.map((plate, idx) => {
        const lifted = selectedIdx === idx;
        return (
          <group key={idx} position={[lecternXs[idx], -2.25, 5.8]}>
            <mesh position={[0, -1.0, 0]}>
              <boxGeometry args={[0.38, 2.0, 0.38]} />
              <meshStandardMaterial color="#34281f" roughness={0.5} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[0.92, 0.14, 0.62]} />
              <meshStandardMaterial color={isSolved ? '#e8ddd0' : '#a88a63'} metalness={0.94} roughness={0.22} />
            </mesh>
            {/* Interactive engraved 3D plate */}
            <mesh
              position={[0, lifted ? 1.15 : 0.72, 0.04]}
              rotation={[-0.22, 0, 0]}
              material={plateMats[plate]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoverPrompt(
                  isSolved
                    ? `Archive aligned: ${plate}`
                    : selectedIdx === null
                      ? `Pick up ${plate} plate`
                      : selectedIdx === idx
                        ? `Put down ${plate} plate`
                        : `Swap ${order[selectedIdx]} with ${plate}`,
                );
              }}
              onPointerOut={() => setHoverPrompt(null)}
              onClick={(e) => {
                if (worldState.isDraggingLook) return;
                e.stopPropagation();
                handleLecternClick(idx);
              }}
            >
              <boxGeometry args={[0.95, 1.32, 0.07]} />
            </mesh>
          </group>
        );
      })}

      {[-11, -5, 1, 7].map((az, idx) => (
        <group key={idx} position={[0, 1.2, az]}>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <torusGeometry args={[9.2, 0.26, 4, 4]} />
            <meshStandardMaterial color="#a88a63" metalness={0.92} roughness={0.24} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <torusGeometry args={[9.85, 0.14, 4, 4]} />
            <meshStandardMaterial color="#e8ddd0" metalness={0.32} roughness={0.48} />
          </mesh>
        </group>
      ))}

      {[-7.2, 7.2].map((cx, sIdx) =>
        [-8, -1, 6].map((cz, i) => (
          <group key={`${sIdx}-${i}`} position={[cx, -4.4, cz]}>
            <mesh position={[0, 5.2, 0]}>
              <boxGeometry args={[0.92, 10.4, 0.92]} />
              <meshStandardMaterial color="#3c2f27" roughness={0.44} metalness={0.35} />
            </mesh>
            <mesh position={[0, 10.5, 0]}>
              <boxGeometry args={[1.18, 0.24, 1.18]} />
              <meshStandardMaterial color="#a88a63" metalness={0.94} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[1.22, 0.3, 1.22]} />
              <meshStandardMaterial color="#a88a63" metalness={0.94} roughness={0.22} />
            </mesh>
          </group>
        )),
      )}

      <group ref={stacksRef}>
        {archiveColumns.map((col, idx) => (
          <group key={idx} position={[col.x, col.y, col.z]} rotation={[0, col.rotY, 0]}>
            {Array.from({ length: col.count }).map((_, k) => (
              <group key={k} position={[0, k * 0.92, -k * 0.22]} rotation={[0, k * 0.08, 0]} scale={0.62}>
                <PlayingCard3D shared={shared} variant={k === 0 ? 'diamonds' : k % 2 === 0 ? 'hero' : 'diamonds'} />
              </group>
            ))}
          </group>
        ))}
      </group>

      <group
        ref={orreryRef}
        position={[-1.1, 0.9, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt(isSolved ? 'Make or review Archive choice' : 'Swap the four plates on the brass lecterns');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          if (isSolved) openModal({ type: 'choice', realm: 'diamonds' });
          else showToast('Golden Orrery', 'Click two engraved plates on the four brass lecterns ahead to swap them into chronological order.');
        }}
      >
        <group ref={innerDiamondRef} scale={[1.38, 2.25, 1.38]}>
          <mesh>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={isSolved ? '#e8ddd0' : '#cbbba8'}
              roughness={0.18}
              metalness={0.42}
              emissive={isSolved ? '#a88a63' : '#735838'}
              emissiveIntensity={isSolved ? 0.55 : 0.2}
            />
          </mesh>
          <mesh scale={1.018}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#a88a63" wireframe transparent opacity={0.68} />
          </mesh>
        </group>
        <group ref={platesRef}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.38, 0.38, 0.08]} />
              <meshStandardMaterial
                color={isSolved ? '#e8ddd0' : '#a88a63'}
                metalness={0.94}
                roughness={0.22}
                emissive={isSolved ? '#a88a63' : '#000000'}
                emissiveIntensity={isSolved ? 0.45 : 0}
              />
            </mesh>
          ))}
        </group>
        <mesh ref={frameOuterRef}>
          <torusGeometry args={[3.4, 0.08, 4, 4]} />
          <meshStandardMaterial color="#a88a63" metalness={0.96} roughness={0.18} />
        </mesh>
        <mesh ref={frameInnerRef}>
          <torusGeometry args={[2.75, 0.055, 4, 4]} />
          <meshStandardMaterial color="#e8ddd0" metalness={0.85} roughness={0.26} />
        </mesh>
      </group>

      {/* Physical pickupable King of Diamonds */}
      <group
        ref={kingRef}
        position={[-1.1, 3.5, 0]}
        scale={0.72}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoverPrompt('Pick up King of Diamonds');
        }}
        onPointerOut={() => setHoverPrompt(null)}
        onClick={(e) => {
          if (worldState.isDraggingLook) return;
          e.stopPropagation();
          collectCard('diamonds-king', false, 'King of Diamonds');
          ambientAudio.playDiscovery();
          setHoverPrompt(null);
        }}
      >
        <PlayingCard3D shared={shared} variant="diamonds" />
      </group>

      <PortalGateway
        z={-14.2}
        expandRange={[0.79, 0.9]}
        frameColor="#2b171b"
        trimColor="#b87980"
        outerW={8.8}
        outerH={11.0}
        border={0.5}
        twistOnScroll
      />

      <DoubleRealmGate
        z={-14.0}
        isOpen={isSolved}
        frameColor="#261419"
        barColor="#b87980"
        onHover={(over) => setHoverPrompt(over ? 'Locked: Arrange the four Archive plates chronologically' : null)}
        onLockedClick={() => openModal({ type: 'locked', target: 'clubs' })}
      />
    </group>
  );
});
