import { useCallback, useEffect, useState } from 'react';
import { STAGES } from './data/stages';
import { VIRTUAL_GIFTS } from './data/rewards';
import { DEFAULT_OUTFIT_ID } from './data/outfits';
import { GameProgress } from './types/game';
import { GameShell } from './components/GameShell';

const STORAGE_KEY = 'noor_islamic_game_progress_v1';

const DEFAULT_PROGRESS: GameProgress = {
  completedStageIds: [],
  stageStars: {},
  bonusStars: 0,
  spentStars: 0,
  collectedDeedIds: [],
  completedBehaviorIds: [],
  earnedBadges: [],
  unlockedGiftIds: [],
  ownedOutfitIds: [DEFAULT_OUTFIT_ID],
  equippedOutfitId: DEFAULT_OUTFIT_ID,
};

function loadProgress(): GameProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    const ownedOutfitIds = Array.isArray(parsed.ownedOutfitIds)
      ? Array.from(new Set([DEFAULT_OUTFIT_ID, ...parsed.ownedOutfitIds]))
      : [DEFAULT_OUTFIT_ID];
    const equippedOutfitId =
      typeof parsed.equippedOutfitId === 'string' && ownedOutfitIds.includes(parsed.equippedOutfitId)
        ? parsed.equippedOutfitId
        : DEFAULT_OUTFIT_ID;

    return {
      completedStageIds: Array.isArray(parsed.completedStageIds) ? parsed.completedStageIds : [],
      stageStars: parsed.stageStars && typeof parsed.stageStars === 'object' ? parsed.stageStars : {},
      bonusStars: typeof parsed.bonusStars === 'number' ? parsed.bonusStars : 0,
      spentStars: typeof parsed.spentStars === 'number' ? Math.max(0, parsed.spentStars) : 0,
      collectedDeedIds: Array.isArray(parsed.collectedDeedIds) ? parsed.collectedDeedIds : [],
      completedBehaviorIds: Array.isArray(parsed.completedBehaviorIds) ? parsed.completedBehaviorIds : [],
      earnedBadges: Array.isArray(parsed.earnedBadges) ? parsed.earnedBadges : [],
      unlockedGiftIds: Array.isArray(parsed.unlockedGiftIds) ? parsed.unlockedGiftIds : [],
      ownedOutfitIds,
      equippedOutfitId,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function evaluateUnlockedGifts(state: GameProgress): string[] {
  const next = new Set(state.unlockedGiftIds);

  if (state.bonusStars >= 1) next.add('gift-first-star');
  if (state.completedStageIds.includes('home-wudu-salah')) next.add('gift-wudu-prayer');
  if (state.completedBehaviorIds.includes('behavior-sara-help')) next.add('gift-helping-sara');
  if (state.completedBehaviorIds.includes('behavior-laila-honesty')) next.add('gift-honesty-laila');
  if (state.collectedDeedIds.length >= 2) next.add('gift-mercy-nature');
  if (
    state.completedStageIds.includes('school-reading') &&
    state.completedStageIds.includes('school-writing')
  ) {
    next.add('gift-reading-book');
  }
  if (state.completedStageIds.includes('home-dining-charity')) next.add('gift-generosity');
  if (state.completedStageIds.includes('home-playroom-games')) next.add('gift-playroom-champion');
  if (state.completedStageIds.includes('home-hadith')) next.add('gift-hadith-lamp');
  if (state.completedStageIds.includes('school-word-puzzles')) next.add('gift-word-master');
  if (STAGES.every((s) => state.completedStageIds.includes(s.id))) next.add('gift-grand-crown');

  return Array.from(next);
}

export default function App() {
  const [progress, setProgress] = useState<GameProgress>(loadProgress);
  const [latestGiftNotice, setLatestGiftNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const applyWithGiftCheck = useCallback((updater: (prev: GameProgress) => GameProgress) => {
    setProgress((prev) => {
      const updated = updater(prev);
      const nextGifts = evaluateUnlockedGifts(updated);
      const newlyUnlocked = nextGifts.filter((id) => !prev.unlockedGiftIds.includes(id));
      if (newlyUnlocked.length > 0) {
        const giftObj = VIRTUAL_GIFTS.find((g) => g.id === newlyUnlocked[0]);
        if (giftObj) {
          setLatestGiftNotice(`هدية افتراضية جديدة: ${giftObj.title}!`);
        }
      }
      return {
        ...updated,
        unlockedGiftIds: nextGifts,
      };
    });
  }, []);

  const handleCompleteStage = useCallback(
    (stageId: string, stars: number) => {
      const stageDef = STAGES.find((s) => s.id === stageId);
      applyWithGiftCheck((prev) => {
        const completedStageIds = prev.completedStageIds.includes(stageId)
          ? prev.completedStageIds
          : [...prev.completedStageIds, stageId];
        const prevStars = prev.stageStars[stageId] ?? 0;
        const stageStars = {
          ...prev.stageStars,
          [stageId]: Math.max(prevStars, stars),
        };
        const badge = stageDef?.badgeName;
        const earnedBadges =
          badge && !prev.earnedBadges.includes(badge) ? [...prev.earnedBadges, badge] : prev.earnedBadges;

        return {
          ...prev,
          completedStageIds,
          stageStars,
          earnedBadges,
        };
      });
    },
    [applyWithGiftCheck]
  );

  const handleEarnBonusStar = useCallback(
    (amount: number) => {
      applyWithGiftCheck((prev) => ({
        ...prev,
        bonusStars: prev.bonusStars + amount,
      }));
    },
    [applyWithGiftCheck]
  );

  const handleCollectDeed = useCallback(
    (deedId: string) => {
      applyWithGiftCheck((prev) => {
        if (prev.collectedDeedIds.includes(deedId)) return prev;
        return {
          ...prev,
          bonusStars: prev.bonusStars + 1,
          collectedDeedIds: [...prev.collectedDeedIds, deedId],
        };
      });
    },
    [applyWithGiftCheck]
  );

  const handleCompleteBehavior = useCallback(
    (behaviorId: string, giftId: string) => {
      applyWithGiftCheck((prev) => {
        if (prev.completedBehaviorIds.includes(behaviorId)) return prev;
        const unlockedGiftIds = prev.unlockedGiftIds.includes(giftId)
          ? prev.unlockedGiftIds
          : [...prev.unlockedGiftIds, giftId];
        return {
          ...prev,
          bonusStars: prev.bonusStars + 2,
          completedBehaviorIds: [...prev.completedBehaviorIds, behaviorId],
          unlockedGiftIds,
        };
      });
    },
    [applyWithGiftCheck]
  );

  const handleBuyOutfit = useCallback((outfitId: string, cost: number) => {
    setProgress((prev) => {
      if (prev.ownedOutfitIds.includes(outfitId)) return prev;
      const earnedStars =
        Object.values(prev.stageStars).reduce((sum, s) => sum + s, 0) + prev.bonusStars;
      const availableStars = Math.max(0, earnedStars - prev.spentStars);
      if (availableStars < cost) return prev;
      return {
        ...prev,
        spentStars: prev.spentStars + cost,
        ownedOutfitIds: [...prev.ownedOutfitIds, outfitId],
        equippedOutfitId: outfitId,
      };
    });
  }, []);

  const handleEquipOutfit = useCallback((outfitId: string) => {
    setProgress((prev) => {
      if (!prev.ownedOutfitIds.includes(outfitId)) return prev;
      return {
        ...prev,
        equippedOutfitId: outfitId,
      };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    setLatestGiftNotice(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return (
    <GameShell
      progress={progress}
      latestGiftNotice={latestGiftNotice}
      onDismissGiftNotice={() => setLatestGiftNotice(null)}
      onCompleteStage={handleCompleteStage}
      onEarnBonusStar={handleEarnBonusStar}
      onCollectDeed={handleCollectDeed}
      onCompleteBehavior={handleCompleteBehavior}
      onBuyOutfit={handleBuyOutfit}
      onEquipOutfit={handleEquipOutfit}
      onResetProgress={handleResetProgress}
    />
  );
}
