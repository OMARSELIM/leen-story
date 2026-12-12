import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, RotateCcw, Sparkles, Star, Volume2 } from 'lucide-react';
import { MemoryMatchPair } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface MemoryCard {
  uid: string;
  pairId: string;
  text: string;
  colorHex: string;
  kind: 'A' | 'B';
}

interface MemoryMatchGameProps {
  pairs: MemoryMatchPair[];
  onEarnBonusStar: (amount: number, reason: string) => void;
  onCompleteStep: () => void;
}

export const MemoryMatchGame: React.FC<MemoryMatchGameProps> = ({
  pairs,
  onEarnBonusStar,
  onCompleteStep,
}) => {
  const deck = useMemo(() => {
    const cards: MemoryCard[] = [];
    pairs.forEach((p, idx) => {
      cards.push({
        uid: `${p.pairId}-a-${idx}`,
        pairId: p.pairId,
        text: p.cardA,
        colorHex: p.colorHex,
        kind: 'A',
      });
      cards.push({
        uid: `${p.pairId}-b-${idx}`,
        pairId: p.pairId,
        text: p.cardB,
        colorHex: p.colorHex,
        kind: 'B',
      });
    });
    // Deterministic-friendly shuffle on mount
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }, [pairs]);

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string>('اختاري بطاقتين متطابقتين لجمع النجوم!');

  const allMatched = matchedPairIds.length === pairs.length;

  useEffect(() => {
    if (allMatched) {
      soundEngine.playVictoryFanfare();
      setStatusMessage('أحسنتِ يا لين! طابقتِ جميع البطاقات بذكاءٍ ونشاط.');
      onCompleteStep();
    }
  }, [allMatched, onCompleteStep]);

  const handleCardClick = (card: MemoryCard) => {
    if (locked || allMatched) return;
    if (flippedIds.includes(card.uid) || matchedPairIds.includes(card.pairId)) return;

    soundEngine.playTap();
    soundEngine.speakArabic(card.text);

    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
      if (firstCard && firstCard.pairId === card.pairId) {
        window.setTimeout(() => {
          soundEngine.playSuccess();
          setMatchedPairIds((prev) => (prev.includes(card.pairId) ? prev : [...prev, card.pairId]));
          setFlippedIds([]);
          setLocked(false);
          setStatusMessage(`تطابقٌ رائع: ${firstCard.text} = ${card.text}!`);
          onEarnBonusStar(1, 'تطابق ذكي في لعبة الذاكرة! +١ نجمة');
        }, 420);
      } else {
        window.setTimeout(() => {
          soundEngine.playGentleNudge();
          setFlippedIds([]);
          setLocked(false);
          setStatusMessage('قريبةٌ جداً يا لين! تذكّري مكان البطاقة وجرّبي مجدداً.');
        }, 780);
      }
    }
  };

  const handleResetGame = () => {
    soundEngine.playTap();
    setFlippedIds([]);
    setMatchedPairIds([]);
    setLocked(false);
    setMoves(0);
    setStatusMessage('هيا نلعب من جديد ونطابق القيم الجميلة!');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#47595f]">
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1 text-[#185c5b]">
            <Sparkles className="w-4 h-4 text-[#d98829]" />
            <span>
              الأزواج المتطابقة: {matchedPairIds.length} / {pairs.length}
            </span>
          </span>
          <span>المحاولات: {moves}</span>
        </div>

        {!allMatched && moves > 0 && (
          <button
            type="button"
            onClick={handleResetGame}
            className="inline-flex items-center gap-1 text-[#267977] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة اللعب</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {deck.map((card, idx) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isRevealed = isMatched || flippedIds.includes(card.uid);

          return (
            <motion.button
              key={card.uid}
              type="button"
              onClick={() => handleCardClick(card)}
              whileHover={!isRevealed ? { scale: 1.03 } : undefined}
              whileTap={!isRevealed ? { scale: 0.97 } : undefined}
              animate={
                isMatched
                  ? { scale: [1, 1.07, 1], transition: { duration: 0.35 } }
                  : { scale: 1 }
              }
              className={`relative h-24 sm:h-28 rounded-xl border-2 px-2.5 py-2 flex flex-col items-center justify-center text-center transition-colors cursor-pointer select-none ${
                isMatched
                  ? 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31] shadow-sm'
                  : isRevealed
                    ? 'bg-white border-[#d98829] text-[#153e3d] shadow-md'
                    : 'bg-[#185c5b] border-[#267977] text-white hover:bg-[#1e6a69] shadow-sm'
              }`}
            >
              {isRevealed ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-1.5 w-full"
                >
                  <div
                    className="mx-auto w-6 h-1 rounded-full"
                    style={{ backgroundColor: card.colorHex }}
                  />
                  <span className="block text-sm sm:text-base font-bold font-display leading-snug">
                    {card.text}
                  </span>
                  {isMatched && (
                    <CheckCircle2 className="w-4 h-4 mx-auto text-[#2e8b57]" />
                  )}
                </motion.div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <Star className="w-6 h-6 fill-[#f2b738] text-[#f2b738]" />
                  <span className="text-[11px] font-bold text-[#d5ecea] tabular-nums">
                    بطاقة {idx + 1}
                  </span>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f5efe2] border border-[#e6dcc8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#185c5b]">
        <span>{statusMessage}</span>
        <button
          type="button"
          onClick={() => soundEngine.speakArabic(statusMessage)}
          aria-label="سماع الرسالة"
          className="shrink-0 rounded-lg bg-white border border-[#dfd5c1] p-1.5 text-[#185c5b] hover:bg-[#e6f2f1] cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
