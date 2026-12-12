import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Gift,
  Pause,
  Play,
  RotateCcw,
  Shirt,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BEHAVIOR_ENCOUNTERS, STAGES, WORLD_COLLECTIBLES, ZONE_LABELS } from '../data/stages';
import { VIRTUAL_GIFTS } from '../data/rewards';
import { getOutfitById } from '../data/outfits';
import {
  BehaviorEncounter,
  GameProgress,
  GameScreen,
  NearbyInteraction,
  StageDefinition,
  ZoneId,
} from '../types/game';
import { WorldEngine } from '../game/WorldEngine';
import { soundEngine } from '../audio/soundEngine';
import { StageModal } from './StageModal';
import { AchievementsModal } from './AchievementsModal';
import { BehaviorModal } from './BehaviorModal';
import { GiftBoxModal } from './GiftBoxModal';
import { WardrobeModal } from './WardrobeModal';
import { CelebrationOverlay, CelebrationPayload } from './CelebrationOverlay';

interface GameShellProps {
  progress: GameProgress;
  latestGiftNotice: string | null;
  onDismissGiftNotice: () => void;
  onCompleteStage: (stageId: string, stars: number) => void;
  onEarnBonusStar: (amount: number, reason: string) => void;
  onCollectDeed: (deedId: string) => void;
  onCompleteBehavior: (behaviorId: string, giftId: string) => void;
  onBuyOutfit: (outfitId: string, cost: number) => void;
  onEquipOutfit: (outfitId: string) => void;
  onResetProgress: () => void;
}

export const GameShell: React.FC<GameShellProps> = ({
  progress,
  latestGiftNotice,
  onDismissGiftNotice,
  onCompleteStage,
  onEarnBonusStar,
  onCollectDeed,
  onCompleteBehavior,
  onBuyOutfit,
  onEquipOutfit,
  onResetProgress,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WorldEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('title');
  const [currentZone, setCurrentZone] = useState<ZoneId>('home');
  const [nearby, setNearby] = useState<NearbyInteraction | null>(null);
  const [activeStage, setActiveStage] = useState<StageDefinition | null>(null);
  const [activeBehavior, setActiveBehavior] = useState<BehaviorEncounter | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [giftBoxOpen, setGiftBoxOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [deedToast, setDeedToast] = useState<string | null>(null);
  const [victoryShownOnce, setVictoryShownOnce] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [celebrationEvent, setCelebrationEvent] = useState<CelebrationPayload | null>(null);
  const celebrationIdRef = useRef(0);

  const triggerOverlayCelebration = useCallback((kind: CelebrationPayload['kind'], title: string) => {
    celebrationIdRef.current += 1;
    setCelebrationEvent({ id: celebrationIdRef.current, kind, title });
  }, []);

  const totalStars = useMemo(
    () =>
      Object.values(progress.stageStars).reduce((sum, s) => sum + s, 0) + progress.bonusStars,
    [progress.stageStars, progress.bonusStars]
  );

  const availableStars = useMemo(
    () => Math.max(0, totalStars - progress.spentStars),
    [totalStars, progress.spentStars]
  );

  const equippedOutfit = useMemo(
    () => getOutfitById(progress.equippedOutfitId),
    [progress.equippedOutfitId]
  );

  const nextPendingStage = useMemo(
    () => STAGES.find((s) => !progress.completedStageIds.includes(s.id)) ?? null,
    [progress.completedStageIds]
  );

  const callbacksRef = useRef({
    onZoneChange: (zone: ZoneId) => setCurrentZone(zone),
    onNearbyChange: (item: NearbyInteraction | null) => setNearby(item),
    onInteract: (_item: NearbyInteraction) => {},
    onTogglePause: () => {},
    onContextLost: () => setContextLost(true),
  });

  callbacksRef.current.onInteract = (item: NearbyInteraction) => {
    if (item.kind === 'stage') {
      const found = STAGES.find((s) => s.id === item.id);
      if (found) {
        soundEngine.playTap();
        setActiveStage(found);
      }
    } else if (item.kind === 'behavior') {
      const enc = BEHAVIOR_ENCOUNTERS.find((b) => b.id === item.id);
      if (enc) {
        soundEngine.playTap();
        setActiveBehavior(enc);
      }
    } else if (item.kind === 'deed') {
      const deed = WORLD_COLLECTIBLES.find((d) => d.id === item.id);
      if (deed) {
        soundEngine.playCollect();
        onCollectDeed(deed.id);
        engineRef.current?.triggerCelebration(true);
        triggerOverlayCelebration('star', 'أحسنتِ يا لين! +١ نجمة عملٍ طيب');
        setDeedToast(`${deed.deedMessage} (+١ نجمة)`);
      }
    }
  };

  callbacksRef.current.onTogglePause = () => {
    setScreen((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  };

  useEffect(() => {
    if (!deedToast) return;
    const timer = window.setTimeout(() => setDeedToast(null), 4000);
    return () => clearTimeout(timer);
  }, [deedToast]);

  useEffect(() => {
    if (!celebrationEvent) return;
    const timer = window.setTimeout(() => setCelebrationEvent(null), 1650);
    return () => clearTimeout(timer);
  }, [celebrationEvent]);

  useEffect(() => {
    if (!latestGiftNotice) return;
    triggerOverlayCelebration('gift', latestGiftNotice);
    const timer = window.setTimeout(() => onDismissGiftNotice(), 5000);
    return () => clearTimeout(timer);
  }, [latestGiftNotice, onDismissGiftNotice, triggerOverlayCelebration]);

  // Mount Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new WorldEngine(mount, {
      onZoneChange: (z) => callbacksRef.current.onZoneChange(z),
      onNearbyChange: (n) => callbacksRef.current.onNearbyChange(n),
      onInteract: (n) => callbacksRef.current.onInteract(n),
      onTogglePause: () => callbacksRef.current.onTogglePause(),
      onContextLost: () => callbacksRef.current.onContextLost(),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync progress, outfit & modal/screen state into engine
  useEffect(() => {
    engineRef.current?.syncProgress(
      progress.completedStageIds,
      progress.collectedDeedIds,
      progress.completedBehaviorIds
    );
  }, [progress.completedStageIds, progress.collectedDeedIds, progress.completedBehaviorIds]);

  useEffect(() => {
    engineRef.current?.applyOutfit(equippedOutfit);
  }, [equippedOutfit]);

  useEffect(() => {
    engineRef.current?.setScreenMode(screen);
  }, [screen]);

  useEffect(() => {
    engineRef.current?.setModalOpen(
      Boolean(activeStage) || Boolean(activeBehavior) || journalOpen || giftBoxOpen || wardrobeOpen
    );
  }, [activeStage, activeBehavior, journalOpen, giftBoxOpen, wardrobeOpen]);

  // Title screen keyboard start shortcut (Enter / Space)
  useEffect(() => {
    if (screen !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        soundEngine.playTap();
        setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleCompleteStage = useCallback(
    (stageId: string, stars: number) => {
      onCompleteStage(stageId, stars);
      engineRef.current?.triggerCelebration(true);
      triggerOverlayCelebration('stage', `رائعة يا لين! +${stars} نجوم لإتمام المرحلة`);
    },
    [onCompleteStage, triggerOverlayCelebration]
  );

  const handleCloseStage = () => {
    setActiveStage(null);
    // Check if all stages are now completed and show Victory celebration once
    if (
      !victoryShownOnce &&
      STAGES.every((s) => progress.completedStageIds.includes(s.id))
    ) {
      setVictoryShownOnce(true);
      setScreen('victory');
      soundEngine.playVictoryFanfare();
      engineRef.current?.triggerCelebration(true);
    }
  };

  const handleSyncBlackboard = useCallback((title: string, word: string, drawingDataUrl?: string) => {
    engineRef.current?.updateBlackboard(title, word, drawingDataUrl);
  }, []);

  const handleZoneTeleport = (zone: ZoneId) => {
    soundEngine.playTap();
    engineRef.current?.teleportToZone(zone);
  };

  const handleJumpToStage = (stageId: string) => {
    soundEngine.playTap();
    setJournalOpen(false);
    setScreen('playing');
    engineRef.current?.teleportNearStage(stageId);
  };

  const bindDPadPress = (x: number, y: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      engineRef.current?.setVirtualInput(x, y);
    },
    onPointerUp: () => engineRef.current?.setVirtualInput(0, 0),
    onPointerLeave: () => engineRef.current?.setVirtualInput(0, 0),
    onPointerCancel: () => engineRef.current?.setVirtualInput(0, 0),
  });

  const hasSavedProgress = progress.completedStageIds.length > 0 || progress.collectedDeedIds.length > 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#dff1f8]">
      {/* Isolated 3D WebGL Mount Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* WebGL Context Lost Graceful Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#f6f1e6] p-6 text-center">
          <div className="max-w-md rounded-2xl bg-white border border-[#dfd5c1] p-6 space-y-4 shadow-lg">
            <h2 className="text-xl font-bold text-[#153e3d] font-display">تعذّر عرض المشهد ثلاثي الأبعاد</h2>
            <p className="text-sm text-[#4e5f65]">
              توقفت بطاقة الرسوميات مؤقتاً. يمكنك إعادة تحميل الصفحة لمتابعة اللعب.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#267977] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              إعادة التحميل
            </button>
          </div>
        </div>
      )}

      {/* ==================== TITLE SCREEN ==================== */}
      {screen === 'title' && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
          <div className="max-w-lg rounded-2xl bg-[#fcf9f2]/92 border border-[#e3dac7] p-7 shadow-xl pointer-events-auto space-y-5">
            {/* Bespoke SVG Emblem & Title Lockup */}
            <div className="flex items-center gap-4">
              <svg
                width="60"
                height="60"
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="4" y="4" width="56" height="56" rx="16" fill="#185c5b" />
                <path
                  d="M32 13L36.2 23.6L47.5 24.4L38.8 31.7L41.6 42.7L32 36.7L22.4 42.7L25.2 31.7L16.5 24.4L27.8 23.6L32 13Z"
                  fill="#F2B738"
                />
                <circle cx="32" cy="30" r="6" fill="#FCF9F2" />
              </svg>
              <div>
                <p className="text-xs font-semibold text-[#267977]">
                  مغامرة ثلاثية الأبعاد · ٤ غرف بالبيت والحديقة ومدرسة تاليا
                </p>
                <h1 className="text-3xl md:text-4xl font-extrabold text-[#153e3d] font-display">
                  حكاية لين
                </h1>
              </div>
            </div>

            <p className="text-sm md:text-base leading-relaxed text-[#3d4f55]">
              رافقي لين في يومٍ مشرقٍ بين البيت والحديقة ومدرسة تاليا، لتتعلّم مبادئ الإسلام والأحاديث النبوية والوضوء والصلاة والأخلاق الحميدة والقراءة والكتابة العربية عبر ١٠ مراحل تفاعلية وألغاز وألعاب مسلّية.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen('playing');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#267977] px-6 py-3 text-base font-bold text-white hover:bg-[#1d5e5d] transition-colors shadow-md cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{hasSavedProgress ? 'متابعة المغامرة' : 'ابدئي المغامرة'}</span>
              </button>

              {hasSavedProgress && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onResetProgress();
                    engineRef.current?.teleportToZone('home');
                    setScreen('playing');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6ccba] bg-white px-4 py-3 text-sm font-semibold text-[#3f5056] hover:bg-[#f2ece0] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>رحلة جديدة</span>
                </button>
              )}
            </div>

            <p className="text-xs text-[#64757a] pt-1 border-t border-[#e9e1d1]">
              WASD أو الأسهم للحركة · المسافة أو E للتفاعل · Esc للإيقاف
            </p>
          </div>

          <div />
        </div>
      )}

      {/* ==================== PLAYING HUD (LOW-OCCLUSION, NO BACKDROP-BLUR) ==================== */}
      {screen === 'playing' && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
          {/* Top Perimeter Row */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-Right (RTL Start): Location & Stars & Gifts */}
            <div className="pointer-events-auto rounded-xl bg-[#fcf9f2]/95 border border-[#dfd5c1] px-4 py-2.5 shadow-md space-y-1 max-w-xs sm:max-w-md">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#185c5b]">
                <span>{ZONE_LABELS[currentZone]}</span>
                <span aria-hidden="true">·</span>
                <motion.span
                  key={availableStars}
                  initial={{ scale: 1.28 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="inline-flex items-center gap-1 text-[#b57913] tabular-nums"
                  title={`النجوم المتاحة للشراء: ${availableStars} من إجمالي ${totalStars}`}
                >
                  <Star className="w-3.5 h-3.5 fill-[#e8b038] text-[#d0961e]" />
                  <span>{availableStars} نجمة</span>
                </motion.span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#267977] tabular-nums">
                  <Gift className="w-3.5 h-3.5" />
                  <span>
                    {progress.unlockedGiftIds.length}/{VIRTUAL_GIFTS.length} هدية
                  </span>
                </span>
              </div>
              <p className="text-xs text-[#3e5056] truncate">
                {nextPendingStage
                  ? `الهدف التالي: ${nextPendingStage.title} (${ZONE_LABELS[nextPendingStage.zone]})`
                  : 'أتممتِ جميع المراحل! يمكنكِ الاستكشاف بحرّية'}
              </p>
            </div>

            {/* Top-Left (RTL End): Utility Actions */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setWardrobeOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#fcf9f2]/95 border border-[#dfd5c1] px-3.5 py-2.5 text-xs font-bold text-[#153e3d] hover:bg-[#f2ebdc] transition-colors shadow-md cursor-pointer whitespace-nowrap"
              >
                <Shirt className="w-4 h-4 text-[#267977]" />
                <span className="hidden sm:inline">الأزياء</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setGiftBoxOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#fcf9f2]/95 border border-[#dfd5c1] px-3.5 py-2.5 text-xs font-bold text-[#153e3d] hover:bg-[#f2ebdc] transition-colors shadow-md cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4 text-[#d98829]" />
                <span className="hidden sm:inline">الهدايا</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setJournalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#fcf9f2]/95 border border-[#dfd5c1] px-3.5 py-2.5 text-xs font-bold text-[#153e3d] hover:bg-[#f2ebdc] transition-colors shadow-md cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#267977]" />
                <span className="hidden sm:inline">دفتر القيم</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                className="rounded-xl bg-[#fcf9f2]/95 border border-[#dfd5c1] p-2.5 text-[#153e3d] hover:bg-[#f2ebdc] transition-colors shadow-md cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen('paused');
                }}
                aria-label="إيقاف مؤقت"
                className="rounded-xl bg-[#fcf9f2]/95 border border-[#dfd5c1] p-2.5 text-[#153e3d] hover:bg-[#f2ebdc] transition-colors shadow-md cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center-bottom dynamic notifications & Collapsible Bottom Dock */}
          <div className="flex flex-col items-center gap-2.5">
            {latestGiftNotice && (
              <div className="rounded-xl bg-[#d98829] text-white px-4 py-2.5 text-sm font-bold shadow-lg flex items-center gap-2">
                <Gift className="w-4 h-4 shrink-0" />
                <span>{latestGiftNotice}</span>
              </div>
            )}

            {deedToast && (
              <div className="rounded-xl bg-[#185c5b] text-white px-4 py-2.5 text-sm font-semibold shadow-lg flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#f2c85b] shrink-0" />
                <span>{deedToast}</span>
              </div>
            )}

            {nearby && !activeStage && !activeBehavior && !journalOpen && !giftBoxOpen && !wardrobeOpen && (
              <button
                type="button"
                onClick={() => engineRef.current?.triggerNearbyInteraction()}
                className="pointer-events-auto rounded-xl bg-[#d98829] text-white px-5 py-2.5 text-sm font-bold shadow-lg hover:bg-[#c27720] transition-colors cursor-pointer flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {nearby.kind === 'stage'
                    ? `تفاعلي مع: ${nearby.label}`
                    : nearby.kind === 'behavior'
                      ? `تحدّثي مع: ${nearby.label}`
                      : `عملٌ طيب: ${nearby.label}`}
                </span>
                <span className="text-xs opacity-90">(مسافة / E)</span>
              </button>
            )}

            {/* Collapsible Bottom Control Dock */}
            <div className="pointer-events-auto flex flex-col items-center">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="rounded-t-lg bg-[#fcf9f2]/95 border border-b-0 border-[#dfd5c1] px-3 py-1 text-[11px] font-semibold text-[#3f5056] hover:bg-[#f2ebdc] transition-colors flex items-center gap-1 cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{dockCollapsed ? 'إظهار التحكم' : 'إخفاء التحكم'}</span>
              </button>

              {!dockCollapsed && (
                <div className="rounded-2xl bg-[#fcf9f2]/95 border border-[#dfd5c1] px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-center gap-4 max-w-[94vw]">
                  {/* Quick Zone Travel */}
                  <div className="flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-[#267977] hidden sm:block" />
                    {(['home', 'garden', 'school'] as ZoneId[]).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => handleZoneTeleport(z)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          currentZone === z
                            ? 'bg-[#267977] text-white'
                            : 'bg-[#efe9dc] text-[#35474d] hover:bg-[#e3dac7]'
                        }`}
                      >
                        {z === 'home' ? 'البيت' : z === 'garden' ? 'الحديقة' : 'مدرسة تاليا'}
                      </button>
                    ))}
                  </div>

                  {/* Touch / Mouse D-Pad for accessibility */}
                  <div className="flex items-center gap-1" dir="ltr">
                    <button
                      type="button"
                      aria-label="تحرك يساراً"
                      {...bindDPadPress(-1, 0)}
                      className="w-9 h-9 rounded-lg bg-[#efe9dc] text-[#28383d] hover:bg-[#e2d9c5] active:bg-[#267977] active:text-white flex items-center justify-center cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="تحرك للأمام"
                      {...bindDPadPress(0, -1)}
                      className="w-9 h-9 rounded-lg bg-[#efe9dc] text-[#28383d] hover:bg-[#e2d9c5] active:bg-[#267977] active:text-white flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="تحرك للخلف"
                      {...bindDPadPress(0, 1)}
                      className="w-9 h-9 rounded-lg bg-[#efe9dc] text-[#28383d] hover:bg-[#e2d9c5] active:bg-[#267977] active:text-white flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="تحرك يميناً"
                      {...bindDPadPress(1, 0)}
                      className="w-9 h-9 rounded-lg bg-[#efe9dc] text-[#28383d] hover:bg-[#e2d9c5] active:bg-[#267977] active:text-white flex items-center justify-center cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {screen === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#fcf9f2] border border-[#dfd5c1] p-6 shadow-2xl text-center space-y-5">
            <h2 className="text-2xl font-bold text-[#153e3d] font-display">استراحة قصيرة</h2>
            <p className="text-sm text-[#4f6066]">
              أكملتِ حتى الآن {progress.completedStageIds.length} من {STAGES.length} مراحل · {totalStars} نجمة
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen('playing');
                }}
                className="w-full rounded-xl bg-[#267977] py-3 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
              >
                متابعة اللعب
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen('title');
                }}
                className="w-full rounded-xl border border-[#d6ccba] bg-white py-3 text-sm font-semibold text-[#3f5056] hover:bg-[#f2ebdc] transition-colors cursor-pointer"
              >
                العودة للشاشة الرئيسية
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onResetProgress();
                  engineRef.current?.teleportToZone('home');
                  setScreen('playing');
                }}
                className="w-full rounded-xl border border-[#efc2b4] bg-[#fdf1ee] py-2.5 text-xs font-semibold text-[#8a3a24] hover:bg-[#fae2dc] transition-colors cursor-pointer"
              >
                إعادة التقدم من البداية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY MODAL ==================== */}
      {screen === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#fcf9f2] border border-[#ebd18a] p-7 shadow-2xl text-center space-y-5">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-[#fdf3d7] border border-[#ebd18a] flex items-center justify-center text-[#c78516]">
              <Award className="w-11 h-11" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-[#153e3d] font-display">
                مباركٌ يا لين! حصدتِ تاج لين للأخلاق
              </h2>
              <p className="text-sm text-[#4a5c62] leading-relaxed">
                أتممتِ جميع مراحل البيت والحديقة ومدرسة تاليا، وتعلّمتِ مبادئ الإسلام والوضوء والصلاة، والأخلاق الكريمة، والقراءة والكتابة العربية.
              </p>
            </div>
            <div className="rounded-xl bg-[#f3ede0] border border-[#e3d9c6] p-4 flex items-center justify-around text-sm font-bold text-[#153e3d] tabular-nums">
              <div>
                <div className="text-xs font-medium text-[#5a6c72]">مجموع النجوم</div>
                <div>{totalStars} نجمة</div>
              </div>
              <div>
                <div className="text-xs font-medium text-[#5a6c72]">الهدايا الافتراضية</div>
                <div>
                  {progress.unlockedGiftIds.length} / {VIRTUAL_GIFTS.length}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-[#5a6c72]">الأعمال الطيبة</div>
                <div>
                  {progress.collectedDeedIds.length} / {WORLD_COLLECTIBLES.length}
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen('playing');
                }}
                className="flex-1 rounded-xl bg-[#267977] py-3 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
              >
                مواصلة الاستكشاف
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onResetProgress();
                  setVictoryShownOnce(false);
                  engineRef.current?.teleportToZone('home');
                  setScreen('playing');
                }}
                className="flex-1 rounded-xl border border-[#d6ccba] bg-white py-3 text-sm font-semibold text-[#3f5056] hover:bg-[#f2ebdc] transition-colors cursor-pointer"
              >
                اللعب مجدداً
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== INTERACTIVE STAGE MODAL ==================== */}
      {activeStage && (
        <StageModal
          stage={activeStage}
          equippedOutfit={equippedOutfit}
          onClose={handleCloseStage}
          onCompleteStage={handleCompleteStage}
          onEarnBonusStar={(amt, reason) => {
            onEarnBonusStar(amt, reason);
            engineRef.current?.triggerStarSparkle();
            triggerOverlayCelebration('star', reason);
            setDeedToast(reason);
          }}
          onSyncBlackboard={handleSyncBlackboard}
        />
      )}

      {/* ==================== GOOD BEHAVIOR NPC MODAL ==================== */}
      {activeBehavior && (
        <BehaviorModal
          encounter={activeBehavior}
          alreadyCompleted={progress.completedBehaviorIds.includes(activeBehavior.id)}
          onClose={() => setActiveBehavior(null)}
          onCompleteBehavior={(bId, gId) => {
            onCompleteBehavior(bId, gId);
            engineRef.current?.triggerCelebration(true);
            triggerOverlayCelebration('gift', 'أحسنتِ يا لين! +٢ نجمة وهدية افتراضية');
          }}
        />
      )}

      {/* ==================== ACHIEVEMENTS / JOURNAL MODAL ==================== */}
      {journalOpen && (
        <AchievementsModal
          progress={progress}
          onClose={() => setJournalOpen(false)}
          onJumpToStage={handleJumpToStage}
        />
      )}

      {/* ==================== VIRTUAL GIFT BOX MODAL ==================== */}
      {giftBoxOpen && <GiftBoxModal progress={progress} onClose={() => setGiftBoxOpen(false)} />}

      {/* ==================== MODEST WARDROBE CUSTOMIZATION MODAL ==================== */}
      {wardrobeOpen && (
        <WardrobeModal
          progress={progress}
          availableStars={availableStars}
          totalEarnedStars={totalStars}
          onBuyOutfit={(outfitId, cost) => {
            onBuyOutfit(outfitId, cost);
            const bought = getOutfitById(outfitId);
            engineRef.current?.triggerCelebration(true);
            triggerOverlayCelebration('gift', `مبارك! اقتنت لين ${bought.name}`);
            setDeedToast(`ارتدت لين: ${bought.name}!`);
          }}
          onEquipOutfit={(outfitId) => {
            onEquipOutfit(outfitId);
            const chosen = getOutfitById(outfitId);
            engineRef.current?.triggerStarSparkle();
            setDeedToast(`إطلالة جميلة: ${chosen.name}!`);
          }}
          onClose={() => setWardrobeOpen(false)}
        />
      )}

      {/* ==================== NON-BLOCKING CELEBRATION OVERLAY ==================== */}
      <CelebrationOverlay event={celebrationEvent} />
    </div>
  );
};
