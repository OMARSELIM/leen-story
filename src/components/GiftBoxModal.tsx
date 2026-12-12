import React from 'react';
import { CheckCircle2, Gift, Lock, Star, X } from 'lucide-react';
import { VIRTUAL_GIFTS } from '../data/rewards';
import { GameProgress, VirtualGift } from '../types/game';
import { STAGES } from '../data/stages';

interface GiftBoxModalProps {
  progress: GameProgress;
  onClose: () => void;
}

const GiftIllustration: React.FC<{ gift: VirtualGift; unlocked: boolean }> = ({ gift, unlocked }) => {
  const stroke = unlocked ? gift.accentColor : '#9aa3a6';
  const fill = unlocked ? `${gift.accentColor}22` : '#ece8df';

  return (
    <svg width="52" height="52" viewBox="0 0 56 56" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="4" y="4" width="48" height="48" rx="14" fill={fill} stroke={stroke} strokeWidth="2" />
      {gift.iconKind === 'lantern' && (
        <path
          d="M28 13V17M22 21H34L36 33L28 40L20 33L22 21ZM24 41H32"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'prayer-mat' && (
        <path
          d="M19 16H37V40H19V16ZM23 35V25C23 21.5 28 19 28 19C28 19 33 21.5 33 25V35H23Z"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'heart-bag' && (
        <path
          d="M18 22H38L36 39H20L18 22ZM23 22V19C23 16.5 25.2 15 28 15C30.8 15 33 16.5 33 19V22"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'pen' && (
        <path
          d="M36 16L40 20L24 36L17 39L20 32L36 16Z"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'bird' && (
        <path
          d="M17 32C17 25 22 20 29 20C33 20 36 22 38 25L41 24L38 29C37 35 32 38 25 38C21 38 17 36 17 32Z"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'book' && (
        <path
          d="M16 19C20 17.5 25 18.5 28 21C31 18.5 36 17.5 40 19V37C36 35.5 31 36.5 28 39C25 36.5 20 35.5 16 37V19Z"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'star-box' && (
        <path
          d="M17 23H39V39H17V23ZM15 19H41V23H15V19ZM28 19V39"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
      {gift.iconKind === 'crown' && (
        <path
          d="M16 36L18 21L25 27L28 18L31 27L38 21L40 36H16Z"
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

export const GiftBoxModal: React.FC<GiftBoxModalProps> = ({ progress, onClose }) => {
  const stageStarsTotal = Object.values(progress.stageStars).reduce((sum, s) => sum + s, 0);
  const allStars = stageStarsTotal + progress.bonusStars;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="giftbox-modal-title"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#fcf9f2] border border-[#dfd6c3] shadow-2xl overflow-hidden text-[#1d2d33]">
        <div className="flex items-center justify-between border-b border-[#ebe3d3] bg-[#f5efe2] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fdf3d7] border border-[#ebd18a] flex items-center justify-center text-[#c78516]">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 id="giftbox-modal-title" className="text-xl font-bold text-[#153e3d] font-display">
                صندوق الهدايا والمكافآت
              </h2>
              <p className="text-xs text-[#54666b] tabular-nums">
                مجموع النجوم: {allStars} (نجوم المراحل: {stageStarsTotal}/{STAGES.length * 3} · نجوم الأخلاق والإجابات:{' '}
                {progress.bonusStars}) · الهدايا المفتوحة: {progress.unlockedGiftIds.length}/{VIRTUAL_GIFTS.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق صندوق الهدايا"
            className="rounded-lg p-2 text-[#4c5e64] hover:bg-[#e8decb] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
          <div className="rounded-xl bg-[#eef6f4] border border-[#c7e2db] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#185c5b]">
            <span>تحصلين على النجوم والهدايا عند الإجابة الصحيحة، ومساعدة الآخرين، والتحلي بالصدق، وإتقان العبادات.</span>
            <span className="inline-flex items-center gap-1 text-[#b57913] tabular-nums">
              <Star className="w-4 h-4 fill-[#e8b038] text-[#d0961e]" />
              <span>رصيدكِ: {allStars} نجمة</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {VIRTUAL_GIFTS.map((gift) => {
              const unlocked = progress.unlockedGiftIds.includes(gift.id);
              return (
                <div
                  key={gift.id}
                  className={`rounded-xl border p-4 flex items-start gap-3.5 ${
                    unlocked ? 'bg-white border-[#d6cfc0]' : 'bg-[#f5f2eb] border-[#e5dfd2] opacity-85'
                  }`}
                >
                  <GiftIllustration gift={gift} unlocked={unlocked} />
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#153e3d] font-display truncate">{gift.title}</h3>
                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1e6b48] shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>مفتوحة</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#778387] shrink-0">
                          <Lock className="w-3.5 h-3.5" />
                          <span>مغلقة</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#267977]">{gift.virtue}</p>
                    <p className="text-xs text-[#4f6066] leading-relaxed">
                      {unlocked ? gift.description : gift.unlockHint}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
