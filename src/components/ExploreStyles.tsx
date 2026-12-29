import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DESIGN_STYLES, ROOM_TYPES } from '../data/catalog';
import type { DesignStyleId, RoomType, StyleCatalogItem } from '../types/spacecraft';
import { SafeImage } from './SafeImage';

interface ExploreStylesProps {
  onUseStyle: (style: DesignStyleId) => void;
}

function MaterialBoardCard({ style }: { style: StyleCatalogItem }) {
  return (
    <div className="w-full h-full flex flex-col justify-between p-7 bg-[#EAE4D9]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#6E716A]">Material study</span>
        <span className="text-xs text-[#6E716A] tabular-nums">{style.palette.length} tones</span>
      </div>
      <div className="grid grid-cols-4 gap-3 my-6 flex-1 min-h-[120px]">
        {style.palette.map((c) => (
          <div key={c.hex} className="flex flex-col">
            <div
              className="flex-1 w-full ring-1 ring-inset ring-[#20221F]/8"
              style={{ backgroundColor: c.hex }}
            />
            <span className="text-[11px] font-mono text-[#6E716A] mt-2 tabular-nums">
              {c.hex.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
      <div className="border-t border-[#D6CCBC] pt-3">
        <p className="text-xs text-[#4B4F48] truncate">{style.materials.slice(0, 3).join(' · ')}</p>
      </div>
    </div>
  );
}

export function ExploreStyles({ onUseStyle }: ExploreStylesProps) {
  const [selectedStyle, setSelectedStyle] = useState<'All' | DesignStyleId>('All');
  const [selectedRoom, setSelectedRoom] = useState<'All' | RoomType>('All');

  const filteredStyles = useMemo(() => {
    return DESIGN_STYLES.filter((item) => {
      const matchesStyle = selectedStyle === 'All' || item.id === selectedStyle;
      const matchesRoom =
        selectedRoom === 'All' || item.roomCategories.includes(selectedRoom as RoomType);
      return matchesStyle && matchesRoom;
    });
  }, [selectedStyle, selectedRoom]);

  return (
    <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-12 md:py-16">
      <div className="max-w-2xl mb-12">
        <p className="text-[13px] font-medium text-[#747D64] mb-2">Inspiration Archive</p>
        <h1 className="font-editorial font-normal text-4xl md:text-5xl tracking-[-0.02em] text-[#20221F] mb-4">
          Explore Design Styles
        </h1>
        <p className="text-[15.5px] text-[#4B4F48] leading-[1.68]">
          Curated architectural languages, signature colour harmonies, and foundational materials.
          Select any direction to launch the Design Studio pre-configured.
        </p>
      </div>

      {/* Minimal Editorial Underline Filter Rows */}
      <div className="border-y border-[#DDD3C4] py-5 mb-14 space-y-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="text-xs font-medium text-[#6E716A] w-14 shrink-0">Style</span>
          <button
            type="button"
            onClick={() => setSelectedStyle('All')}
            className={`py-1 text-[13px] border-b transition-colors whitespace-nowrap cursor-pointer ${
              selectedStyle === 'All'
                ? 'border-[#20221F] text-[#20221F] font-medium'
                : 'border-transparent text-[#6E716A] hover:text-[#20221F]'
            }`}
          >
            All
          </button>
          {DESIGN_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setSelectedStyle(style.id)}
              className={`py-1 text-[13px] border-b transition-colors whitespace-nowrap cursor-pointer ${
                selectedStyle === style.id
                  ? 'border-[#20221F] text-[#20221F] font-medium'
                  : 'border-transparent text-[#6E716A] hover:text-[#20221F]'
              }`}
            >
              {style.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-[#DDD3C4]/60">
          <span className="text-xs font-medium text-[#6E716A] w-14 shrink-0">Room</span>
          <button
            type="button"
            onClick={() => setSelectedRoom('All')}
            className={`py-1 text-[13px] border-b transition-colors whitespace-nowrap cursor-pointer ${
              selectedRoom === 'All'
                ? 'border-[#747D64] text-[#20221F] font-medium'
                : 'border-transparent text-[#6E716A] hover:text-[#20221F]'
            }`}
          >
            All Rooms
          </button>
          {ROOM_TYPES.map((room) => (
            <button
              key={room}
              type="button"
              onClick={() => setSelectedRoom(room)}
              className={`py-1 text-[13px] border-b transition-colors whitespace-nowrap cursor-pointer ${
                selectedRoom === room
                  ? 'border-[#747D64] text-[#20221F] font-medium'
                  : 'border-transparent text-[#6E716A] hover:text-[#20221F]'
              }`}
            >
              {room}
            </button>
          ))}
        </div>
      </div>

      {filteredStyles.length === 0 ? (
        <div className="py-20 text-center bg-[#F0ECE3]">
          <p className="font-editorial font-normal text-2xl text-[#20221F] mb-2">
            No matching styles
          </p>
          <p className="text-sm text-[#4B4F48] mb-6">
            Clear your selection to view all ten interior design directions.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedStyle('All');
              setSelectedRoom('All');
            }}
            className="px-6 py-2.5 bg-[#20221F] text-[#F7F5F0] text-[13px] font-medium cursor-pointer"
          >
            Show All Styles
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
          {filteredStyles.map((style) => (
            <article key={style.id} className="flex flex-col border-b border-[#DDD3C4] pb-10">
              <div className="aspect-[4/3] w-full overflow-hidden mb-6 bg-[#EAE4D9]">
                {style.hasDedicatedPhoto ? (
                  <SafeImage
                    src={style.image}
                    alt={`${style.name} interior architecture`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <MaterialBoardCard style={style} />
                )}
              </div>

              <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="font-editorial font-normal text-[30px] text-[#20221F]">
                  {style.name}
                </h2>
                <span className="text-xs text-[#747D64] font-medium whitespace-nowrap tabular-nums">
                  {style.budgetRange}
                </span>
              </div>

              <p className="text-xs text-[#6E716A] mb-3">{style.roomCategories.join(' · ')}</p>

              <p className="text-[14.5px] leading-[1.68] text-[#4B4F48] mb-6">{style.description}</p>

              {/* Signature Palette */}
              <div className="mb-6">
                <p className="text-xs font-medium text-[#20221F] mb-3">Signature palette</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {style.palette.map((swatch) => (
                    <div key={swatch.hex} className="flex items-center gap-2.5">
                      <span
                        className="w-6 h-6 shrink-0 ring-1 ring-inset ring-[#20221F]/10"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#20221F] truncate">{swatch.name}</p>
                        <p className="text-[11px] font-mono text-[#6E716A] tabular-nums">
                          {swatch.hex}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-7">
                <p className="text-xs font-medium text-[#20221F] mb-1.5">Recommended materials</p>
                <p className="text-[13.5px] text-[#4B4F48]">{style.materials.join(' · ')}</p>
              </div>

              <div className="mt-auto">
                <button
                  type="button"
                  onClick={() => onUseStyle(style.id)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#20221F] text-[#F7F5F0] text-[13px] font-medium hover:bg-[#5B634E] transition-colors cursor-pointer"
                >
                  Use This Style
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
