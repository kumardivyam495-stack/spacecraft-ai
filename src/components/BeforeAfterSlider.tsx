import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  aspectClass?: string;
}

export function BeforeAfterSlider({
  beforeImage,
  afterImage,
  beforeLabel = 'Original',
  afterLabel = 'Redesigned',
  aspectClass = 'aspect-[4/3]',
}: BeforeAfterSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(52);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  return (
    <div className="select-none">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full ${aspectClass} overflow-hidden bg-[#EAE4D9] cursor-ew-resize touch-none`}
      >
        {/* Redesigned (After) full layer */}
        <SafeImage
          src={afterImage}
          alt={`${afterLabel} room`}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Original (Before) clipped layer */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <SafeImage
            src={beforeImage}
            alt={`${beforeLabel} room`}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        </div>

        {/* Subtle bottom corner scrim labels leaving ceilings and window lines clear */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#181916]/55 to-transparent" />
        <div className="pointer-events-none absolute bottom-4 left-4 text-[#F7F5F0] text-xs font-medium tracking-[0.02em]">
          {beforeLabel}
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 text-[#F7F5F0] text-xs font-medium tracking-[0.02em]">
          {afterLabel}
        </div>

        {/* Hairline vertical divider */}
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-[#F7F5F0]/85"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-[#F7F5F0] text-[#20221F] flex items-center justify-center shadow-sm ring-1 ring-[#20221F]/10">
            <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Accessible keyboard slider control */}
      <div className="mt-3.5 flex items-center justify-between gap-4">
        <span className="text-xs text-[#6E716A] whitespace-nowrap">Drag to compare</span>
        <input
          type="range"
          min={4}
          max={96}
          value={Math.round(position)}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Compare original and redesigned room"
          className="sc-range flex-1 max-w-xs"
        />
        <span className="text-xs text-[#6E716A] tabular-nums whitespace-nowrap">
          {Math.round(position)}%
        </span>
      </div>
    </div>
  );
}
