import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameState, closeModal, dismissToast } from '../state/gameStore';
import { worldState } from '../state/experienceStore';
import { DeckModal } from './DeckModal';
import { LockedRealmModal } from './puzzles/LockedRealmModal';
import { HeartsPuzzle } from './puzzles/HeartsPuzzle';
import { SpadesPuzzle } from './puzzles/SpadesPuzzle';
import { DiamondsPuzzle } from './puzzles/DiamondsPuzzle';
import { ClubsPuzzle } from './puzzles/ClubsPuzzle';
import { FinalHandPuzzle } from './puzzles/FinalHandPuzzle';
import { ChoiceModal } from './puzzles/ChoiceModal';
import { EndingModal } from './puzzles/EndingModal';

export function ModalHost({
  reducedMotion,
  onJumpToAltar,
}: {
  reducedMotion: boolean;
  onJumpToAltar: () => void;
}) {
  const { modal, toast } = useGameState();
  const isDocked = modal !== null && modal.type !== 'deck';

  useEffect(() => {
    if (!modal) return;
    const shouldLockScroll = modal.type === 'deck';
    if (shouldLockScroll) worldState.setScrollLocked?.(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      if (shouldLockScroll) worldState.setScrollLocked?.(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [modal]);

  return (
    <>
      <AnimatePresence>
        {modal && (
          <motion.div
            className={isDocked ? 'ace-dock-backdrop' : 'ace-modal-backdrop'}
            role="dialog"
            aria-modal={!isDocked}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.25 }}
            onClick={(e) => {
              if (!isDocked && e.target === e.currentTarget) closeModal();
            }}
          >
            <motion.div
              className={isDocked ? 'ace-dock-frame' : 'ace-modal-frame'}
              initial={{ opacity: 0, x: isDocked && !reducedMotion ? 28 : 0, y: isDocked ? 0 : reducedMotion ? 0 : 18 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: isDocked && !reducedMotion ? 22 : 0, y: isDocked ? 0 : reducedMotion ? 0 : 12 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              {modal.type === 'deck' && (
                <DeckModal
                  initialTab={modal.tab}
                  initialCardId={modal.inspectCardId}
                  onClose={closeModal}
                  onJumpToEnding={onJumpToAltar}
                />
              )}
              {modal.type === 'locked' && <LockedRealmModal target={modal.target} onClose={closeModal} />}
              {modal.type === 'puzzle' && modal.realm === 'hearts' && <HeartsPuzzle onClose={closeModal} />}
              {modal.type === 'puzzle' && modal.realm === 'spades' && <SpadesPuzzle onClose={closeModal} />}
              {modal.type === 'puzzle' && modal.realm === 'diamonds' && <DiamondsPuzzle onClose={closeModal} />}
              {modal.type === 'puzzle' && modal.realm === 'clubs' && <ClubsPuzzle onClose={closeModal} />}
              {modal.type === 'puzzle' && modal.realm === 'final' && <FinalHandPuzzle onClose={closeModal} />}
              {modal.type === 'choice' && <ChoiceModal realm={modal.realm} onClose={closeModal} />}
              {modal.type === 'ending' && (
                <EndingModal endingId={modal.endingId} onClose={closeModal} onGoAltar={onJumpToAltar} />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="ace-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.28 }}
          >
            <div className="ace-toast-text">
              <strong className="ace-toast-title">{toast.title}</strong>
              <p className="ace-toast-body">{toast.body}</p>
            </div>
            <button type="button" className="ace-toast-dismiss" onClick={dismissToast} aria-label="Dismiss notice">
              Close
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
