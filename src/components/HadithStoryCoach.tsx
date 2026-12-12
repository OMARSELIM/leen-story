import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpenCheck,
  CheckCircle2,
  Heart,
  MessageCircleHeart,
  Smile,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { HadithLessonItem } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface HadithStoryCoachProps {
  hadiths: HadithLessonItem[];
  onEarnBonusStar: (amount: number, reason: string) => void;
  onCompleteAll: () => void;
}

const HadithIcon: React.FC<{ kind: HadithLessonItem['iconKind'] }> = ({ kind }) => {
  if (kind === 'smile') return <Smile className="w-6 h-6 text-[#d98829]" />;
  if (kind === 'speech') return <MessageCircleHeart className="w-6 h-6 text-[#267977]" />;
  if (kind === 'clean') return <Sparkles className="w-6 h-6 text-[#4ea055]" />;
  return <Heart className="w-6 h-6 text-[#d07152]" />;
};

export const HadithStoryCoach: React.FC<HadithStoryCoachProps> = ({
  hadiths,
  onEarnBonusStar,
  onCompleteAll,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPositive, setIsPositive] = useState(true);
  const [autoVoice, setAutoVoice] = useState(true);

  const current = hadiths[activeIdx];
  const isCurrentMastered = masteredIds.includes(current.id);

  useEffect(() => {
    setSelectedOptionId(null);
    setFeedback(null);
    setIsPositive(true);
    if (autoVoice) {
      soundEngine.speakArabic(current.voiceText);
    }
  }, [activeIdx, current, autoVoice]);

  const handlePickOption = (optId: string, isCorrect: boolean, msg: string) => {
    if (isCurrentMastered) return;
    setSelectedOptionId(optId);
    setFeedback(msg);
    setIsPositive(isCorrect);

    if (isCorrect) {
      soundEngine.playSuccess();
      setMasteredIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
      onEarnBonusStar(1, `حفظ وتطبيق حديث نبوي! +١ نجمة`);
    } else {
      soundEngine.playGentleNudge();
    }
  };

  const handleNext = () => {
    soundEngine.playTap();
    if (activeIdx < hadiths.length - 1) {
      setActiveIdx((i) => i + 1);
    } else {
      onCompleteAll();
    }
  };

  return (
    <div className="space-y-4">
      {/* Hadith Selector Pills & Voice Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {hadiths.map((h, idx) => {
            const done = masteredIds.includes(h.id);
            const active = idx === activeIdx;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setActiveIdx(idx);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#d98829] text-white'
                    : done
                      ? 'bg-[#e7f5ee] text-[#195a38] border border-[#b7dfc9]'
                      : 'bg-[#efe9dc] text-[#4c5e64] hover:bg-[#e5dcc9]'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>الحديث {idx + 1}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setAutoVoice((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
            autoVoice
              ? 'bg-[#e6f2f1] border-[#b7dad6] text-[#185c5b]'
              : 'bg-white border-[#dfd5c1] text-[#5c6d73]'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>{autoVoice ? 'القراءة الصوتية: مفعّلة' : 'القراءة الصوتية: يدوية'}</span>
        </button>
      </div>

      {/* Illustrated Hadith Card */}
      <motion.div
        key={current.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="rounded-2xl bg-[#184c4a] text-white p-5 space-y-3 shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#fcf9f2] flex items-center justify-center shrink-0">
              <HadithIcon kind={current.iconKind} />
            </div>
            <div>
              <span className="text-xs font-medium text-[#bfe3df] block">{current.narratorSource}</span>
              <h3 className="text-base font-bold font-display">{current.title}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => soundEngine.speakArabic(current.voiceText)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25 transition-colors cursor-pointer shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span>استمعي للحديث</span>
          </button>
        </div>

        <div className="rounded-xl bg-[#123b3a] border border-white/15 px-4 py-3 text-center">
          <p className="text-xl sm:text-2xl font-bold font-display text-[#fbe49d] leading-relaxed">
            «{current.hadithText}»
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs sm:text-sm text-[#e7f4f2] leading-relaxed">
          <BookOpenCheck className="w-4 h-4 text-[#f2c85b] shrink-0 mt-0.5" />
          <span>
            <strong>المعنى ببساطة:</strong> {current.simpleExplanation}
          </span>
        </div>
      </motion.div>

      {/* Child-Friendly Application Mini-Quiz */}
      <div className="space-y-2.5">
        <p className="text-sm font-bold text-[#153e3d]">{current.scenarioPrompt}</p>
        {current.options.map((opt) => {
          const isSelected = selectedOptionId === opt.id;
          let style = 'bg-white border-[#dfd6c5] hover:border-[#267977]';
          if ((isSelected || isCurrentMastered) && opt.isCorrect) {
            style = 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31]';
          } else if (isSelected && !opt.isCorrect) {
            style = 'bg-[#fdf1ee] border-[#d07152] text-[#7c3520]';
          }
          return (
            <button
              key={opt.id}
              type="button"
              disabled={isCurrentMastered}
              onClick={() => handlePickOption(opt.id, opt.isCorrect, opt.feedback)}
              className={`w-full text-right rounded-xl border px-4 py-3 text-sm font-medium transition-colors cursor-pointer flex items-center justify-between gap-3 ${style}`}
            >
              <span>{opt.label}</span>
              {(isSelected || isCurrentMastered) && opt.isCorrect && (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2e8b57]" />
              )}
            </button>
          );
        })}
      </div>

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

      {/* Footer Navigation */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs font-semibold text-[#54666b] tabular-nums">
          أتممتِ {masteredIds.length} / {hadiths.length} أحاديث شريفة
        </span>

        {isCurrentMastered && (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#267977] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {activeIdx < hadiths.length - 1 ? 'الحديث التالي' : 'إتمام مرحلة الأحاديث'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
