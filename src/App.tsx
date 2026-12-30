import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import { AceCanvas } from './scenes/AceCanvas';
import { AceHUD } from './components/AceHUD';
import { ModalHost } from './components/ModalHost';
import { CustomCursor } from './components/CustomCursor';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { WebGLFallback } from './components/WebGLFallback';
import { worldState } from './state/experienceStore';
import { useDeviceProfile } from './state/deviceProfile';
import { ambientAudio } from './audio/ambientAudio';

gsap.registerPlugin(ScrollTrigger);

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function App() {
  const profile = useDeviceProfile();
  const [webglOk, setWebglOk] = useState(() => detectWebGL());
  const [, setStageStatus] = useState('');
  const [sceneReady, setSceneReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const introTweenRef = useRef<gsap.core.Tween | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const initialFovRef = useRef<number>(profile.aspect < 0.62 ? 62 : profile.aspect < 0.85 ? 56 : profile.aspect < 1.15 ? 52 : 48);

  const reducedMotion = profile.reducedMotion;

  useEffect(() => {
    worldState.isMobile = profile.isMobileLayout;
    worldState.isPortrait = profile.orientation === 'portrait';
    worldState.hasTouch = profile.hasTouch;
    worldState.aspect = profile.aspect;
    worldState.viewportClass = profile.viewportClass;
    worldState.reducedMotion = profile.reducedMotion;
    lenisRef.current?.resize();
    ScrollTrigger.refresh();
  }, [profile]);

  // Single authoritative Lenis instance synchronized with GSAP ScrollTrigger and R3F worldState
  useEffect(() => {
    if (!webglOk) return;

    const lenis = new Lenis({
      duration: reducedMotion ? 0 : 0.92,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: !reducedMotion,
      syncTouch: false,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.0,
      autoResize: true,
    });
    lenisRef.current = lenis;

    // Cache maxScroll on resize/orientation/visualViewport changes to avoid forced layout reads on scroll frames.
    const viewportHeight = () => {
      const vv = window.visualViewport?.height;
      return vv && vv > 200 ? vv : window.innerHeight;
    };
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportHeight());
    const updateMaxScroll = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportHeight());
    };

    const readProgress = () => {
      worldState.rawProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };

    const onLenisScroll = () => {
      readProgress();
      ScrollTrigger.update();
    };

    const onNativeScroll = () => {
      readProgress();
    };

    const onViewportChange = () => {
      updateMaxScroll();
      lenis.resize();
      ScrollTrigger.refresh();
      readProgress();
    };

    const ro = new ResizeObserver(onViewportChange);
    ro.observe(document.body);
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('orientationchange', onViewportChange, { passive: true });
    window.visualViewport?.addEventListener('resize', onViewportChange, { passive: true });
    lenis.on('scroll', onLenisScroll);
    window.addEventListener('scroll', onNativeScroll, { passive: true });

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    // Expose safe programmatic navigation and modal scroll pause/resume
    worldState.scrollToProgress = (targetP: number, immediate = false) => {
      const clamped = Math.max(0, Math.min(1, targetP));
      updateMaxScroll();
      const y = clamped * maxScroll;
      if (immediate || reducedMotion) {
        lenis.scrollTo(y, { immediate: true });
        worldState.rawProgress = clamped;
        worldState.progress = clamped;
      } else {
        lenis.scrollTo(y, {
          duration: 1.15,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          lock: false,
        });
      }
    };

    worldState.setScrollLocked = (locked: boolean) => {
      if (locked) lenis.stop();
      else lenis.start();
    };

    readProgress();
    ScrollTrigger.refresh();

    return () => {
      worldState.scrollToProgress = null;
      worldState.setScrollLocked = null;
      ro.disconnect();
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('orientationchange', onViewportChange);
      window.visualViewport?.removeEventListener('resize', onViewportChange);
      gsap.ticker.remove(ticker);
      window.removeEventListener('scroll', onNativeScroll);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((st) => st.kill());
      introTweenRef.current?.kill();
      ambientAudio.dispose();
    };
  }, [webglOk, reducedMotion]);

  const handleReady = useCallback(() => {
    setSceneReady(true);
    if (reducedMotion || worldState.introSkipped) {
      worldState.introProgress = 1;
      setIntroDone(true);
      return;
    }
    introTweenRef.current?.kill();
    introTweenRef.current = gsap.to(worldState, {
      introProgress: 1,
      duration: 2.0,
      ease: 'power3.out',
      onComplete: () => setIntroDone(true),
    });
  }, [reducedMotion]);

  const handleSkipIntro = useCallback(() => {
    worldState.introSkipped = true;
    introTweenRef.current?.kill();
    worldState.introProgress = 1;
    setIntroDone(true);
  }, []);

  if (!webglOk) {
    return (
      <WebGLFallback reason="Your browser reported no WebGL support. The four chambers are presented below in editorial gallery form." />
    );
  }

  return (
    <SceneErrorBoundary>
      <CustomCursor disabled={reducedMotion || !profile.hasFinePointer} />

      <AceCanvas
        quality={profile.quality}
        reducedMotion={reducedMotion}
        initialFov={initialFovRef.current}
        onReady={handleReady}
        onStageStatus={setStageStatus}
        onContextLost={() => setWebglOk(false)}
      />

      <div className="ace-scrim" aria-hidden="true" />

      {/* Natural vertical scroll track synchronized with the 3D camera; pointer-events stay none for raycasting */}
      <main className="ace-scroll-track" aria-label="ACE vertical journey">
        <span className="ace-anchor" id="ace" style={{ top: '0%' }} />
        <span className="ace-anchor" id="hearts" style={{ top: '23%' }} />
        <span className="ace-anchor" id="spades" style={{ top: '45.5%' }} />
        <span className="ace-anchor" id="diamonds" style={{ top: '68%' }} />
        <span className="ace-anchor" id="clubs" style={{ top: '87%' }} />
        <span className="ace-anchor" id="altar" style={{ top: '100%' }} />
      </main>

      <AceHUD
        showSkip={!introDone && !reducedMotion}
        onSkipIntro={handleSkipIntro}
        reducedMotion={reducedMotion}
      />

      <ModalHost
        reducedMotion={reducedMotion}
        onJumpToAltar={() => worldState.scrollToProgress?.(1, reducedMotion)}
      />

      <AnimatePresence>
        {!sceneReady && (
          <motion.div
            className="ace-curtain"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.75, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
          >
            <p className="ace-curtain-mark">ACE</p>
            <div className="ace-curtain-line">
              <motion.div
                className="ace-curtain-line-bar"
                initial={{ scaleX: 0.12 }}
                animate={{ scaleX: 0.85 }}
                transition={{ duration: 1.4, ease: 'easeInOut' }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SceneErrorBoundary>
  );
}
