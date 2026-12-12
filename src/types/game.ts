export type ZoneId = 'home' | 'garden' | 'school';

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory';

export type ChallengeType =
  | 'moral-quiz'
  | 'order-steps'
  | 'reading'
  | 'writing'
  | 'wudu-salah'
  | 'memory-match'
  | 'word-puzzle'
  | 'hadith-cards';

export interface MoralQuizStep {
  type: 'moral-quiz';
  prompt: string;
  islamicPrinciple: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface OrderStepsStep {
  type: 'order-steps';
  prompt: string;
  islamicPrinciple: string;
  correctOrder: string[];
  items: {
    id: string;
    label: string;
  }[];
}

export interface ReadingStep {
  type: 'reading';
  prompt: string;
  wordWithTashkeel: string;
  syllables: string[];
  meaningHint: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface WritingTarget {
  id: string;
  text: string;
  label: string;
  meaning: string;
  checkpoints: Array<{ x: number; y: number }>;
}

export interface WritingStep {
  type: 'writing';
  prompt: string;
  islamicPrinciple: string;
  targets: WritingTarget[];
}

export interface WuduSalahStepItem {
  id: string;
  title: string;
  instruction: string;
  voiceText: string;
  duaText: string;
  poseId: string;
}

export interface WuduSalahStep {
  type: 'wudu-salah';
  prompt: string;
  islamicPrinciple: string;
  wuduSteps: WuduSalahStepItem[];
  salahSteps: WuduSalahStepItem[];
}

export interface MemoryMatchPair {
  pairId: string;
  cardA: string;
  cardB: string;
  colorHex: string;
}

export interface MemoryMatchStep {
  type: 'memory-match';
  prompt: string;
  islamicPrinciple: string;
  pairs: MemoryMatchPair[];
}

export interface WordPuzzleRound {
  id: string;
  kind: 'unscramble' | 'missing-piece';
  clue: string;
  meaningHint: string;
  targetWord: string;
  targetWithTashkeel: string;
  correctPieces: string[];
  poolPieces: string[];
  sentenceBefore?: string;
  sentenceAfter?: string;
}

export interface WordPuzzleStep {
  type: 'word-puzzle';
  prompt: string;
  islamicPrinciple: string;
  rounds: WordPuzzleRound[];
}

export interface HadithLessonItem {
  id: string;
  title: string;
  hadithText: string;
  narratorSource: string;
  simpleExplanation: string;
  voiceText: string;
  iconKind: 'smile' | 'speech' | 'clean' | 'heart';
  scenarioPrompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface HadithCardsStep {
  type: 'hadith-cards';
  prompt: string;
  islamicPrinciple: string;
  hadiths: HadithLessonItem[];
}

export type StageStep =
  | MoralQuizStep
  | OrderStepsStep
  | ReadingStep
  | WritingStep
  | WuduSalahStep
  | MemoryMatchStep
  | WordPuzzleStep
  | HadithCardsStep;

export interface StageDefinition {
  id: string;
  order: number;
  zone: ZoneId;
  title: string;
  subtitle: string;
  categoryLabel: string;
  badgeName: string;
  lessonSummary: string;
  stationPosition: [number, number, number];
  stationLabel: string;
  steps: StageStep[];
}

export interface WorldCollectible {
  id: string;
  zone: ZoneId;
  title: string;
  deedMessage: string;
  position: [number, number, number];
  kind: 'toy' | 'flower' | 'book';
}

export interface BehaviorEncounter {
  id: string;
  zone: ZoneId;
  npcName: string;
  title: string;
  position: [number, number, number];
  virtueTag: string;
  rewardGiftId: string;
  prompt: string;
  voiceIntro: string;
  options: {
    id: string;
    label: string;
    isGoodBehavior: boolean;
    feedback: string;
  }[];
}

export interface VirtualGift {
  id: string;
  title: string;
  virtue: string;
  description: string;
  unlockHint: string;
  iconKind: 'lantern' | 'prayer-mat' | 'pen' | 'book' | 'heart-bag' | 'bird' | 'crown' | 'star-box';
  accentColor: string;
}

export interface OutfitItem {
  id: string;
  name: string;
  styleLabel: string;
  description: string;
  cost: number;
  dressHex: number;
  dressCss: string;
  hijabHex: number;
  hijabCss: string;
  trimHex: number;
  trimCss: string;
  shoeHex: number;
  shoeCss: string;
  packHex: number;
  packCss: string;
}

export interface GameProgress {
  completedStageIds: string[];
  stageStars: Record<string, number>;
  bonusStars: number;
  spentStars: number;
  collectedDeedIds: string[];
  completedBehaviorIds: string[];
  earnedBadges: string[];
  unlockedGiftIds: string[];
  ownedOutfitIds: string[];
  equippedOutfitId: string;
}

export interface NearbyInteraction {
  kind: 'stage' | 'deed' | 'behavior';
  id: string;
  label: string;
  zone: ZoneId;
  locked?: boolean;
}
