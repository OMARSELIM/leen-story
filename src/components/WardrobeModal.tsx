import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, CheckCircle2, Lock, Shirt, Sparkles, Star, X } from 'lucide-react';
import { MODEST_OUTFITS } from '../data/outfits';
import { GameProgress, OutfitItem } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface WardrobeModalProps {
  progress: GameProgress;
  availableStars: number;
  totalEarnedStars: number;
  onBuyOutfit: (outfitId: string, cost: number) => void;
  onEquipOutfit: (outfitId: string) => void;
  onClose: () => void;
}

type WardrobeFilter = 'all' | 'owned' | 'shop';

const OutfitAvatarPreview: React.FC<{ outfit: OutfitItem; size?: 'sm' | 'lg' }> = ({
  outfit,
  size = 'sm',
}) => {
  const dim = size === 'lg' ? 132 : 76;
  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="6" y="6" width="108" height="108" rx="22" fill="#f5efe2" stroke="#dfd5c1" strokeWidth="2" />
      {/* Soft arch backdrop */}
      <path
        d="M32 104V52C32 34 45 22 60 22C75 22 88 34 88 52V104H32Z"
        fill="#fcf9f2"
        stroke="#e6decb"
        strokeWidth="1.5"
      />
      {/* Hijab shoulder drape */}
      <path d="M40 50C40 33 49 26 60 26C71 26 80 33 80 50L83 68H37L40 50Z" fill={outfit.hijabCss} stroke="#d5ccb8" strokeWidth="1.2" />
      {/* Modest long-sleeve top & wide skirt */}
      <path
        d="M44 58L32 74L39 79L46 66L40 100H80L74 66L81 79L88 74L76 58H44Z"
        fill={outfit.dressCss}
      />
      {/* Gold belt / embroidered trim */}
      <rect x="46" y="68" width="28" height="4.5" rx="2" fill={outfit.trimCss} />
      <path d="M41 96H79" stroke={outfit.trimCss} strokeWidth="2.5" strokeLinecap="round" />
      {/* Modest shoes */}
      <ellipse cx="52" cy="103" rx="6" ry="3.2" fill={outfit.shoeCss} />
      <ellipse cx="68" cy="103" rx="6" ry="3.2" fill={outfit.shoeCss} />
      {/* Face */}
      <circle cx="60" cy="44" r="12" fill="#f4c7a5" />
      {/* Hijab frame */}
      <path
        d="M47 45C47 35 53 30 60 30C67 30 73 35 73 45C73 40 68 35 60 35C52 35 47 40 47 45Z"
        fill={outfit.hijabCss}
      />
      {/* Hijab gold pin */}
      <circle cx="69" cy="51" r="2.3" fill={outfit.trimCss} />
      {/* Eyes & gentle smile */}
      <circle cx="55.5" cy="44" r="1.5" fill="#222629" />
      <circle cx="64.5" cy="44" r="1.5" fill="#222629" />
      <path d="M56.5 48.5C58 50.2 62 50.2 63.5 48.5" stroke="#b95854" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  progress,
  availableStars,
  totalEarnedStars,
  onBuyOutfit,
  onEquipOutfit,
  onClose,
}) => {
  const [filter, setFilter] = useState<WardrobeFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(progress.equippedOutfitId);

  const selectedOutfit = useMemo(
    () => MODEST_OUTFITS.find((o) => o.id === selectedId) ?? MODEST_OUTFITS[0],
    [selectedId]
  );

  const filteredOutfits = useMemo(() => {
    if (filter === 'owned') {
      return MODEST_OUTFITS.filter((o) => progress.ownedOutfitIds.includes(o.id));
    }
    if (filter === 'shop') {
      return MODEST_OUTFITS.filter((o) => !progress.ownedOutfitIds.includes(o.id));
    }
    return MODEST_OUTFITS;
  }, [filter, progress.ownedOutfitIds]);

  const isSelectedOwned = progress.ownedOutfitIds.includes(selectedOutfit.id);
  const isSelectedEquipped = progress.equippedOutfitId === selectedOutfit.id;
  const canAffordSelected = availableStars >= selectedOutfit.cost;

  const handlePrimaryAction = (outfit: OutfitItem) => {
    const owned = progress.ownedOutfitIds.includes(outfit.id);
    if (owned) {
      soundEngine.playTap();
      onEquipOutfit(outfit.id);
      return;
    }
    if (availableStars >= outfit.cost) {
      soundEngine.playSuccess();
      onBuyOutfit(outfit.id, outfit.cost);
    } else {
      soundEngine.playGentleNudge();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wardrobe-modal-title"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-[#fcf9f2] border border-[#dfd6c3] shadow-2xl overflow-hidden text-[#1d2d33]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#ebe3d3] bg-[#f5efe2] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#e6f2f1] border border-[#b7dad6] flex items-center justify-center text-[#185c5b]">
              <Shirt className="w-5 h-5" />
            </div>
            <div>
              <h2 id="wardrobe-modal-title" className="text-xl font-bold text-[#153e3d] font-display">
                خزانة أزياء لين المحتشمة
              </h2>
              <p className="text-xs text-[#54666b] tabular-nums">
                النجوم المتاحة للشراء: {availableStars} نجمة · إجمالي المكتسب: {totalEarnedStars} نجمة · المقتنيات:{' '}
                {progress.ownedOutfitIds.length}/{MODEST_OUTFITS.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق خزانة الأزياء"
            className="rounded-lg p-2 text-[#4c5e64] hover:bg-[#e8decb] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[78vh] overflow-y-auto space-y-5">
          {/* Selected Outfit Showcase + Action Bar */}
          <div className="rounded-xl bg-white border border-[#dfd6c5] p-5 flex flex-col sm:flex-row items-center gap-5">
            <OutfitAvatarPreview outfit={selectedOutfit} size="lg" />

            <div className="flex-1 space-y-2 text-center sm:text-right">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#54666b]">
                <span className="font-semibold text-[#267977]">{selectedOutfit.styleLabel}</span>
                <span aria-hidden="true">·</span>
                <span>أكمام طويلة وحجاب متناسق</span>
                {selectedOutfit.cost > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#b57913] tabular-nums">{selectedOutfit.cost} نجوم</span>
                  </>
                )}
              </div>

              <h3 className="text-lg font-bold text-[#153e3d] font-display">{selectedOutfit.name}</h3>
              <p className="text-sm text-[#4a5c62] leading-relaxed">{selectedOutfit.description}</p>

              {/* Color Swatches */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-[#5b6d73]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: selectedOutfit.dressCss }}
                  />
                  <span>الثوب</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: selectedOutfit.hijabCss }}
                  />
                  <span>الحجاب</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: selectedOutfit.trimCss }}
                  />
                  <span>التطريز</span>
                </span>
              </div>
            </div>

            <div className="shrink-0 flex flex-col items-center sm:items-end gap-2 w-full sm:w-auto">
              {isSelectedEquipped ? (
                <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#e7f5ee] border border-[#b7dfc9] px-5 py-2.5 text-sm font-bold text-[#195a38] w-full sm:w-auto whitespace-nowrap">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ترتديه لين الآن</span>
                </div>
              ) : isSelectedOwned ? (
                <button
                  type="button"
                  onClick={() => handlePrimaryAction(selectedOutfit)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#267977] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer w-full sm:w-auto whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  <span>ارتداء هذا الزي</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!canAffordSelected}
                    onClick={() => handlePrimaryAction(selectedOutfit)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-6 py-2.5 text-sm font-bold transition-colors w-full sm:w-auto whitespace-nowrap ${
                      canAffordSelected
                        ? 'bg-[#d98829] text-white hover:bg-[#be741e] cursor-pointer shadow-sm'
                        : 'bg-[#e9e3d5] text-[#7a8488] cursor-not-allowed'
                    }`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                    <span className="tabular-nums">شراء بـ {selectedOutfit.cost} نجوم</span>
                  </button>
                  {!canAffordSelected && (
                    <span className="text-xs font-medium text-[#8a4d35] tabular-nums">
                      ينقصكِ {selectedOutfit.cost - availableStars} نجمة — أكملي المراحل لجمع المزيد!
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Filter Bar & Balance Note */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#efe9dc] border border-[#dfd5c1]">
              {(
                [
                  { id: 'all', label: `كل الأزياء (${MODEST_OUTFITS.length})` },
                  { id: 'owned', label: `مقتنياتي (${progress.ownedOutfitIds.length})` },
                  {
                    id: 'shop',
                    label: `متجر النجوم (${MODEST_OUTFITS.length - progress.ownedOutfitIds.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setFilter(tab.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    filter === tab.id
                      ? 'bg-white text-[#153e3d] shadow-sm'
                      : 'text-[#54666b] hover:text-[#153e3d]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b57913] tabular-nums">
              <Star className="w-4 h-4 fill-[#e8b038] text-[#d0961e]" />
              <span>رصيدكِ المتاح: {availableStars} نجمة</span>
            </div>
          </div>

          {/* Outfit Grid */}
          {filteredOutfits.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#e3dac7] p-8 text-center space-y-2">
              <Sparkles className="w-7 h-7 text-[#d98829] mx-auto" />
              <p className="text-sm font-bold text-[#153e3d]">ما شاء الله! اقتنيتِ جميع الأزياء المحتشمة في الخزانة!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredOutfits.map((outfit) => {
                const owned = progress.ownedOutfitIds.includes(outfit.id);
                const equipped = progress.equippedOutfitId === outfit.id;
                const selected = selectedId === outfit.id;
                const affordable = availableStars >= outfit.cost;

                return (
                  <motion.div
                    key={outfit.id}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      soundEngine.playTap();
                      setSelectedId(outfit.id);
                    }}
                    className={`rounded-xl border p-4 flex items-center gap-3.5 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-white border-[#267977] ring-2 ring-[#267977]/20'
                        : owned
                          ? 'bg-white border-[#dfd6c5] hover:border-[#267977]/60'
                          : 'bg-[#f7f3ea] border-[#e4dccb] hover:border-[#d98829]/60'
                    }`}
                  >
                    <OutfitAvatarPreview outfit={outfit} size="sm" />

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#153e3d] font-display truncate">{outfit.name}</h4>
                        {equipped ? (
                          <span className="text-[11px] font-bold text-[#1e6b48] shrink-0">مُرتدى</span>
                        ) : owned ? (
                          <span className="text-[11px] font-semibold text-[#267977] shrink-0">مُقتنى</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#b57913] shrink-0 tabular-nums">
                            {!affordable && <Lock className="w-3 h-3 text-[#8a9496]" />}
                            <Star className="w-3 h-3 fill-[#e8b038] text-[#d0961e]" />
                            <span>{outfit.cost}</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#5b6d73] truncate">{outfit.styleLabel}</p>

                      <div className="pt-1 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(outfit.id);
                            handlePrimaryAction(outfit);
                          }}
                          disabled={!owned && !affordable}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            equipped
                              ? 'bg-[#e7f5ee] text-[#195a38] cursor-default'
                              : owned
                                ? 'bg-[#e6f2f1] text-[#185c5b] hover:bg-[#d3eae7] cursor-pointer'
                                : affordable
                                  ? 'bg-[#d98829] text-white hover:bg-[#be741e] cursor-pointer'
                                  : 'bg-[#e7e1d3] text-[#838d90] cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'ترتديه الآن'
                            : owned
                              ? 'اختيار وارتداء'
                              : affordable
                                ? `شراء (${outfit.cost} نجوم)`
                                : `يحتاج ${outfit.cost} نجوم`}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
