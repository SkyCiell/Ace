import { useState } from 'react';
import {
  FINAL_SOCKETS,
  checkFinalHand,
  determineEnding,
  type SocketSuit,
} from '../../puzzles/puzzleLogic';
import { CARD_BY_ID, CROWN_CARD_IDS } from '../../data/cards';
import { unlockEnding, openModal, useGameState } from '../../state/gameStore';
import { ambientAudio } from '../../audio/ambientAudio';
import type { EndingId } from '../../state/saveAdapter';

const SOCKET_LABEL: Record<SocketSuit, string> = {
  hearts: 'Hearts throne',
  spades: 'Spades throne',
  diamonds: 'Diamonds throne',
  clubs: 'Clubs throne',
};

export function FinalHandPuzzle({ onClose }: { onClose: () => void }) {
  const { save } = useGameState();
  const [placements, setPlacements] = useState<Record<SocketSuit, string | null>>({
    hearts: save.solvedPuzzles.final ? 'hearts-queen' : null,
    spades: save.solvedPuzzles.final ? 'spades-jack' : null,
    diamonds: save.solvedPuzzles.final ? 'diamonds-king' : null,
    clubs: save.solvedPuzzles.final ? 'clubs-sovereign' : null,
  });
  const [pickedCard, setPickedCard] = useState<string | null>(null);
  const [spreadReady, setSpreadReady] = useState(Boolean(save.solvedPuzzles.final));
  const [feedback, setFeedback] = useState('');

  const available = CROWN_CARD_IDS.filter(
    (id) => Boolean(save.collectedCards[id]) && !Object.values(placements).includes(id),
  );

  const handlePlace = (socket: SocketSuit) => {
    if (spreadReady) return;
    ambientAudio.playPuzzleClick(1.1);
    if (pickedCard) {
      setPlacements((prev) => ({ ...prev, [socket]: pickedCard }));
      setPickedCard(null);
      setFeedback('');
    } else if (placements[socket]) {
      setPickedCard(placements[socket]);
      setPlacements((prev) => ({ ...prev, [socket]: null }));
      setFeedback('');
    }
  };

  const handleVerifySpread = () => {
    const res = checkFinalHand(placements);
    setFeedback(res.message);
    if (res.solved) {
      setSpreadReady(true);
      ambientAudio.playUnlockSwell();
    } else {
      ambientAudio.playErrorThud();
    }
  };

  const chooseCovenant = (choice: EndingId | 'auto') => {
    const ending = determineEnding(choice, save.decisions);
    unlockEnding(ending);
    ambientAudio.playEndingChord(ending);
    openModal({ type: 'ending', endingId: ending });
  };

  const preserveCount = Object.values(save.decisions).filter((d) => d === 'preserve').length;
  const releaseCount = Object.values(save.decisions).filter((d) => d === 'release').length;

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <div>
          <h2 className="ace-puzzle-title">The Final Hand</h2>
          <p className="ace-puzzle-sub">
            {spreadReady
              ? 'The four crowns hold the Ace steady. Turn the covenant to seal this ending.'
              : 'Select a Sovereign Crown card, then place it into its matching elemental throne.'}
          </p>
        </div>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="ace-final-sockets">
        {FINAL_SOCKETS.map((socket) => {
          const placedId = placements[socket];
          const placed = placedId ? CARD_BY_ID[placedId] : null;
          return (
            <button
              key={socket}
              type="button"
              className={`ace-socket-btn ${placed ? 'is-filled' : ''} ${pickedCard ? 'is-target' : ''}`}
              onClick={() => handlePlace(socket)}
            >
              <span className="ace-socket-label">{SOCKET_LABEL[socket]}</span>
              <span className="ace-socket-card">{placed ? placed.title : 'Empty'}</span>
            </button>
          );
        })}
      </div>

      {!spreadReady && (
        <div className="ace-crown-tray">
          {available.map((id) => {
            const c = CARD_BY_ID[id];
            return (
              <button
                key={id}
                type="button"
                className={`ace-tray-card ${pickedCard === id ? 'is-selected' : ''}`}
                onClick={() => {
                  ambientAudio.playParchmentCue(0.4);
                  setPickedCard(pickedCard === id ? null : id);
                }}
              >
                {c.title}
              </button>
            );
          })}
          {available.length === 0 && Object.values(placements).some((v) => !v) && (
            <p className="ace-clue-line ace-clue-muted">
              Complete all four realms to gather every Sovereign Crown card.
            </p>
          )}
        </div>
      )}

      {feedback && (
        <p className={`ace-puzzle-feedback ${spreadReady ? 'is-solved' : 'is-warn'}`} role="status">
          {feedback}
        </p>
      )}

      {!spreadReady ? (
        <div className="ace-puzzle-actions">
          <button type="button" className="ace-primary-btn" onClick={handleVerifySpread}>
            Seat the crowns
          </button>
        </div>
      ) : (
        <div className="ace-covenant-block">
          <p className="ace-clue-line">
            Your oath history stands at {preserveCount} kept and {releaseCount} released.
          </p>
          <div className="ace-puzzle-actions">
            <button type="button" className="ace-primary-btn" onClick={() => chooseCovenant('auto')}>
              Follow your oath
            </button>
            <button type="button" className="ace-quiet-btn" onClick={() => chooseCovenant('reunion')}>
              Restore the House
            </button>
            <button type="button" className="ace-quiet-btn" onClick={() => chooseCovenant('severance')}>
              Sever the Binding
            </button>
            <button type="button" className="ace-quiet-btn" onClick={() => chooseCovenant('vault')}>
              Seal the Vault
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
