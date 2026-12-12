import React, { useEffect, useRef, useState } from 'react';
import { Check, Eraser, Sparkles, Volume2 } from 'lucide-react';
import { WritingTarget } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface ArabicWritingPadProps {
  targets: WritingTarget[];
  onSyncBlackboard: (title: string, word: string, drawingDataUrl?: string) => void;
  onCompleteAll: () => void;
}

export const ArabicWritingPad: React.FC<ArabicWritingPadProps> = ({
  targets,
  onSyncBlackboard,
  onCompleteAll,
}) => {
  const [targetIndex, setTargetIndex] = useState(0);
  const [hitMap, setHitMap] = useState<boolean[]>([]);
  const [strokeCount, setStrokeCount] = useState(0);
  const [targetCompleted, setTargetCompleted] = useState(false);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const currentTarget = targets[targetIndex];
  const hitCount = hitMap.filter(Boolean).length;
  const coverageRatio = currentTarget.checkpoints.length > 0 ? hitCount / currentTarget.checkpoints.length : 0;
  const canConfirm = coverageRatio >= 0.65 || (strokeCount >= 2 && coverageRatio >= 0.5);

  useEffect(() => {
    setHitMap(new Array(currentTarget.checkpoints.length).fill(false));
    setStrokeCount(0);
    setTargetCompleted(false);
    const canvas = drawCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    onSyncBlackboard('دَرْسُ الْكِتَابَةِ وَالْخَطِّ', currentTarget.text);
    soundEngine.speakArabic(currentTarget.text);
  }, [targetIndex, currentTarget, onSyncBlackboard]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y, nx: x / canvas.width, ny: y / canvas.height };
  };

  const checkHitPoints = (nx: number, ny: number) => {
    setHitMap((prev) => {
      let changed = false;
      const next = prev.map((alreadyHit, idx) => {
        if (alreadyHit) return true;
        const cp = currentTarget.checkpoints[idx];
        const dist = Math.hypot(nx - cp.x, ny - cp.y);
        if (dist < 0.115) {
          changed = true;
          return true;
        }
        return false;
      });
      return changed ? next : prev;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (targetCompleted) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y, nx, ny } = getLocalCoords(e);
    lastPointRef.current = { x, y };
    checkHitPoints(nx, ny);

    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || targetCompleted) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPointRef.current) return;

    const { x, y, nx, ny } = getLocalCoords(e);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    lastPointRef.current = { x, y };
    checkHitPoints(nx, ny);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    setStrokeCount((s) => s + 1);
  };

  const handleClear = () => {
    soundEngine.playTap();
    const canvas = drawCanvasRef.current;
    if (canvas) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHitMap(new Array(currentTarget.checkpoints.length).fill(false));
    setStrokeCount(0);
    setTargetCompleted(false);
  };

  const handleConfirmTarget = () => {
    if (!canConfirm) {
      soundEngine.playGentleNudge();
      return;
    }
    soundEngine.playSuccess();
    setTargetCompleted(true);
    const dataUrl = drawCanvasRef.current?.toDataURL('image/png');
    onSyncBlackboard('كَتَبَتْ لِينُ بِإِتْقَانٍ:', currentTarget.text, dataUrl);
  };

  const handleNext = () => {
    soundEngine.playTap();
    if (targetIndex < targets.length - 1) {
      setTargetIndex((i) => i + 1);
    } else {
      onCompleteAll();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#185c5b]">{currentTarget.label}</p>
          <p className="text-xs text-[#54666b]">
            كلمة {targetIndex + 1} من {targets.length} · تتبّعي النقاط الذهبية بإصبعك أو الفأرة
          </p>
        </div>
        <button
          type="button"
          onClick={() => soundEngine.speakArabic(currentTarget.text)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#e6f2f1] px-3 py-2 text-xs font-semibold text-[#185c5b] hover:bg-[#d3e8e6] transition-colors cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>استمعي للنطق</span>
        </button>
      </div>

      {/* Blackboard Writing Canvas */}
      <div className="relative mx-auto w-full max-w-[540px] aspect-[16/9] rounded-xl border-4 border-[#9c6639] bg-[#1b4332] overflow-hidden shadow-md">
        {/* Subtle ruled guideline & ghost Arabic text */}
        <svg
          viewBox="0 0 540 304"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          aria-hidden="true"
        >
          <line x1="28" y1="210" x2="512" y2="210" stroke="rgba(249,220,132,0.22)" strokeDasharray="6 6" strokeWidth="2" />
          <text
            x="270"
            y="165"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="rgba(255,255,255,0.16)"
            stroke="rgba(249,220,132,0.45)"
            strokeWidth="2"
            strokeDasharray="6 5"
            style={{ fontFamily: '"Cairo", sans-serif', fontSize: currentTarget.text.length > 2 ? '118px' : '152px', fontWeight: 700 }}
          >
            {currentTarget.text}
          </text>
          {currentTarget.checkpoints.map((cp, idx) => {
            const hit = hitMap[idx];
            return (
              <g key={idx} transform={`translate(${cp.x * 540}, ${cp.y * 304})`}>
                <circle
                  r={hit ? 10 : 12}
                  fill={hit ? '#3eb489' : 'rgba(242,183,56,0.92)'}
                  stroke="#1b4332"
                  strokeWidth="2"
                />
                <text
                  y="1"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#12271e"
                  style={{ fontSize: '11px', fontWeight: 700 }}
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>

        <canvas
          ref={drawCanvasRef}
          width={540}
          height={304}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 w-full h-full touch-none cursor-crosshair"
        />
      </div>

      {/* Progress & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="text-xs font-medium text-[#4a5c62] tabular-nums">
          دقة التتبّع: {Math.round(coverageRatio * 100)}% ({hitCount} / {currentTarget.checkpoints.length} نقاط)
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6cfc2] bg-[#faf7f0] px-3 py-2 text-xs font-semibold text-[#3f4e54] hover:bg-[#efe9dc] transition-colors cursor-pointer"
          >
            <Eraser className="w-4 h-4" />
            <span>مسح اللوح</span>
          </button>

          {!targetCompleted ? (
            <button
              type="button"
              onClick={handleConfirmTarget}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                canConfirm
                  ? 'bg-[#267977] text-white hover:bg-[#1e615f]'
                  : 'bg-[#e3ddd0] text-[#7a8280]'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>اعتماد الكتابة على السبورة</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d98829] px-4 py-2 text-xs font-bold text-white hover:bg-[#be741e] transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{targetIndex < targets.length - 1 ? 'الكلمة التالية' : 'إنهاء درس الكتابة'}</span>
            </button>
          )}
        </div>
      </div>

      {targetCompleted && (
        <div className="rounded-xl bg-[#e7f5ee] border border-[#b9e0cc] px-4 py-3 text-sm font-medium text-[#1b5e3f]">
          ما شاء الله يا لين! ظهرت كتابتكِ لـ «{currentTarget.text}» مباشرةً على سبورة الفصل الثلاثية الأبعاد!
        </div>
      )}
    </div>
  );
};
