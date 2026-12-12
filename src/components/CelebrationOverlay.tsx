import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Sparkles, Star } from 'lucide-react';

export interface CelebrationPayload {
  id: number;
  kind: 'star' | 'stage' | 'gift';
  title: string;
}

interface CelebrationOverlayProps {
  event: CelebrationPayload | null;
}

interface BurstPiece {
  id: number;
  dx: number;
  dy: number;
  rotate: number;
  delay: number;
  size: number;
  color: string;
  isStar: boolean;
}

const COLORS = ['#f2b738', '#267977', '#e68369', '#4ea055', '#5c7fa3', '#f7d154'];

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({ event }) => {
  const prefersReduced = useReducedMotion();

  const pieces = useMemo<BurstPiece[]>(() => {
    if (!event) return [];
    const count = event.kind === 'star' ? 16 : 36;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.18;
      const dist = event.kind === 'star' ? 90 + (i % 5) * 32 : 140 + (i % 7) * 44;
      return {
        id: i,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - (event.kind === 'star' ? 40 : 60),
        rotate: (i % 2 === 0 ? 1 : -1) * (140 + (i % 5) * 55),
        delay: (i % 6) * 0.03,
        size: i % 3 === 0 ? 18 : 13,
        color: COLORS[i % COLORS.length],
        isStar: i % 2 === 0,
      };
    });
  }, [event]);

  return (
    <div className="fixed inset-0 z-50 pointer-events-none overflow-hidden flex items-center justify-center">
      <AnimatePresence>
        {event && (
          <motion.div
            key={event.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="relative flex items-center justify-center"
          >
            {/* Expanding halo ring */}
            {!prefersReduced && (
              <motion.div
                initial={{ scale: 0.4, opacity: 0.8 }}
                animate={{ scale: event.kind === 'star' ? 2.2 : 3.6, opacity: 0 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="absolute w-28 h-28 rounded-full border-4 border-[#f2b738]"
              />
            )}

            {/* Flying stars & ribbons */}
            {!prefersReduced &&
              pieces.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
                  animate={{
                    x: p.dx,
                    y: p.dy,
                    scale: [0.4, 1.25, 0.7],
                    opacity: [1, 1, 0],
                    rotate: p.rotate,
                  }}
                  transition={{
                    duration: event.kind === 'star' ? 0.85 : 1.3,
                    delay: p.delay,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute"
                >
                  {p.isStar ? (
                    <Star
                      style={{ width: p.size, height: p.size, color: p.color, fill: p.color }}
                    />
                  ) : (
                    <span
                      className="block rounded-sm"
                      style={{
                        width: p.size * 0.9,
                        height: p.size * 0.45,
                        backgroundColor: p.color,
                      }}
                    />
                  )}
                </motion.div>
              ))}

            {/* Center joyful celebratory badge for Leen */}
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { scale: 0.65, y: 16, opacity: 0 }}
              animate={prefersReduced ? { opacity: 1 } : { scale: [0.85, 1.06, 1], y: -24, opacity: 1 }}
              exit={{ opacity: 0, y: -44, scale: 0.9 }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
              className="rounded-2xl bg-[#153e3d] border-2 border-[#f2b738] px-5 py-2.5 shadow-xl flex items-center gap-2.5 text-white"
            >
              {event.kind === 'star' ? (
                <Star className="w-5 h-5 fill-[#f2b738] text-[#f2b738] shrink-0" />
              ) : (
                <Sparkles className="w-5 h-5 text-[#f2b738] shrink-0" />
              )}
              <span className="text-sm sm:text-base font-bold font-display whitespace-nowrap">
                {event.title}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
