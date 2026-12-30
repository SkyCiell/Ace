import { useSyncExternalStore } from 'react';

export type ViewportClass = 'small-mobile' | 'mobile' | 'tablet' | 'laptop' | 'desktop';
export type QualityTier = 'low' | 'medium' | 'high';
export type Orientation = 'portrait' | 'landscape';

export interface QualityPreset {
  tier: QualityTier;
  dprCap: number;
  antialias: boolean;
  bloomEnabled: boolean;
  bloomLevels: number;
  envResolution: number;
  maxAnisotropy: number;
  dustCount: number;
  openingPetalCount: number;
  heartsPetalCount: number;
  spadesShardCount: number;
}

export interface DeviceProfile {
  width: number;
  height: number;
  aspect: number;
  orientation: Orientation;
  viewportClass: ViewportClass;
  hasTouch: boolean;
  hasFinePointer: boolean;
  canHover: boolean;
  reducedMotion: boolean;
  isCompactNav: boolean;
  isMobileLayout: boolean;
  isTabletPortrait: boolean;
  isTabletLandscape: boolean;
  quality: QualityPreset;
  webglMaxTextureSize: number;
  hardwareScore: number;
}

const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  low: {
    tier: 'low',
    dprCap: 1.25,
    antialias: false,
    bloomEnabled: false,
    bloomLevels: 0,
    envResolution: 128,
    maxAnisotropy: 2,
    dustCount: 420,
    openingPetalCount: 24,
    heartsPetalCount: 76,
    spadesShardCount: 48,
  },
  medium: {
    tier: 'medium',
    dprCap: 1.5,
    antialias: true,
    bloomEnabled: true,
    bloomLevels: 4,
    envResolution: 192,
    maxAnisotropy: 4,
    dustCount: 680,
    openingPetalCount: 34,
    heartsPetalCount: 112,
    spadesShardCount: 72,
  },
  high: {
    tier: 'high',
    dprCap: 1.75,
    antialias: true,
    bloomEnabled: true,
    bloomLevels: 5,
    envResolution: 256,
    maxAnisotropy: 8,
    dustCount: 960,
    openingPetalCount: 46,
    heartsPetalCount: 150,
    spadesShardCount: 95,
  },
};

function classifyViewport(width: number): ViewportClass {
  if (width < 480) return 'small-mobile';
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  if (width < 1440) return 'laptop';
  return 'desktop';
}

interface ProbeState {
  maxTextureSize: number;
  softwareRenderer: boolean;
  lowEndGpu: boolean;
  probed: boolean;
}

const gpuProbe: ProbeState = {
  maxTextureSize: 4096,
  softwareRenderer: false,
  lowEndGpu: false,
  probed: false,
};

function computeHardwareScore(): number {
  if (typeof navigator === 'undefined') return 4;
  let score = 0;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

  if (cores >= 8) score += 3;
  else if (cores >= 4) score += 2;
  else score += 0;

  if (typeof mem === 'number') {
    if (mem >= 8) score += 3;
    else if (mem >= 4) score += 2;
    else score += 0;
  } else {
    // Browsers without deviceMemory (Safari/iOS) use GPU and core cues instead.
    score += cores >= 6 ? 2 : 1;
  }

  if (gpuProbe.probed) {
    if (gpuProbe.maxTextureSize >= 8192) score += 2;
    else if (gpuProbe.maxTextureSize >= 4096) score += 1;
    if (gpuProbe.softwareRenderer) score -= 3;
    if (gpuProbe.lowEndGpu) score -= 2;
  } else {
    score += 1;
  }

  return score;
}

function scoreToTier(score: number): QualityTier {
  if (score >= 6) return 'high';
  if (score >= 3) return 'medium';
  return 'low';
}

function buildProfile(): DeviceProfile {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      aspect: 16 / 9,
      orientation: 'landscape',
      viewportClass: 'laptop',
      hasTouch: false,
      hasFinePointer: true,
      canHover: true,
      reducedMotion: false,
      isCompactNav: false,
      isMobileLayout: false,
      isTabletPortrait: false,
      isTabletLandscape: false,
      quality: QUALITY_PRESETS.medium,
      webglMaxTextureSize: 4096,
      hardwareScore: 5,
    };
  }

  const width = Math.max(240, window.innerWidth);
  const vvHeight = window.visualViewport?.height;
  const height = Math.max(240, Math.round(vvHeight && vvHeight > 200 ? vvHeight : window.innerHeight));
  const aspect = width / height;
  const orientation: Orientation = height > width ? 'portrait' : 'landscape';
  const viewportClass = classifyViewport(width);

  const coarseMq = window.matchMedia('(pointer: coarse)').matches;
  const anyCoarseMq = window.matchMedia('(any-pointer: coarse)').matches;
  const anyFineMq = window.matchMedia('(any-pointer: fine)').matches;
  const hoverMq = window.matchMedia('(hover: hover)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasTouch = coarseMq || anyCoarseMq || navigator.maxTouchPoints > 0;
  const hasFinePointer = anyFineMq || !coarseMq;

  const hardwareScore = computeHardwareScore();
  const baseTier = scoreToTier(hardwareScore);
  const preset = QUALITY_PRESETS[baseTier];

  const isCompactNav = width < 920;
  const isMobileLayout = width < 768;
  const isTabletPortrait = width >= 768 && width < 1024 && orientation === 'portrait';
  const isTabletLandscape = width >= 920 && width < 1200 && orientation === 'landscape';

  return {
    width,
    height,
    aspect,
    orientation,
    viewportClass,
    hasTouch,
    hasFinePointer,
    canHover: hoverMq,
    reducedMotion,
    isCompactNav,
    isMobileLayout,
    isTabletPortrait,
    isTabletLandscape,
    quality: { ...preset },
    webglMaxTextureSize: gpuProbe.maxTextureSize,
    hardwareScore,
  };
}

let cachedProfile: DeviceProfile = buildProfile();
const SERVER_PROFILE: DeviceProfile = {
  width: 1280,
  height: 720,
  aspect: 16 / 9,
  orientation: 'landscape',
  viewportClass: 'laptop',
  hasTouch: false,
  hasFinePointer: true,
  canHover: true,
  reducedMotion: false,
  isCompactNav: false,
  isMobileLayout: false,
  isTabletPortrait: false,
  isTabletLandscape: false,
  quality: QUALITY_PRESETS.medium,
  webglMaxTextureSize: 4096,
  hardwareScore: 5,
};

const listeners = new Set<() => void>();
let bound = false;

function syncDocumentAttributes(profile: DeviceProfile): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.viewport = profile.viewportClass;
  root.dataset.orientation = profile.orientation;
  root.dataset.touch = profile.hasTouch ? 'true' : 'false';
  root.dataset.quality = profile.quality.tier;
  root.style.setProperty('--ace-vh', `${profile.height}px`);
}

function refreshProfile(): void {
  const next = buildProfile();
  const prev = cachedProfile;
  const changed =
    prev.width !== next.width ||
    prev.height !== next.height ||
    prev.orientation !== next.orientation ||
    prev.hasTouch !== next.hasTouch ||
    prev.hasFinePointer !== next.hasFinePointer ||
    prev.canHover !== next.canHover ||
    prev.reducedMotion !== next.reducedMotion ||
    prev.quality.tier !== next.quality.tier;

  if (!changed) return;
  cachedProfile = next;
  syncDocumentAttributes(next);
  for (const fn of listeners) fn();
}

function ensureListeners(): void {
  if (bound || typeof window === 'undefined') return;
  bound = true;
  syncDocumentAttributes(cachedProfile);

  let raf = 0;
  const syncVhImmediate = () => {
    const vvH = window.visualViewport?.height;
    const h = Math.max(240, Math.round(vvH && vvH > 200 ? vvH : window.innerHeight));
    document.documentElement.style.setProperty('--ace-vh', `${h}px`);
  };
  const schedule = () => {
    syncVhImmediate();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(refreshProfile);
  };

  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('orientationchange', schedule, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });

  const mediaQueries = [
    window.matchMedia('(prefers-reduced-motion: reduce)'),
    window.matchMedia('(pointer: coarse)'),
    window.matchMedia('(hover: hover)'),
  ];
  mediaQueries.forEach((mq) => mq.addEventListener('change', schedule));
}

export function probeWebGLCapabilities(gl: WebGLRenderingContext | WebGL2RenderingContext): void {
  if (gpuProbe.probed) return;
  gpuProbe.probed = true;
  try {
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (typeof maxTex === 'number' && maxTex > 0) {
      gpuProbe.maxTextureSize = maxTex;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
      gpuProbe.softwareRenderer = /swiftshader|llvmpipe|software|mesa offscreen/.test(renderer);
      gpuProbe.lowEndGpu = /adreno\s*(3|4|50[0-9])|mali-(4|t6|t7|t8|g31|g51)|intel.*(hd\s*[2-5]|uhd\s*600)|powervr/.test(
        renderer,
      );
    }
  } catch {
    // Keep neutral fallback capabilities when extensions are restricted.
  }
  refreshProfile();
}

export function getDeviceProfile(): DeviceProfile {
  ensureListeners();
  return cachedProfile;
}

export function subscribeDeviceProfile(listener: () => void): () => void {
  ensureListeners();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDeviceProfile(): DeviceProfile {
  return useSyncExternalStore(subscribeDeviceProfile, getDeviceProfile, () => SERVER_PROFILE);
}
