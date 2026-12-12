import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gift, HeartHandshake, Star, Volume2, X } from 'lucide-react';
import { BehaviorEncounter } from '../types/game';
import { VIRTUAL_GIFTS } from '../data/rewards';
import { ZONE_LABELS } from '../data/stages';
import { soundEngine } from '../audio/soundEngine';

interface BehaviorModalProps {
  encounter: BehaviorEncounter;
  alreadyCompleted: boolean;
  onClose: () => void;
  onCompleteBehavior: (encounterId: string, giftId: string) => void;
}

export const BehaviorModal: React.FC<BehaviorModalProps> = ({
  encounter,
  alreadyCompleted,
  onClose,
  onCompleteBehavior,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(alreadyCompleted);

  const rewardGift = VIRTUAL_GIFTS.find((g) => g.id === encounter.rewardGiftId);

  useEffect(() => {
    soundEngine.speakArabic(encounter.voiceIntro);
  }, [encounter.voiceIntro]);

  const handlePick = (optId: string, isGood: boolean, msg: string) => {
    if (solved) return;
    setSelectedId(optId);
    setFeedback(msg);
    if (isGood) {
      soundEngine.playVictoryFanfare();
      setSolved(true);
      onCompleteBehavior(encounter.id, encounter.rewardGiftId);
    } else {
      soundEngine.playGentleNudge();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="behavior-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#fcf9f2] border border-[#dfd6c3] shadow-2xl overflow-hidden text-[#1d2d33]">
        <div className="flex items-start justify-between gap-4 border-b border-[#ebe3d3] bg-[#f5efe2] px-6 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#54666b]">
              <span>{encounter.npcName}</span>
              <span aria-hidden="true">·</span>
              <span>{ZONE_LABELS[encounter.zone]}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#185c5b] font-semibold">{encounter.virtueTag}</span>
            </div>
            <h2 id="behavior-modal-title" className="text-xl font-bold text-[#153e3d] font-display">
              {encounter.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-2 text-[#4c5e64] hover:bg-[#e8decb] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3 rounded-xl bg-[#f5efe2] border border-[#e7decb] p-4">
            <p className="text-base font-semibold leading-relaxed text-[#1d2d33]">{encounter.prompt}</p>
            <button
              type="button"
              onClick={() => soundEngine.speakArabic(encounter.prompt)}
              aria-label="استماع للسؤال"
              className="shrink-0 rounded-lg bg-white border border-[#dfd5c1] p-2.5 text-[#185c5b] hover:bg-[#e6f2f1] transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {!solved ? (
            <div className="space-y-2.5">
              {encounter.options.map((opt) => {
                const picked = selectedId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePick(opt.id, opt.isGoodBehavior, opt.feedback)}
                    className={`w-full text-right rounded-xl border px-4 py-3.5 text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      picked && !opt.isGoodBehavior
                        ? 'bg-[#fdf1ee] border-[#d07152] text-[#7c3520]'
                        : 'bg-white border-[#dfd6c5] hover:border-[#267977]'
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-[#e7f5ee] border border-[#b9e0cc] p-5 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-[#b9e0cc] flex items-center justify-center text-[#1e6b48]">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#174d31]">
                {feedback ?? 'لقد أظهرتِ هذا الخلق الجميل وحصلتِ على مكافأتكِ!'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
                <span className="inline-flex items-center gap-1 text-[#b57913]">
                  <Star className="w-4 h-4 fill-[#e8b038] text-[#d0961e]" />
                  <span>+٢ نجمة مكافأة</span>
                </span>
                {rewardGift && (
                  <span className="inline-flex items-center gap-1 text-[#185c5b]">
                    <Gift className="w-4 h-4" />
                    <span>هدية افتراضية: {rewardGift.title}</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#267977] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>متابعة المغامرة</span>
              </button>
            </div>
          )}

          {feedback && !solved && (
            <div className="rounded-xl bg-[#fdf1ee] border border-[#efc2b4] px-4 py-3 text-sm font-medium text-[#833722]">
              {feedback}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
