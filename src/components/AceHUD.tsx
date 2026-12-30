import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { REALMS, SUIT_NAV_REALMS, type RealmId } from '../data/realms';
import { CROWN_CARD_IDS, CARD_BY_ID } from '../data/cards';
import { ENDINGS } from '../data/story';
import { worldState, subscribeUI, requestCardFlip, resetCardInspection } from '../state/experienceStore';
import {
  useGameState,
  openModal,
  isRealmUnlocked,
  isFinalHandUnlocked,
  revealCardReverse,
  setAudioVolume,
} from '../state/gameStore';
import { ambientAudio } from '../audio/ambientAudio';

interface AceHUDProps {
  showSkip: boolean;
  onSkipIntro: () => void;
  reducedMotion: boolean;
}

const ROOM_ANCHORS: Record<RealmId | 'altar', number> = {
  ace: 0.0,
  hearts: 0.23,
  spades: 0.455,
  diamonds: 0.68,
  clubs: 0.87,
  altar: 1.0,
};

function SoundGlyph({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 6.2H5.2L8.6 3.4V12.6L5.2 9.8H2.5V6.2Z" stroke="currentColor" strokeWidth="1.2" />
      {active ? (
        <>
          <path d="M11 5.3C11.9 6.2 11.9 9.8 11 10.7" stroke="currentColor" strokeWidth="1.2" />
          <path d="M13 3.6C14.7 5.3 14.7 10.7 13 12.4" stroke="currentColor" strokeWidth="1.2" />
        </>
      ) : (
        <path d="M11 6L14.2 10M14.2 6L11 10" stroke="currentColor" strokeWidth="1.2" />
      )}
    </svg>
  );
}

function LockGlyph() {
  return (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ marginLeft: '0.32rem', opacity: 0.78 }}>
      <rect x="3.5" y="7" width="9" height="6.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.5 7V5C5.5 3.6 6.6 2.5 8 2.5C9.4 2.5 10.5 3.6 10.5 5V7" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function ChevronGlyph({ dir }: { dir: 'up' | 'down' | 'left' | 'right' }) {
  const rot = dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ transform: `rotate(${rot}deg)` }}
    >
      <path d="M3.5 10.2L8 5.6L12.5 10.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
    </svg>
  );
}

export function AceHUD({ showSkip, onSkipIntro, reducedMotion }: AceHUDProps) {
  const { save, modal } = useGameState();
  const [activeRealm, setActiveRealm] = useState<RealmId>(worldState.activeRealm);
  const [hoverPrompt, setHoverPrompt] = useState<string | null>(worldState.hoverPrompt);
  const [atOpening, setAtOpening] = useState(true);
  const [nearAltar, setNearAltar] = useState(false);
  const [heldCrown, setHeldCrown] = useState<string | null>(worldState.selectedCrownId);
  const [soundOn, setSoundOn] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const railFillRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const finalUnlocked = isFinalHandUnlocked(save);
  const heldCrowns = CROWN_CARD_IDS.filter((id) => Boolean(save.collectedCards[id]));

  useEffect(() => {
    ambientAudio.setVolume(save.audioVolume);
  }, [save.audioVolume]);

  useEffect(() => {
    return subscribeUI(() => {
      setActiveRealm(worldState.activeRealm);
      setHoverPrompt(worldState.hoverPrompt);
      setHeldCrown(worldState.selectedCrownId);
    });
  }, []);

  const openingRef = useRef(true);
  const altarRef = useRef(false);
  const lastRailRef = useRef(-1);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const isOpening = worldState.pz > 3.5;
      if (isOpening !== openingRef.current) {
        openingRef.current = isOpening;
        setAtOpening(isOpening);
      }
      const isAltar = worldState.pz < -181.5;
      if (isAltar !== altarRef.current) {
        altarRef.current = isAltar;
        setNearAltar(isAltar);
      }
      const rounded = Math.round(worldState.progress * 1000) / 1000;
      if (railFillRef.current && rounded !== lastRailRef.current) {
        lastRailRef.current = rounded;
        railFillRef.current.style.transform = `scaleY(${rounded})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    worldState.setScrollLocked?.(true);
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      worldState.setScrollLocked?.(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (audioOpen) setAudioOpen(false);
        else if (worldState.targetAceFlipped > 0.5) resetCardInspection();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audioOpen]);

  const handleToggleAudio = async () => {
    const next = await ambientAudio.toggle();
    setSoundOn(next);
  };

  const enterRoom = (room: RealmId | 'altar') => {
    setDrawerOpen(false);
    if (room === 'altar' && !finalUnlocked) {
      ambientAudio.playErrorThud();
      openModal({ type: 'locked', target: 'altar' });
      return;
    }
    if (room !== 'altar' && room !== 'ace' && !isRealmUnlocked(room, save)) {
      ambientAudio.playErrorThud();
      openModal({ type: 'locked', target: room as 'spades' | 'diamonds' | 'clubs' });
      return;
    }
    ambientAudio.playParchmentCue(0.45);
    worldState.scrollOffsetX = 0;
    worldState.scrollOffsetZ = 0;
    worldState.scrollToProgress?.(ROOM_ANCHORS[room], reducedMotion);
  };

  const pickCrown = (id: string) => {
    const next = worldState.selectedCrownId === id ? null : id;
    worldState.selectedCrownId = next;
    setHeldCrown(next);
    ambientAudio.playParchmentCue(0.4);
  };

  return (
    <>
      <header className="ace-nav" aria-label="Primary navigation">
        <button type="button" className="ace-wordmark" onClick={() => enterRoom('ace')}>
          ACE
        </button>

        <nav className="ace-nav-links" aria-label="Chambers">
          {SUIT_NAV_REALMS.map((realm) => {
            const unlocked = isRealmUnlocked(realm.id, save);
            return (
              <button
                key={realm.id}
                type="button"
                className="ace-nav-item"
                aria-current={activeRealm === realm.id ? 'true' : undefined}
                onClick={() => enterRoom(realm.id)}
              >
                {realm.name}
                {!unlocked && <LockGlyph />}
              </button>
            );
          })}

          <button type="button" className="ace-nav-item" onClick={() => enterRoom('altar')}>
            Altar
            {!finalUnlocked && <LockGlyph />}
          </button>

          <button type="button" className="ace-nav-item" onClick={() => openModal({ type: 'deck', tab: 'cards' })}>
            Deck
          </button>

          <div className="ace-audio-wrap">
            <button
              type="button"
              className="ace-audio-btn"
              onClick={handleToggleAudio}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
            >
              <SoundGlyph active={soundOn} />
              <span>{soundOn ? 'Sound' : 'Muted'}</span>
            </button>
            {soundOn && (
              <button
                type="button"
                className="ace-vol-toggle"
                aria-expanded={audioOpen}
                onClick={() => setAudioOpen((v) => !v)}
              >
                Volume
              </button>
            )}
            {soundOn && audioOpen && (
              <div className="ace-audio-popover" role="group" aria-label="Ambient volume">
                <input
                  id="ace-vol-slider"
                  type="range"
                  aria-label="Ambient volume"
                  min={0}
                  max={1}
                  step={0.05}
                  value={save.audioVolume}
                  onChange={(e) => setAudioVolume(Number(e.target.value))}
                  className="ace-vol-slider"
                />
              </div>
            )}
          </div>
        </nav>

        <div className="ace-mobile-controls">
          <button type="button" className="ace-mobile-trigger" onClick={() => openModal({ type: 'deck', tab: 'cards' })}>
            Deck
          </button>
          <button
            type="button"
            className="ace-mobile-trigger"
            onClick={handleToggleAudio}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
          >
            <SoundGlyph active={soundOn} />
          </button>
          <button
            type="button"
            className="ace-mobile-trigger"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="ace-mobile-drawer"
          >
            Index
          </button>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="ace-mobile-drawer"
            className="ace-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Realm index"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.22 }}
          >
            <div className="ace-drawer-top">
              <span className="ace-wordmark">ACE</span>
              <button ref={closeBtnRef} type="button" className="ace-mobile-trigger" onClick={() => setDrawerOpen(false)}>
                Close
              </button>
            </div>
            <div className="ace-drawer-list">
              {REALMS.map((realm) => {
                const unlocked = isRealmUnlocked(realm.id, save);
                return (
                  <button key={realm.id} type="button" className="ace-drawer-item" onClick={() => enterRoom(realm.id)}>
                    <span className="ace-drawer-item-title">{realm.id === 'ace' ? 'The Ace' : realm.name}</span>
                    <span className="ace-drawer-item-sub">
                      {realm.id === 'ace' ? 'Opening' : unlocked ? realm.place : 'Sealed'}
                    </span>
                  </button>
                );
              })}
              <button type="button" className="ace-drawer-item" onClick={() => enterRoom('altar')}>
                <span className="ace-drawer-item-title">Final Altar</span>
                <span className="ace-drawer-item-sub">{finalUnlocked ? 'Open' : 'Sealed'}</span>
              </button>
              <button
                type="button"
                className="ace-drawer-item"
                onClick={() => {
                  setDrawerOpen(false);
                  openModal({ type: 'deck', tab: 'cards' });
                }}
              >
                <span className="ace-drawer-item-title">The Deck</span>
              </button>
            </div>
            <div className="ace-drawer-footer">
              <button
                type="button"
                className="ace-quiet-btn"
                onClick={handleToggleAudio}
                aria-pressed={soundOn}
              >
                {soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
              </button>
              {soundOn && (
                <label className="ace-drawer-vol">
                  <span>Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.audioVolume}
                    onChange={(e) => setAudioVolume(Number(e.target.value))}
                    className="ace-vol-slider"
                  />
                </label>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quiet opening typography resting beneath the floating 3D Ace */}
      {!modal && atOpening && (
        <section className="ace-editorial-opening" aria-label="Ace opening">
          <h1 className="ace-hero-title">ACE</h1>
          <div className="ace-hero-side">
            <p className="ace-hero-tagline">BEYOND THE DECK.</p>
            <p className="ace-hero-sub">A DIGITAL EXPERIENCE IN FOUR DIMENSIONS.</p>
            <div className="ace-hero-btn-row">
              <button
                type="button"
                className="ace-hero-action"
                onClick={() => {
                  const toBack = worldState.targetAceFlipped < 0.5;
                  requestCardFlip();
                  if (toBack) revealCardReverse('ace-spades');
                  ambientAudio.playParchmentCue(0.75);
                }}
              >
                Turn card over
              </button>
              <button
                type="button"
                className="ace-hero-action"
                onClick={() => {
                  worldState.heartsGateOpen = true;
                  ambientAudio.playUnlockSwell();
                  worldState.scrollToProgress?.(ROOM_ANCHORS.hearts, reducedMotion);
                }}
              >
                Enter Hearts
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Subtle floating ending title when standing before the altered Final Altar */}
      {!modal && nearAltar && save.activeEnding && (
        <div className="ace-ending-banner">
          <p className="ace-ending-banner-title">{ENDINGS[save.activeEnding].title}</p>
          <button
            type="button"
            className="ace-hero-action"
            onClick={() => openModal({ type: 'puzzle', realm: 'final' })}
          >
            Change covenant
          </button>
        </div>
      )}

      {/* Diegetic Crown Hand Strip appears when standing at the Final Altar */}
      {!modal && nearAltar && heldCrowns.length > 0 && (
        <div className="ace-hand-strip" role="group" aria-label="Crown cards to place on altar">
          {heldCrowns.map((id) => (
            <button
              key={id}
              type="button"
              className={`ace-tray-card ${heldCrown === id ? 'is-selected' : ''}`}
              onClick={() => pickCrown(id)}
            >
              {CARD_BY_ID[id].title}
            </button>
          ))}
        </div>
      )}

      {/* Live raycast hover prompt */}
      {hoverPrompt && !modal && (
        <div className="ace-hover-prompt" role="status" aria-live="polite">
          {hoverPrompt}
        </div>
      )}

      {/* Compact directional pad shown only on touch devices when unobstructed */}
      {!modal && !drawerOpen && (
        <div className="ace-touch-pad" aria-label="Movement controls">
          <button
            type="button"
            className="ace-pad-btn ace-pad-up"
            aria-label="Move forward"
            onPointerDown={() => (worldState.touchForward = true)}
            onPointerUp={() => (worldState.touchForward = false)}
            onPointerCancel={() => (worldState.touchForward = false)}
            onPointerLeave={() => (worldState.touchForward = false)}
          >
            <ChevronGlyph dir="up" />
          </button>
          <button
            type="button"
            className="ace-pad-btn ace-pad-left"
            aria-label="Move left"
            onPointerDown={() => (worldState.touchLeft = true)}
            onPointerUp={() => (worldState.touchLeft = false)}
            onPointerCancel={() => (worldState.touchLeft = false)}
            onPointerLeave={() => (worldState.touchLeft = false)}
          >
            <ChevronGlyph dir="left" />
          </button>
          <button
            type="button"
            className="ace-pad-btn ace-pad-down"
            aria-label="Move backward"
            onPointerDown={() => (worldState.touchBack = true)}
            onPointerUp={() => (worldState.touchBack = false)}
            onPointerCancel={() => (worldState.touchBack = false)}
            onPointerLeave={() => (worldState.touchBack = false)}
          >
            <ChevronGlyph dir="down" />
          </button>
          <button
            type="button"
            className="ace-pad-btn ace-pad-right"
            aria-label="Move right"
            onPointerDown={() => (worldState.touchRight = true)}
            onPointerUp={() => (worldState.touchRight = false)}
            onPointerCancel={() => (worldState.touchRight = false)}
            onPointerLeave={() => (worldState.touchRight = false)}
          >
            <ChevronGlyph dir="right" />
          </button>
        </div>
      )}

      {!modal && (
        <div className="ace-rail" aria-hidden="true">
          <div ref={railFillRef} className="ace-rail-fill" />
        </div>
      )}

      {showSkip && (
        <button type="button" className="ace-skip-intro" onClick={onSkipIntro}>
          Skip intro
        </button>
      )}
    </>
  );
}
