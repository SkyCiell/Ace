import { useState, useEffect, useRef } from 'react';
import { CARD_CATALOG, CARD_BY_ID } from '../data/cards';
import { HIDDEN_OBJECTS, ENDINGS } from '../data/story';
import {
  useGameState,
  revealCardReverse,
  resetAllProgress,
  openModal,
} from '../state/gameStore';
import { useDeviceProfile } from '../state/deviceProfile';
import { CardInspector3D } from '../three/CardInspector3D';
import { ambientAudio } from '../audio/ambientAudio';
import { worldState } from '../state/experienceStore';

export function DeckModal({
  initialTab = 'cards',
  initialCardId,
  onClose,
  onJumpToEnding,
}: {
  initialTab?: 'cards' | 'clues' | 'endings';
  initialCardId?: string;
  onClose: () => void;
  onJumpToEnding: () => void;
}) {
  const { save } = useGameState();
  const profile = useDeviceProfile();
  const [tab, setTab] = useState<'cards' | 'clues' | 'endings'>(initialTab);
  const [selectedId, setSelectedId] = useState<string>(initialCardId ?? 'ace-spades');
  const [flipped, setFlipped] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fanBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const didMountRef = useRef(false);

  const selectedCard = CARD_BY_ID[selectedId] ?? CARD_CATALOG[0];
  const collectedEntry = save.collectedCards[selectedCard.id];

  useEffect(() => {
    setFlipped(false);
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    fanBtnRefs.current[selectedId]?.scrollIntoView({
      behavior: profile.reducedMotion ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [selectedId, profile.reducedMotion]);

  useEffect(() => {
    if (tab !== 'cards') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      const idx = CARD_CATALOG.findIndex((c) => c.id === selectedId);
      if (idx < 0) return;
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      const next = CARD_CATALOG[(idx + delta + CARD_CATALOG.length) % CARD_CATALOG.length];
      setSelectedId(next.id);
      ambientAudio.playParchmentCue(0.35);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, selectedId]);

  const handleFlip = () => {
    if (!collectedEntry) return;
    const next = !flipped;
    setFlipped(next);
    ambientAudio.playParchmentCue(0.7);
    if (next) {
      revealCardReverse(selectedCard.id);
    }
  };

  const discoveredClues = HIDDEN_OBJECTS.filter((o) => save.discoveredClues.includes(o.clueId));

  return (
    <div className="ace-deck-shell">
      <div className="ace-puzzle-header">
        <h2 className="ace-puzzle-title">The Deck</h2>
        <div className="ace-deck-tabs" role="tablist" aria-label="Deck archive views">
          {(['cards', 'clues', 'endings'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`ace-tab-btn ${tab === t ? 'is-active' : ''}`}
              onClick={() => {
                setTab(t);
                ambientAudio.playPuzzleClick(1.0);
              }}
            >
              {t === 'cards' ? 'Cards' : t === 'clues' ? 'Clues' : 'Endings'}
            </button>
          ))}
        </div>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      {tab === 'cards' && (
        <div className="ace-deck-body">
          <div className="ace-inspector-stage">
            {collectedEntry ? (
              <CardInspector3D
                card={selectedCard}
                flipped={flipped}
                onToggleFlip={handleFlip}
                dprCap={profile.quality.dprCap}
                antialias={profile.quality.antialias}
              />
            ) : (
              <div className="ace-locked-card-frame">
                <p className="ace-locked-rank">{selectedCard.rank}</p>
                <p className="ace-locked-label">Undiscovered</p>
                <p className="ace-locked-hint">{selectedCard.unlockHint}</p>
              </div>
            )}

            <div className="ace-inspector-meta">
              <h3 className="ace-inspector-title">{collectedEntry ? selectedCard.title : 'Sealed card'}</h3>
              <p className="ace-inspector-lore">
                {collectedEntry ? selectedCard.frontLore : selectedCard.unlockHint}
              </p>

              {collectedEntry && (
                <>
                  <div className="ace-inspector-reverse">
                    <p className="ace-reverse-text">
                      {collectedEntry.reverseRevealed || flipped
                        ? selectedCard.reverseInscription
                        : 'Flip to reveal the engraved reverse.'}
                    </p>
                  </div>
                  <button type="button" className="ace-primary-btn" onClick={handleFlip}>
                    {flipped ? 'Show front' : 'Flip card'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Physical curved hand fan instead of a generic card grid */}
          <div className="ace-hand-fan" role="listbox" aria-label="Collected deck fan">
            {CARD_CATALOG.map((card, i) => {
              const owned = Boolean(save.collectedCards[card.id]);
              const isSelected = card.id === selectedId;
              const u = i - (CARD_CATALOG.length - 1) / 2;
              const angle = u * 3.1;
              const lift = Math.abs(u) * 3.2;
              return (
                <button
                  key={card.id}
                  ref={(el) => {
                    fanBtnRefs.current[card.id] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`ace-fan-card ${owned ? 'is-owned' : 'is-locked'} ${isSelected ? 'is-selected' : ''}`}
                  style={
                    profile.isMobileLayout
                      ? { zIndex: isSelected ? 20 : i + 1 }
                      : {
                          transform: `translateY(${isSelected ? -18 : lift}px) rotate(${isSelected ? 0 : angle}deg)`,
                          zIndex: isSelected ? 20 : i + 1,
                        }
                  }
                  onClick={() => {
                    setSelectedId(card.id);
                    ambientAudio.playParchmentCue(0.45);
                  }}
                >
                  <span className="ace-fan-rank">{card.rank}</span>
                  <span className="ace-fan-name">{owned ? card.title : 'Sealed'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'clues' && (
        <div className="ace-clues-archive">
          {discoveredClues.length === 0 ? (
            <p className="ace-clue-line ace-clue-muted">
              No inscriptions recorded yet. Inspect the glowing relics inside the chambers to uncover clues.
            </p>
          ) : (
            <div className="ace-clues-list">
              {discoveredClues.map((obj) => (
                <article key={obj.clueId} className="ace-clue-record">
                  <h3 className="ace-clue-record-title">{obj.clueTitle}</h3>
                  <p className="ace-clue-record-body">{obj.clueText}</p>
                </article>
              ))}
            </div>
          )}
          <p className="ace-clue-line ace-clue-muted" style={{ marginTop: '1.5rem' }}>
            {HIDDEN_OBJECTS.length - discoveredClues.length} inscriptions remain hidden across the four realms.
          </p>
        </div>
      )}

      {tab === 'endings' && (
        <div className="ace-endings-archive">
          <div className="ace-endings-list">
            {(['reunion', 'severance', 'vault'] as const).map((id) => {
              const e = ENDINGS[id];
              const unlocked = save.endingsUnlocked.includes(id);
              return (
                <article key={id} className={`ace-ending-card ${unlocked ? 'is-unlocked' : ''}`}>
                  <h3 className="ace-ending-card-title">{unlocked ? e.title : 'Sealed ending'}</h3>
                  <p className="ace-ending-card-body">
                    {unlocked ? e.subtitle : 'Reach The Final Hand and turn the covenant to uncover this outcome.'}
                  </p>
                  {unlocked && (
                    <button
                      type="button"
                      className="ace-quiet-btn"
                      onClick={() => {
                        worldState.activeEnding = id;
                        onJumpToEnding();
                        openModal({ type: 'ending', endingId: id });
                      }}
                    >
                      Witness ending
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          <div className="ace-reset-block">
            {!confirmReset ? (
              <button type="button" className="ace-reset-btn" onClick={() => setConfirmReset(true)}>
                Reset saved progress
              </button>
            ) : (
              <div className="ace-reset-confirm">
                <span>Clear all collected cards, solved puzzles, and endings?</span>
                <button
                  type="button"
                  className="ace-primary-btn"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                >
                  Confirm reset
                </button>
                <button type="button" className="ace-quiet-btn" onClick={() => setConfirmReset(false)}>
                  Keep progress
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
