import React from 'react';
import { Award, CheckCircle2, MapPin, Star, X } from 'lucide-react';
import { STAGES, WORLD_COLLECTIBLES, ZONE_LABELS } from '../data/stages';
import { GameProgress } from '../types/game';

interface AchievementsModalProps {
  progress: GameProgress;
  onClose: () => void;
  onJumpToStage: (stageId: string) => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  progress,
  onClose,
  onJumpToStage,
}) => {
  const totalStars = Object.values(progress.stageStars).reduce((sum, s) => sum + s, 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#10242a]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-modal-title"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#fcf9f2] border border-[#dfd6c3] shadow-2xl overflow-hidden text-[#1d2d33]">
        <div className="flex items-center justify-between border-b border-[#ebe3d3] bg-[#f5efe2] px-6 py-4">
          <div>
            <h2 id="journal-modal-title" className="text-xl font-bold text-[#153e3d] font-display">
              دفتر القيم والمراحل
            </h2>
            <p className="text-xs text-[#54666b] tabular-nums">
              النجوم المكتسبة: {totalStars} / {STAGES.length * 3} · الأفعال الطيبة: {progress.collectedDeedIds.length} /{' '}
              {WORLD_COLLECTIBLES.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الدفتر"
            className="rounded-lg p-2 text-[#4c5e64] hover:bg-[#e8decb] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[76vh] overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {STAGES.map((stage) => {
              const done = progress.completedStageIds.includes(stage.id);
              const stars = progress.stageStars[stage.id] ?? 0;
              return (
                <div
                  key={stage.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    done ? 'bg-[#f1f9f6] border-[#bfe0d3]' : 'bg-white border-[#e5dcc9]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#54666b]">
                      <span>
                        المرحلة {stage.order} · {ZONE_LABELS[stage.zone]}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= stars ? 'fill-[#e8b038] text-[#d0961e]' : 'text-[#d8d1c4]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-[#153e3d] font-display flex items-center gap-1.5">
                      {done && <CheckCircle2 className="w-4 h-4 text-[#267977] shrink-0" />}
                      <span>{stage.title}</span>
                    </h3>
                    <p className="text-xs text-[#516268]">{stage.subtitle}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e8e2d5]">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#185c5b]">
                      <Award className="w-3.5 h-3.5" />
                      <span>{stage.badgeName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToStage(stage.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#267977] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>انتقال</span>
                    </button>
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
