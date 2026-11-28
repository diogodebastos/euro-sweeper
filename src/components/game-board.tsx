
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { Board } from '@/lib/game';
import Tile from '@/components/tile';
import { Skeleton } from '@/components/ui/skeleton';
import { countries } from '@/lib/countries';
import { cn } from '@/lib/utils';

interface GameBoardProps {
  board: Board;
  onTileClick: (row: number, col: number) => void;
  isClassicMode: boolean;
  // Colour for a cleared tile, such as its country's flag.
  cellColor?: (row: number, col: number) => string | undefined;
  // Tooltip for a tile, such as the country it belongs to.
  cellTitle?: (row: number, col: number) => string | undefined;
  compact?: boolean;
}

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

const PortugalSkeleton = () => {
  const portugalShape = countries.portugal.shape;
  const rows = portugalShape.length;
  const cols = portugalShape[0].length;
  const gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

  return (
    <div className="p-2 md:p-4 bg-card rounded-lg shadow-lg border w-full overflow-auto">
      <div 
        className="grid gap-1 mx-auto"
        style={{ 
          gridTemplateColumns,
          maxWidth: `${cols * 2.5}rem`,
        }}
      >
        {portugalShape.map((row, rowIndex) =>
          row.map((cell, colIndex) =>
            cell === 1 ? (
              <Skeleton key={`${rowIndex}-${colIndex}`} className="aspect-square rounded-sm bg-tile-hidden" />
            ) : (
              <div key={`${rowIndex}-${colIndex}`} className="aspect-square invisible" />
            )
          )
        )}
      </div>
    </div>
  );
};


export default function GameBoard({ board, onTileClick, isClassicMode, cellColor, cellTitle, compact }: GameBoardProps) {
  // Tiles get one stable click handler that always calls the latest onTileClick.
  const onTileClickRef = useRef(onTileClick);
  onTileClickRef.current = onTileClick;
  const handleTileClick = useCallback((row: number, col: number) => onTileClickRef.current(row, col), []);

  // The page itself doesn't zoom (see the viewport in layout.tsx); the board
  // does, with a pinch on touch screens or ctrl + wheel (trackpad pinch).
  // Zoom is set on the element directly so a pinch doesn't re-render every tile.
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(1);
  const hasBoard = board.length > 0;

  useLayoutEffect(() => {
    if (gridRef.current) gridRef.current.style.zoom = String(zoomRef.current);
  });

  useEffect(() => {
    const scroller = scrollRef.current;
    const grid = gridRef.current;
    if (!scroller || !grid) return;

    // Zoom to `next`, keeping the board point under (x, y) under it.
    const zoomAt = (next: number, x: number, y: number, from = zoomRef.current, anchor?: { x: number; y: number }) => {
      const rect = grid.getBoundingClientRect();
      const point = anchor ?? { x: (x - rect.left) / from, y: (y - rect.top) / from };
      zoomRef.current = clampZoom(next);
      grid.style.zoom = String(zoomRef.current);
      const moved = grid.getBoundingClientRect();
      scroller.scrollLeft += moved.left + point.x * zoomRef.current - x;
      scroller.scrollTop += moved.top + point.y * zoomRef.current - y;
    };

    let pinch: { distance: number; zoom: number; point: { x: number; y: number } } | null = null;
    const touchInfo = (e: TouchEvent) => {
      const [a, b] = [e.touches[0], e.touches[1]];
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const { distance, x, y } = touchInfo(e);
      const rect = grid.getBoundingClientRect();
      pinch = {
        distance,
        zoom: zoomRef.current,
        point: { x: (x - rect.left) / zoomRef.current, y: (y - rect.top) / zoomRef.current },
      };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const { distance, x, y } = touchInfo(e);
      zoomAt(pinch.zoom * (distance / pinch.distance), x, y, pinch.zoom, pinch.point);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomAt(zoomRef.current * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
    };

    scroller.addEventListener('touchstart', onTouchStart, { passive: true });
    scroller.addEventListener('touchmove', onTouchMove, { passive: false });
    scroller.addEventListener('touchend', onTouchEnd);
    scroller.addEventListener('touchcancel', onTouchEnd);
    scroller.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      scroller.removeEventListener('touchstart', onTouchStart);
      scroller.removeEventListener('touchmove', onTouchMove);
      scroller.removeEventListener('touchend', onTouchEnd);
      scroller.removeEventListener('touchcancel', onTouchEnd);
      scroller.removeEventListener('wheel', onWheel);
    };
  }, [hasBoard]);

  if (!hasBoard) {
    return <PortugalSkeleton />;
  }

  const gridTemplateColumns = `repeat(${board[0].length}, minmax(0, 1fr))`;

  return (
    <div
      ref={scrollRef}
      className={cn(
        "p-2 md:p-4 bg-card rounded-lg shadow-lg border w-full overflow-auto overscroll-contain flex-grow min-h-0",
        isClassicMode && "game-board-classic"
        )}
      style={{ touchAction: 'pan-x pan-y' }}
    >
      <div
        ref={gridRef}
        className="grid gap-px m-auto"
        style={{
          gridTemplateColumns,
          width: 'max-content',
        }}
      >
        {board.map((row, rowIndex) =>
          row.map((tile, colIndex) => (
            <Tile
              key={`${rowIndex}-${colIndex}`}
              {...tile}
              row={rowIndex}
              col={colIndex}
              onClick={handleTileClick}
              isClassicMode={isClassicMode}
              flagColor={cellColor?.(rowIndex, colIndex)}
              title={cellTitle?.(rowIndex, colIndex)}
              compact={compact}
            />
          ))
        )}
      </div>
    </div>
  );
}
