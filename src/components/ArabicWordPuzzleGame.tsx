import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Lightbulb, Puzzle, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { WordPuzzleRound } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface ArabicWordPuzzleGameProps {
  rounds: WordPuzzleRound[];
  onEarnBonusStar: (amount: number, reason: string) => void;
  onSyncBlackboard: (title: string, word: string) => void;
  onCompleteAll: () => void;
}

export const ArabicWordPuzzleGame: React.FC<ArabicWordPuzzleGameProps> = ({
  rounds,
  onEarnBonusStar,
  onSyncBlackboard,
  onCompleteAll,
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  // For 'unscramble': stores indices into round.poolPieces that are placed in slots
  const [placedPoolIndices, setPlacedPoolIndices] = useState<number[]>([]);
  // For 'missing-piece': stores selected tile string
  const [selectedMissing, setSelectedMissing] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPositive, setIsPositive] = useState(true);

  const round = rounds[roundIdx];

  useEffect(() => {
    setPlacedPoolIndices([]);
    setSelectedMissing(null);
    setSolved(false);
    setShowHint(false);
    setFeedback(null);
    setIsPositive(true);
    soundEngine.speakArabic(round.clue);
  }, [roundIdx, round]);

  const handlePickUnscrambleTile = (poolIdx: number) => {
    if (solved || round.kind !== 'unscramble') return;
    if (placedPoolIndices.includes(poolIdx)) return;
    if (placedPoolIndices.length >= round.correctPieces.length) return;

    const letter = round.poolPieces[poolIdx];
    soundEngine.playTap();
    soundEngine.speakArabic(letter);

    const next = [...placedPoolIndices, poolIdx];
    setPlacedPoolIndices(next);
    setFeedback(null);

    if (next.length === round.correctPieces.length) {
      const builtLetters = next.map((idx) => round.poolPieces[idx]);
      const isMatch = builtLetters.every((ch, i) => ch === round.correctPieces[i]);
      if (isMatch) {
        soundEngine.playSuccess();
        soundEngine.speakArabic(round.targetWithTashkeel);
        setSolved(true);
        setIsPositive(true);
        setFeedback(`أحسنتِ يا لين! ركّبتِ كلمة «${round.targetWithTashkeel}» ببراعة!`);
        onSyncBlackboard('أَلْغَازُ الْكَلِمَاتِ الْمُتَقَدِّمَةُ:', round.targetWithTashkeel);
        onEarnBonusStar(1, `حل لغز كلمة ${round.targetWithTashkeel}! +١ نجمة`);
      } else {
        soundEngine.playGentleNudge();
        setIsPositive(false);
        setFeedback('ترتيب الحروف يحتاج مراجعة بسيطة! اضغطي على الحرف لإرجاعه أو أعيدي المحاولة.');
      }
    }
  };

  const handleRemoveSlot = (slotPos: number) => {
    if (solved || round.kind !== 'unscramble') return;
    soundEngine.playTap();
    setPlacedPoolIndices((prev) => prev.filter((_, i) => i !== slotPos));
    setFeedback(null);
  };

  const handlePickMissingPiece = (piece: string) => {
    if (solved || round.kind !== 'missing-piece') return;
    setSelectedMissing(piece);
    const isCorrect = piece === round.correctPieces[0];
    if (isCorrect) {
      soundEngine.playSuccess();
      soundEngine.speakArabic(round.targetWithTashkeel);
      setSolved(true);
      setIsPositive(true);
      setFeedback(`إجابة ذكية يا لين! الكلمة الصحيحة هي «${round.targetWithTashkeel}».`);
      onSyncBlackboard('إِتْقَانُ الْقِرَاءَةِ وَالْأَلْغَازِ:', round.targetWithTashkeel);
      onEarnBonusStar(1, `حل لغز القراءة! +١ نجمة`);
    } else {
      soundEngine.playGentleNudge();
      setIsPositive(false);
      setFeedback('قريبة جداً يا لين! اقرئي الجملة والتلميح واختاري القطعة المناسبة.');
    }
  };

  const handleClear = () => {
    soundEngine.playTap();
    setPlacedPoolIndices([]);
    setSelectedMissing(null);
    setFeedback(null);
  };

  const handleNextRound = () => {
    soundEngine.playTap();
    if (roundIdx < rounds.length - 1) {
      setRoundIdx((i) => i + 1);
    } else {
      onCompleteAll();
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress & Hint Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#47595f]">
        <span className="inline-flex items-center gap-1.5 text-[#185c5b] tabular-nums">
          <Puzzle className="w-4 h-4 text-[#d98829]" />
          <span>
            اللغز {roundIdx + 1} من {rounds.length} ·{' '}
            {round.kind === 'unscramble' ? 'تركيب الحروف المبعثرة' : 'إكمال الكلمة والجملة'}
          </span>
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              showHint
                ? 'bg-[#fdf3d7] border-[#ebd18a] text-[#9b650e]'
                : 'bg-white border-[#dfd5c1] text-[#4b5c62] hover:bg-[#f5efe2]'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{showHint ? 'إخفاء التلميح' : 'تلميح'}</span>
          </button>

          {!solved && (placedPoolIndices.length > 0 || selectedMissing) && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-[#267977] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>مسح</span>
            </button>
          )}
        </div>
      </div>

      {/* Clue Card */}
      <div className="rounded-xl bg-[#184c4a] text-white p-4 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <p className="text-base sm:text-lg font-bold font-display leading-relaxed">{round.clue}</p>
          <button
            type="button"
            onClick={() => soundEngine.speakArabic(round.clue)}
            aria-label="قراءة اللغز بصوت عالٍ"
            className="shrink-0 rounded-lg bg-white/15 p-2 hover:bg-white/25 transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
        {showHint && (
          <p className="text-xs text-[#f6e3a8] bg-white/10 rounded-lg px-3 py-1.5">
            تلميح: {round.meaningHint}
          </p>
        )}
      </div>

      {/* Mode A: Unscramble Letter Tiles into RTL Slots */}
      {round.kind === 'unscramble' && (
        <div className="space-y-4">
          {/* Answer Slots (RTL order: index 0 on the right) */}
          <div className="rounded-xl bg-[#f5efe2] border border-[#e3d9c6] p-4">
            <p className="text-xs text-[#5b6d73] mb-3 text-center">
              اضغطي على الحروف بالترتيب الصحيح من اليمين إلى اليسار:
            </p>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2.5">
              {round.correctPieces.map((_, slotIdx) => {
                const poolIdx = placedPoolIndices[slotIdx];
                const hasLetter = poolIdx !== undefined;
                const letter = hasLetter ? round.poolPieces[poolIdx] : '';
                return (
                  <motion.button
                    key={slotIdx}
                    type="button"
                    disabled={!hasLetter || solved}
                    onClick={() => handleRemoveSlot(slotIdx)}
                    animate={
                      solved
                        ? { scale: [1, 1.12, 1], transition: { delay: slotIdx * 0.06, duration: 0.3 } }
                        : { scale: 1 }
                    }
                    className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl border-2 text-2xl font-bold font-display flex items-center justify-center transition-colors ${
                      solved
                        ? 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31]'
                        : hasLetter
                          ? 'bg-white border-[#d98829] text-[#153e3d] shadow-sm cursor-pointer hover:bg-[#fdf7ec]'
                          : 'bg-[#ebe3d3]/65 border-dashed border-[#c5baa3] text-[#8a9496]'
                    }`}
                  >
                    {hasLetter ? letter : '؟'}
                  </motion.button>
                );
              })}
            </div>

            {solved && (
              <div className="mt-3 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#267977] px-4 py-1.5 text-lg font-bold text-white font-display">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{round.targetWithTashkeel}</span>
                </span>
              </div>
            )}
          </div>

          {/* Scrambled Pool Tiles (including distractor letters) */}
          <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2.5">
            {round.poolPieces.map((letter, idx) => {
              const used = placedPoolIndices.includes(idx);
              return (
                <motion.button
                  key={`${round.id}-tile-${idx}`}
                  type="button"
                  disabled={used || solved}
                  onClick={() => handlePickUnscrambleTile(idx)}
                  whileHover={!used && !solved ? { scale: 1.07 } : undefined}
                  whileTap={!used && !solved ? { scale: 0.94 } : undefined}
                  className={`w-12 h-12 sm:w-13 sm:h-13 rounded-xl border-2 text-xl font-bold font-display flex items-center justify-center transition-colors ${
                    used
                      ? 'bg-[#efe9dc] border-[#dfd6c3] text-[#b4ab99] opacity-45 cursor-default'
                      : 'bg-white border-[#267977] text-[#153e3d] hover:bg-[#e8f4f3] shadow-sm cursor-pointer'
                  }`}
                >
                  {letter}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode B: Missing Piece / Sentence Completion Puzzle */}
      {round.kind === 'missing-piece' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#f5efe2] border border-[#e3d9c6] p-5 text-center">
            <div
              dir="rtl"
              className="flex flex-wrap items-center justify-center gap-2 text-2xl sm:text-3xl font-bold font-display text-[#153e3d]"
            >
              {round.sentenceBefore && <span>{round.sentenceBefore}</span>}
              <span
                className={`inline-flex items-center justify-center min-w-[4.5rem] px-3 py-1 rounded-xl border-2 ${
                  solved
                    ? 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31]'
                    : 'bg-white border-dashed border-[#d98829] text-[#d98829]'
                }`}
              >
                {solved ? round.correctPieces[0] : selectedMissing ?? '؟'}
              </span>
              {round.sentenceAfter && <span>{round.sentenceAfter}</span>}
            </div>
          </div>

          <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {round.poolPieces.map((piece, idx) => {
              const isSelected = selectedMissing === piece;
              const isCorrect = piece === round.correctPieces[0];
              return (
                <motion.button
                  key={`${round.id}-opt-${idx}`}
                  type="button"
                  disabled={solved}
                  onClick={() => handlePickMissingPiece(piece)}
                  whileHover={!solved ? { scale: 1.03 } : undefined}
                  whileTap={!solved ? { scale: 0.97 } : undefined}
                  className={`rounded-xl border-2 px-3 py-3 text-lg font-bold font-display transition-colors cursor-pointer ${
                    solved && isCorrect
                      ? 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31]'
                      : isSelected && !isCorrect
                        ? 'bg-[#fdf1ee] border-[#d07152] text-[#7c3520]'
                        : 'bg-white border-[#dfd6c5] text-[#153e3d] hover:border-[#267977] hover:bg-[#f1f9f8]'
                  }`}
                >
                  {piece}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Feedback & Next Round */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            isPositive
              ? 'bg-[#e7f5ee] border-[#b7dfc9] text-[#195a38]'
              : 'bg-[#fdf1ee] border-[#efc2b4] text-[#833722]'
          }`}
        >
          {feedback}
        </div>
      )}

      {solved && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleNextRound}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d98829] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#be741e] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{roundIdx < rounds.length - 1 ? 'اللغز التالي' : 'إتمام تحدي الألغاز'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
