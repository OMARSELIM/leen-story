import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, RotateCcw, Star, Volume2, X } from 'lucide-react';
import { OutfitItem, StageDefinition } from '../types/game';
import { ZONE_LABELS } from '../data/stages';
import { soundEngine } from '../audio/soundEngine';
import { ArabicWritingPad } from './ArabicWritingPad';
import { WuduPrayerCoach } from './WuduPrayerCoach';
import { MemoryMatchGame } from './MemoryMatchGame';
import { ArabicWordPuzzleGame } from './ArabicWordPuzzleGame';
import { HadithStoryCoach } from './HadithStoryCoach';

interface StageModalProps {
  stage: StageDefinition;
  equippedOutfit?: OutfitItem;
  onClose: () => void;
  onCompleteStage: (stageId: string, starsEarned: number) => void;
  onEarnBonusStar: (amount: number, reason: string) => void;
  onSyncBlackboard: (title: string, word: string, drawingDataUrl?: string) => void;
}

export const StageModal: React.FC<StageModalProps> = ({
  stage,
  equippedOutfit,
  onClose,
  onCompleteStage,
  onEarnBonusStar,
  onSyncBlackboard,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [stepSolved, setStepSolved] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [isFeedbackPositive, setIsFeedbackPositive] = useState(true);
  const [mistakes, setMistakes] = useState(0);
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [stageFinished, setStageFinished] = useState(false);

  const currentStep = stage.steps[stepIndex];

  useEffect(() => {
    setSelectedOptionId(null);
    setStepSolved(false);
    setFeedbackMsg(null);
    setOrderedIds([]);
  }, [stepIndex, stage.id]);

  const handleOptionPick = (optId: string, isCorrect: boolean, feedback: string) => {
    if (stepSolved) return;
    setSelectedOptionId(optId);
    setFeedbackMsg(feedback);
    setIsFeedbackPositive(isCorrect);

    if (isCorrect) {
      soundEngine.playSuccess();
      setStepSolved(true);
      onEarnBonusStar(1, 'إجابة صحيحة! +١ نجمة');
    } else {
      soundEngine.playGentleNudge();
      setMistakes((m) => m + 1);
    }
  };

  const handleOrderToggle = (itemId: string) => {
    if (stepSolved || currentStep.type !== 'order-steps') return;
    soundEngine.playTap();
    if (orderedIds.includes(itemId)) {
      setOrderedIds((prev) => prev.filter((id) => id !== itemId));
      setFeedbackMsg(null);
      return;
    }
    const next = [...orderedIds, itemId];
    setOrderedIds(next);

    if (next.length === currentStep.correctOrder.length) {
      const allMatch = next.every((id, idx) => id === currentStep.correctOrder[idx]);
      if (allMatch) {
        soundEngine.playSuccess();
        setIsFeedbackPositive(true);
        setFeedbackMsg('ترتيبٌ رائع وصحيح! بارك الله فيكِ يا لين.');
        setStepSolved(true);
        onEarnBonusStar(1, 'ترتيب صحيح! +١ نجمة');
      } else {
        soundEngine.playGentleNudge();
        setMistakes((m) => m + 1);
        setIsFeedbackPositive(false);
        setFeedbackMsg('قريبٌ جداً! جرّبي إعادة الترتيب بدءاً من الخطوة الأولى.');
      }
    }
  };

  const handleAdvanceStep = () => {
    soundEngine.playTap();
    if (stepIndex < stage.steps.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      finishStage();
    }
  };

  const finishStage = useCallback(() => {
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    setStageFinished(true);
    soundEngine.playVictoryFanfare();
    onCompleteStage(stage.id, stars);
  }, [mistakes, onCompleteStage, stage.id]);

  const handleMemoryComplete = useCallback(() => {
    setStepSolved(true);
    setIsFeedbackPositive(true);
    setFeedbackMsg('ممتاز يا لين! أنهيتِ تحدي الذاكرة والقيم بنجاح.');
  }, []);

  const handleWordPuzzleComplete = useCallback(() => {
    setStepSolved(true);
    setIsFeedbackPositive(true);
    setFeedbackMsg('رائعة يا لين! حللتِ جميع ألغاز الكلمات والحروف بنجاح.');
  }, []);

  const earnedStars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#fcf9f2] border border-[#dfd6c3] shadow-2xl overflow-hidden text-[#1d2d33]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#ebe3d3] bg-[#f5efe2] px-6 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#54666b]">
              <span>المرحلة {stage.order}</span>
              <span aria-hidden="true">·</span>
              <span>{ZONE_LABELS[stage.zone]}</span>
              <span aria-hidden="true">·</span>
              <span>{stage.categoryLabel}</span>
            </div>
            <h2 id="stage-modal-title" className="text-xl font-bold text-[#153e3d] font-display">
              {stage.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المرحلة"
            className="rounded-lg p-2 text-[#4c5e64] hover:bg-[#e8decb] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[78vh] overflow-y-auto space-y-5">
          {stageFinished ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="text-center space-y-5 py-4"
            >
              <motion.div
                initial={{ scale: 0.4, rotate: -14 }}
                animate={{ scale: [0.4, 1.15, 1], rotate: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="mx-auto w-16 h-16 rounded-2xl bg-[#fdf3d7] border border-[#ebd18a] flex items-center justify-center text-[#c78516] shadow-md"
              >
                <Award className="w-9 h-9" />
              </motion.div>

              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-[#153e3d] font-display">أحسنتِ يا لين!</h3>
                <p className="text-sm text-[#4a5c62] max-w-md mx-auto leading-relaxed">
                  {stage.lessonSummary}
                </p>
              </div>

              <div className="flex items-center justify-center gap-3">
                {[1, 2, 3].map((n) => (
                  <motion.div
                    key={n}
                    initial={{ scale: 0, rotate: -30, opacity: 0 }}
                    animate={{
                      scale: n <= earnedStars ? [0, 1.35, 1] : 1,
                      rotate: 0,
                      opacity: 1,
                    }}
                    transition={{ delay: 0.14 * n, duration: 0.36, ease: 'easeOut' }}
                  >
                    <Star
                      className={`w-10 h-10 ${
                        n <= earnedStars ? 'fill-[#e8b038] text-[#d0961e] drop-shadow-sm' : 'text-[#d4cdc0]'
                      }`}
                    />
                  </motion.div>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.25 }}
                className="rounded-xl bg-[#edf6f3] border border-[#c6e2d8] px-4 py-3 inline-block"
              >
                <span className="text-sm font-bold text-[#185c5b]">
                  الوسام المكتسب: {stage.badgeName}
                </span>
              </motion.div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#267977] px-8 py-3 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
                >
                  متابعة المغامرة
                </button>
              </div>
            </motion.div>
          ) : (
            <>
              {/* Step progress indicator */}
              <div className="flex items-center justify-between text-xs text-[#5b6d73]">
                <span>
                  النشاط {stepIndex + 1} من {stage.steps.length}
                </span>
                {'islamicPrinciple' in currentStep && (
                  <span className="font-medium text-[#185c5b]">{currentStep.islamicPrinciple}</span>
                )}
              </div>

              {/* Prompt row with Speak button */}
              <div className="flex items-start justify-between gap-3 rounded-xl bg-[#f5efe2] border border-[#e7decb] p-4">
                <p className="text-base font-semibold leading-relaxed text-[#1d2d33]">
                  {currentStep.prompt}
                </p>
                <button
                  type="button"
                  onClick={() => soundEngine.speakArabic(currentStep.prompt)}
                  aria-label="قراءة السؤال بصوت عالٍ"
                  className="shrink-0 rounded-lg bg-white border border-[#dfd5c1] p-2.5 text-[#185c5b] hover:bg-[#e6f2f1] transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* Step Type 1: Moral Quiz */}
              {currentStep.type === 'moral-quiz' && (
                <div className="space-y-3">
                  {currentStep.options.map((opt) => {
                    const isSelected = selectedOptionId === opt.id;
                    let cardStyle = 'bg-white border-[#dfd6c5] hover:border-[#267977]';
                    if (isSelected && opt.isCorrect) {
                      cardStyle = 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31]';
                    } else if (isSelected && !opt.isCorrect) {
                      cardStyle = 'bg-[#fdf1ee] border-[#d07152] text-[#7c3520]';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleOptionPick(opt.id, opt.isCorrect, opt.feedback)}
                        className={`w-full text-right rounded-xl border px-4 py-3.5 text-sm font-medium transition-colors cursor-pointer flex items-center justify-between gap-3 ${cardStyle}`}
                      >
                        <span>{opt.label}</span>
                        {isSelected && opt.isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2e8b57]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Step Type 2: Order Steps */}
              {currentStep.type === 'order-steps' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#54666b]">
                    <span>اضغطي على البطاقات بالترتيب الصحيح (من ١ إلى {currentStep.items.length})</span>
                    {orderedIds.length > 0 && !stepSolved && (
                      <button
                        type="button"
                        onClick={() => {
                          setOrderedIds([]);
                          setFeedbackMsg(null);
                        }}
                        className="inline-flex items-center gap-1 text-[#185c5b] font-semibold hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة الترتيب</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {currentStep.items.map((item) => {
                      const pos = orderedIds.indexOf(item.id);
                      const picked = pos !== -1;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleOrderToggle(item.id)}
                          className={`w-full text-right rounded-xl border px-4 py-3 text-sm font-medium transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                            picked
                              ? 'bg-[#e8f4f3] border-[#267977] text-[#144746]'
                              : 'bg-white border-[#dfd6c5] hover:border-[#267977]'
                          }`}
                        >
                          <span>{item.label}</span>
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums ${
                              picked ? 'bg-[#267977] text-white' : 'bg-[#f1ece1] text-[#6d797d]'
                            }`}
                          >
                            {picked ? pos + 1 : '؟'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step Type 3: Reading */}
              {currentStep.type === 'reading' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#184c4a] text-white p-5 text-center space-y-3">
                    <div className="flex items-center justify-center gap-3">
                      <span className="text-4xl font-bold font-display tracking-wide">
                        {currentStep.wordWithTashkeel}
                      </span>
                      <button
                        type="button"
                        onClick={() => soundEngine.speakArabic(currentStep.wordWithTashkeel)}
                        aria-label="نطق الكلمة"
                        className="rounded-lg bg-white/15 p-2 hover:bg-white/25 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {currentStep.syllables.map((syl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => soundEngine.speakArabic(syl)}
                          className="rounded-lg bg-[#267977] border border-[#4da3a0] px-3 py-1.5 text-lg font-bold hover:bg-[#2f8c89] transition-colors cursor-pointer"
                        >
                          {syl}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#cde8e5]">تلميح: {currentStep.meaningHint}</p>
                  </div>

                  <div className="space-y-2.5">
                    {currentStep.options.map((opt) => {
                      const isSelected = selectedOptionId === opt.id;
                      let cardStyle = 'bg-white border-[#dfd6c5] hover:border-[#267977]';
                      if (isSelected && opt.isCorrect) {
                        cardStyle = 'bg-[#e7f5ee] border-[#2e8b57] text-[#174d31]';
                      } else if (isSelected && !opt.isCorrect) {
                        cardStyle = 'bg-[#fdf1ee] border-[#d07152] text-[#7c3520]';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleOptionPick(opt.id, opt.isCorrect, opt.feedback)}
                          className={`w-full text-right rounded-xl border px-4 py-3.5 text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between gap-3 ${cardStyle}`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && opt.isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2e8b57]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step Type 4: Writing */}
              {currentStep.type === 'writing' && (
                <ArabicWritingPad
                  targets={currentStep.targets}
                  onSyncBlackboard={onSyncBlackboard}
                  onCompleteAll={finishStage}
                />
              )}

              {/* Step Type 5: Wudu & Salah 3D Coach */}
              {currentStep.type === 'wudu-salah' && (
                <WuduPrayerCoach
                  wuduSteps={currentStep.wuduSteps}
                  salahSteps={currentStep.salahSteps}
                  equippedOutfit={equippedOutfit}
                  onStepMastered={() => onEarnBonusStar(1, 'إتقان خطوة عبادة! +١ نجمة')}
                  onCompleteAll={finishStage}
                />
              )}

              {/* Step Type 6: Memory Match Game */}
              {currentStep.type === 'memory-match' && (
                <MemoryMatchGame
                  pairs={currentStep.pairs}
                  onEarnBonusStar={onEarnBonusStar}
                  onCompleteStep={handleMemoryComplete}
                />
              )}

              {/* Step Type 7: Advanced Arabic Word Puzzle Game */}
              {currentStep.type === 'word-puzzle' && (
                <ArabicWordPuzzleGame
                  rounds={currentStep.rounds}
                  onEarnBonusStar={onEarnBonusStar}
                  onSyncBlackboard={onSyncBlackboard}
                  onCompleteAll={handleWordPuzzleComplete}
                />
              )}

              {/* Step Type 8: Prophetic Hadiths Interactive Coach */}
              {currentStep.type === 'hadith-cards' && (
                <HadithStoryCoach
                  hadiths={currentStep.hadiths}
                  onEarnBonusStar={onEarnBonusStar}
                  onCompleteAll={finishStage}
                />
              )}

              {/* Feedback banner & Next step button */}
              {feedbackMsg && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                    isFeedbackPositive
                      ? 'bg-[#e7f5ee] border-[#b7dfc9] text-[#195a38]'
                      : 'bg-[#fdf1ee] border-[#efc2b4] text-[#833722]'
                  }`}
                >
                  {feedbackMsg}
                </div>
              )}

              {stepSolved &&
                currentStep.type !== 'writing' &&
                currentStep.type !== 'wudu-salah' &&
                currentStep.type !== 'hadith-cards' && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAdvanceStep}
                    className="rounded-xl bg-[#267977] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
                  >
                    {stepIndex < stage.steps.length - 1 ? 'النشاط التالي' : 'إتمام المرحلة'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
