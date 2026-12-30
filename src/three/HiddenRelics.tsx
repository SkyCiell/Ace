import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { HIDDEN_OBJECTS, type HiddenObjectDef } from '../data/story';
import { discoverObject, useGameState, isRealmUnlocked } from '../state/gameStore';
import { ambientAudio } from '../audio/ambientAudio';
import { worldState } from '../state/experienceStore';
import { createClubSculptureGeometry, createCardShardGeometry } from './geometries';

interface RelicSharedGeos {
  gobletGeo: THREE.LatheGeometry;
  shardGeo: THREE.BufferGeometry;
  clubGeo: THREE.ExtrudeGeometry;
  haloGeo: THREE.TorusGeometry;
  hitGeo: THREE.SphereGeometry;
}

let cachedRelicGeos: RelicSharedGeos | null = null;

function getRelicGeos(): RelicSharedGeos {
  if (cachedRelicGeos) return cachedRelicGeos;
  const pts = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.18, -0.34),
    new THREE.Vector2(0.06, -0.22),
    new THREE.Vector2(0.05, -0.02),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.25, 0.34),
    new THREE.Vector2(0.21, 0.34),
  ];
  cachedRelicGeos = {
    gobletGeo: new THREE.LatheGeometry(pts, 14),
    shardGeo: createCardShardGeometry(),
    clubGeo: createClubSculptureGeometry(0.32, 0.08),
    haloGeo: new THREE.TorusGeometry(0.56, 0.018, 8, 32),
    hitGeo: new THREE.SphereGeometry(1.08, 6, 6),
  };
  return cachedRelicGeos;
}

function ArtifactMesh({
  id,
  found,
  hovered,
  tint,
  geos,
}: {
  id: string;
  found: boolean;
  hovered: boolean;
  tint: string;
  geos: RelicSharedGeos;
}) {
  const metalColor = found ? '#3c3437' : '#a88a63';
  const bodyColor = found ? '#231d1f' : '#e8ddd0';
  const emissive = found ? '#000000' : tint;
  const emissiveIntensity = found ? 0 : hovered ? 1.1 : 0.45;
  const { gobletGeo, shardGeo, clubGeo } = geos;

  if (id === 'obj-hearts-letter') {
    return (
      <group rotation={[0.15, 0.3, -0.18]}>
        <mesh>
          <boxGeometry args={[0.62, 0.42, 0.05]} />
          <meshStandardMaterial color={bodyColor} roughness={0.6} metalness={0.18} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.4} />
        </mesh>
        <mesh position={[0, 0, 0.036]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.12, 0.03, 14]} />
          <meshStandardMaterial color={found ? '#3b1018' : '#871d27'} roughness={0.35} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
      </group>
    );
  }
  if (id === 'obj-hearts-chalice') {
    return (
      <mesh geometry={gobletGeo}>
        <meshStandardMaterial color={metalColor} metalness={0.9} roughness={0.26} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.5} />
      </mesh>
    );
  }
  if (id === 'obj-hearts-thorn') {
    return (
      <group>
        <mesh rotation={[0.2, 0.4, 0.1]}>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshPhysicalMaterial color={found ? '#2c0b12' : '#871d27'} roughness={0.48} sheen={0.8} sheenColor="#b87980" emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh position={[0, -0.24, 0]} rotation={[0, 0, 0.12]}>
          <cylinderGeometry args={[0.025, 0.04, 0.42, 6]} />
          <meshStandardMaterial color="#2a2123" roughness={0.5} metalness={0.6} />
        </mesh>
      </group>
    );
  }
  if (id === 'obj-spades-lantern') {
    return (
      <group>
        <mesh>
          <cylinderGeometry args={[0.16, 0.14, 0.38, 6, 1, true]} />
          <meshStandardMaterial color={found ? '#2f2b2d' : '#aaa5a5'} metalness={0.9} roughness={0.28} side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial color="#e8ddd0" emissive={emissive} emissiveIntensity={emissiveIntensity * 1.4} />
        </mesh>
        <mesh position={[0, 0.23, 0]}>
          <coneGeometry args={[0.2, 0.12, 6]} />
          <meshStandardMaterial color="#2a2629" metalness={0.88} roughness={0.26} />
        </mesh>
      </group>
    );
  }
  if (id === 'obj-spades-crown') {
    return (
      <group rotation={[0.35, 0.1, 0]}>
        <mesh>
          <torusGeometry args={[0.24, 0.045, 6, 16]} />
          <meshStandardMaterial color={found ? '#332f32' : '#aaa5a5'} metalness={0.95} roughness={0.2} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.6} />
        </mesh>
        {[0, 1, 2, 3].map((k) => {
          const a = (k / 4) * Math.PI * 2;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.22, 0.16, Math.sin(a) * 0.22]}>
              <coneGeometry args={[0.045, 0.16, 4]} />
              <meshStandardMaterial color={metalColor} metalness={0.95} roughness={0.2} />
            </mesh>
          );
        })}
      </group>
    );
  }
  if (id === 'obj-spades-shard') {
    return (
      <mesh geometry={shardGeo} scale={0.92} rotation={[0.2, 0.5, 0.4]}>
        <meshStandardMaterial color={found ? '#242022' : '#aaa5a5'} metalness={0.94} roughness={0.18} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.8} />
      </mesh>
    );
  }
  if (id === 'obj-diamonds-mirror') {
    return (
      <group>
        <mesh scale={[0.78, 1.12, 1]}>
          <torusGeometry args={[0.26, 0.038, 8, 24]} />
          <meshStandardMaterial color={metalColor} metalness={0.95} roughness={0.2} />
        </mesh>
        <mesh scale={[0.72, 1.04, 0.2]}>
          <sphereGeometry args={[0.24, 16, 16]} />
          <meshStandardMaterial color={found ? '#2c2520' : '#e8ddd0'} metalness={0.85} roughness={0.16} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.7} />
        </mesh>
      </group>
    );
  }
  if (id === 'obj-diamonds-scale') {
    return (
      <group>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.64, 0.035, 0.035]} />
          <meshStandardMaterial color={metalColor} metalness={0.94} roughness={0.2} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.025, 0.035, 0.44, 8]} />
          <meshStandardMaterial color={metalColor} metalness={0.92} roughness={0.24} />
        </mesh>
        {[-0.28, 0.28].map((x) => (
          <mesh key={x} position={[x, -0.04, 0]}>
            <cylinderGeometry args={[0.1, 0.06, 0.05, 12]} />
            <meshStandardMaterial color={metalColor} metalness={0.92} roughness={0.24} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.6} />
          </mesh>
        ))}
      </group>
    );
  }
  if (id === 'obj-diamonds-codex') {
    return (
      <group rotation={[0.28, -0.35, 0.18]}>
        <mesh>
          <boxGeometry args={[0.42, 0.54, 0.12]} />
          <meshStandardMaterial color={found ? '#2a1d18' : '#3b1018'} roughness={0.5} metalness={0.35} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.45} />
        </mesh>
        <mesh position={[0.02, 0, 0]}>
          <boxGeometry args={[0.38, 0.5, 0.09]} />
          <meshStandardMaterial color="#e8ddd0" roughness={0.6} metalness={0.1} />
        </mesh>
        <mesh position={[-0.21, 0, 0]}>
          <boxGeometry args={[0.04, 0.56, 0.14]} />
          <meshStandardMaterial color={metalColor} metalness={0.95} roughness={0.22} />
        </mesh>
      </group>
    );
  }
  if (id === 'obj-clubs-rose') {
    return (
      <mesh rotation={[0.4, 0.2, 0]}>
        <octahedronGeometry args={[0.24, 1]} />
        <meshPhysicalMaterial color={found ? '#2a131a' : '#b87980'} roughness={0.5} sheen={0.9} sheenColor="#e8ddd0" emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </mesh>
    );
  }
  if (id === 'obj-clubs-signet') {
    return (
      <group rotation={[0.4, 0.2, 0.1]}>
        <mesh>
          <torusGeometry args={[0.22, 0.06, 8, 20]} />
          <meshStandardMaterial color={metalColor} metalness={0.94} roughness={0.24} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.6} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
          <meshStandardMaterial color={found ? '#2c1118' : '#871d27'} roughness={0.32} metalness={0.4} />
        </mesh>
      </group>
    );
  }
  return (
    <mesh geometry={clubGeo}>
      <meshStandardMaterial color={metalColor} metalness={0.86} roughness={0.28} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.65} />
    </mesh>
  );
}

function RelicBeacon({
  def,
  found,
  unlocked,
  geos,
}: {
  def: HiddenObjectDef;
  found: boolean;
  unlocked: boolean;
  geos: RelicSharedGeos;
}) {
  const grpRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const colorMap: Record<HiddenObjectDef['realm'], string> = {
    ace: '#a88a63',
    hearts: '#b87980',
    spades: '#aaa5a5',
    diamonds: '#a88a63',
    clubs: '#b87980',
  };
  const tint = colorMap[def.realm];

  useFrame((state) => {
    if (!grpRef.current || !haloRef.current) return;
    const isNear = Math.abs(def.position[2] - worldState.pz) < 58;
    grpRef.current.visible = isNear;
    if (!isNear) return;
    const t = worldState.reducedMotion ? 0 : state.clock.elapsedTime;
    const offset = def.id.length * 0.45;
    grpRef.current.position.y = def.position[1] + (found ? -0.14 : Math.sin(t * 1.2 + offset) * 0.13);
    grpRef.current.rotation.y = t * (found ? 0.12 : 0.48) + offset;
    haloRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.8 + offset) * 0.2;
    const targetScale = found ? 0.72 : hovered ? 1.28 : 1.04;
    const next = THREE.MathUtils.lerp(grpRef.current.scale.x, targetScale, 0.14);
    grpRef.current.scale.setScalar(next);
  });

  if (!unlocked) return null;

  return (
    <group
      ref={grpRef}
      position={def.position}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!found) {
          setHovered(true);
          worldState.cardHovered = true;
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        worldState.cardHovered = false;
      }}
      onClick={(e) => {
        if (worldState.isDraggingLook) return;
        e.stopPropagation();
        if (found) return;
        const ok = discoverObject(def.id);
        if (ok) {
          ambientAudio.playDiscovery();
          setHovered(false);
          worldState.cardHovered = false;
        }
      }}
    >
      <mesh geometry={geos.hitGeo} visible={false}>
        <meshBasicMaterial />
      </mesh>
      <ArtifactMesh id={def.id} found={found} hovered={hovered} tint={tint} geos={geos} />
      <mesh ref={haloRef} geometry={geos.haloGeo}>
        <meshStandardMaterial
          color={found ? '#40383a' : tint}
          metalness={0.94}
          roughness={0.22}
          emissive={found ? '#000000' : tint}
          emissiveIntensity={found ? 0 : hovered ? 0.95 : 0.28}
        />
      </mesh>
      {hovered && !found && (
        <Html center distanceFactor={15} style={{ pointerEvents: 'none' }}>
          <div className="ace-relic-tip">{def.label}</div>
        </Html>
      )}
    </group>
  );
}

export function HiddenRelics() {
  const { save } = useGameState();
  const geos = useMemo(() => getRelicGeos(), []);

  return (
    <group>
      {HIDDEN_OBJECTS.map((def) => (
        <RelicBeacon
          key={def.id}
          def={def}
          found={save.discoveredObjects.includes(def.id)}
          unlocked={isRealmUnlocked(def.realm, save)}
          geos={geos}
        />
      ))}
    </group>
  );
}
