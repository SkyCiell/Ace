import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { createCardTextureSet } from '../three/textures';
import { createPlayingCardShared } from '../three/PlayingCard3D';
import { DustParticles } from '../three/DustParticles';
import { ExplorationRig } from '../three/ExplorationRig';
import { OpeningAce } from './OpeningAce';
import { HeartsChamber } from './HeartsChamber';
import { SpadesGarden } from './SpadesGarden';
import { DiamondsArchive } from './DiamondsArchive';
import { ClubsForest } from './ClubsForest';
import { HiddenRelics } from '../three/HiddenRelics';
import { REALMS } from '../data/realms';
import { worldState } from '../state/experienceStore';
import { probeWebGLCapabilities, type QualityPreset } from '../state/deviceProfile';

interface AceCanvasProps {
  quality: QualityPreset;
  reducedMotion: boolean;
  initialFov: number;
  onReady: () => void;
  onStageStatus: (label: string) => void;
  onContextLost: () => void;
}

const KEY_COLORS = REALMS.map((r) => ({
  p: r.scrollAnchor,
  bg: new THREE.Color(r.palette.bg),
  fog: new THREE.Color(r.palette.fog),
  fogDensity: r.palette.fogDensity,
  ambient: new THREE.Color(r.palette.ambient),
  ambientIntensity: r.palette.ambientIntensity,
  key: new THREE.Color(r.palette.key),
  keyIntensity: r.palette.keyIntensity,
  rim: new THREE.Color(r.palette.rim),
  rimIntensity: r.palette.rimIntensity,
}));

const WORK_BG = new THREE.Color();
const WORK_FOG = new THREE.Color();
const WORK_AMB = new THREE.Color();
const WORK_KEY = new THREE.Color();
const WORK_RIM = new THREE.Color();

const END_COLORS = {
  reunion: {
    bg: new THREE.Color('#2a1c12'),
    fog: new THREE.Color('#3d2a18'),
    key: new THREE.Color('#f4e2bc'),
    rim: new THREE.Color('#a88a63'),
  },
  severance: {
    bg: new THREE.Color('#26080f'),
    fog: new THREE.Color('#470f1a'),
    key: new THREE.Color('#e8c9c4'),
    rim: new THREE.Color('#871d27'),
  },
  vault: {
    bg: new THREE.Color('#131114'),
    fog: new THREE.Color('#1e1b20'),
    key: new THREE.Color('#d8d4d4'),
    rim: new THREE.Color('#aaa5a5'),
  },
};

function AtmosphereDirector() {
  const { scene } = useThree();
  const fogRef = useRef<THREE.FogExp2>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  useFrame(() => {
    const p = worldState.progress;
    let lo = KEY_COLORS[0];
    let hi = KEY_COLORS[KEY_COLORS.length - 1];
    for (let i = 0; i < KEY_COLORS.length - 1; i++) {
      if (p >= KEY_COLORS[i].p && p <= KEY_COLORS[i + 1].p) {
        lo = KEY_COLORS[i];
        hi = KEY_COLORS[i + 1];
        break;
      }
    }
    const t = THREE.MathUtils.clamp((p - lo.p) / Math.max(0.0001, hi.p - lo.p), 0, 1);

    WORK_BG.copy(lo.bg).lerp(hi.bg, t);
    WORK_FOG.copy(lo.fog).lerp(hi.fog, t);
    WORK_AMB.copy(lo.ambient).lerp(hi.ambient, t);
    WORK_KEY.copy(lo.key).lerp(hi.key, t);
    WORK_RIM.copy(lo.rim).lerp(hi.rim, t);

    if (p > 0.86 && worldState.activeEnding) {
      const endBlend = Math.min(1, (p - 0.86) / 0.12);
      const ec = END_COLORS[worldState.activeEnding];
      WORK_BG.lerp(ec.bg, endBlend);
      WORK_FOG.lerp(ec.fog, endBlend);
      WORK_KEY.lerp(ec.key, endBlend);
      WORK_RIM.lerp(ec.rim, endBlend);
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(WORK_BG);
    } else {
      scene.background = WORK_BG.clone();
    }
    if (fogRef.current) {
      fogRef.current.color.copy(WORK_FOG);
      fogRef.current.density = THREE.MathUtils.lerp(lo.fogDensity, hi.fogDensity, t);
    }
    if (ambientRef.current) {
      ambientRef.current.color.copy(WORK_AMB);
      ambientRef.current.intensity = THREE.MathUtils.lerp(lo.ambientIntensity, hi.ambientIntensity, t);
    }
    if (keyRef.current) {
      keyRef.current.color.copy(WORK_KEY);
      keyRef.current.intensity = THREE.MathUtils.lerp(lo.keyIntensity, hi.keyIntensity, t);
      keyRef.current.position.set(6, 10, worldState.pz + 14);
    }
    if (rimRef.current) {
      rimRef.current.color.copy(WORK_RIM);
      rimRef.current.intensity = THREE.MathUtils.lerp(lo.rimIntensity, hi.rimIntensity, t);
      rimRef.current.position.set(-7, 2, worldState.pz - 14);
    }
  });

  return (
    <>
      <color attach="background" args={['#171315']} />
      <fogExp2 ref={fogRef} attach="fog" args={['#260b11', 0.022]} />
      <ambientLight ref={ambientRef} color="#3b1018" intensity={0.6} />
      <directionalLight ref={keyRef} color="#e8ddd0" intensity={2.2} position={[6, 10, 18]} />
      <directionalLight ref={rimRef} color="#871d27" intensity={2.8} position={[-7, 2, -10]} />
    </>
  );
}

function SceneWorld({
  quality,
  reducedMotion,
  onReady,
  onStageStatus,
}: {
  quality: QualityPreset;
  reducedMotion: boolean;
  onReady: () => void;
  onStageStatus: (label: string) => void;
}) {
  const { gl, scene, camera } = useThree();
  const textures = useMemo(() => createCardTextureSet(), []);
  const shared = useMemo(() => createPlayingCardShared(textures), [textures]);

  useEffect(() => {
    onStageStatus('');
  }, [onStageStatus]);

  // Apply hardware-appropriate anisotropic filtering to engraved card faces without rebuilding meshes.
  useEffect(() => {
    const cap = Math.min(quality.maxAnisotropy, gl.capabilities.getMaxAnisotropy());
    const maps = [
      textures.frontMap,
      textures.backMap,
      textures.suitMaps.hearts,
      textures.suitMaps.spades,
      textures.suitMaps.diamonds,
      textures.suitMaps.clubs,
    ];
    for (const m of maps) {
      m.anisotropy = cap;
      m.needsUpdate = true;
    }
  }, [gl, textures, quality.maxAnisotropy]);

  // Pre-compile all chamber shaders during the opening curtain to prevent first-visit stutter
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera);
      } catch {
        // Safe fallback if driver defers compilation
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [gl, scene, camera]);

  useEffect(() => {
    return () => {
      shared.dispose();
      textures.dispose();
    };
  }, [shared, textures]);

  return (
    <>
      <ExplorationRig onReady={onReady} />
      <AtmosphereDirector />

      <Environment resolution={quality.envResolution} frames={1} environmentIntensity={0.72}>
        <Lightformer form="rect" intensity={2.4} color="#e8ddd0" position={[8, 7, 8]} scale={[14, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.8} color="#871d27" position={[-9, 1, 2]} scale={[12, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={2.0} color="#a88a63" position={[0, 10, -4]} scale={12} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={1.0} color="#aaa5a5" position={[0, -6, 6]} scale={[18, 6, 1]} target={[0, 0, 0]} />
      </Environment>

      <OpeningAce shared={shared} petalCount={quality.openingPetalCount} />
      <HeartsChamber shared={shared} petalCount={quality.heartsPetalCount} />
      <SpadesGarden shared={shared} shardCount={quality.spadesShardCount} />
      <DiamondsArchive shared={shared} />
      <ClubsForest shared={shared} />
      <HiddenRelics />

      <DustParticles count={quality.dustCount} dprCap={quality.dprCap} />

      {quality.bloomEnabled && !reducedMotion && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur levels={quality.bloomLevels} luminanceThreshold={1.15} intensity={0.18} />
          <Vignette darkness={0.42} offset={0.34} />
        </EffectComposer>
      )}
    </>
  );
}

export function AceCanvas({ quality, reducedMotion, initialFov, onReady, onStageStatus, onContextLost }: AceCanvasProps) {
  return (
    <div className="ace-canvas-stage" aria-label="Interactive 3D playing card world">
      <Canvas
        dpr={[1, quality.dprCap]}
        camera={{ fov: initialFov, near: 0.25, far: 145, position: [0, 0.65, 10.6] }}
        gl={{
          antialias: quality.antialias,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          probeWebGLCapabilities(gl.getContext());
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            onContextLost();
          });
        }}
      >
        <SceneWorld
          quality={quality}
          reducedMotion={reducedMotion}
          onReady={onReady}
          onStageStatus={onStageStatus}
        />
      </Canvas>
    </div>
  );
}
