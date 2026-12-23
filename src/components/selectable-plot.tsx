"use client";

import type { PointerEvent, ReactNode } from "react";

/**
 * Item selection shared by the charts. Touching, dragging or hovering selects;
 * on the keyboard, a hidden slider does the same.
 */
export function SelectablePlot({
  label,
  itemCount,
  selectedIndex,
  selectedDescription,
  className = "",
  onSelect,
  children,
}: {
  label: string;
  itemCount: number;
  selectedIndex: number;
  selectedDescription: string;
  /** Height of the plot. */
  className?: string;
  onSelect: (index: number) => void;
  children: ReactNode;
}) {
  function selectUnderPointer(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * itemCount);
    onSelect(Math.min(Math.max(index, 0), itemCount - 1));
  }

  return (
    <div
      onPointerDown={selectUnderPointer}
      onPointerMove={selectUnderPointer}
      className={`relative cursor-pointer touch-pan-y rounded-sm has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-brand ${className}`}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 min-w-0.5 rounded-sm bg-ink/15"
        style={{
          left: `${(selectedIndex / itemCount) * 100}%`,
          width: `${100 / itemCount}%`,
        }}
      />
      <div aria-hidden className="absolute inset-0">
        {children}
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={selectedDescription}
        min={0}
        max={itemCount - 1}
        value={selectedIndex}
        onChange={(event) => onSelect(Number(event.target.value))}
        className="pointer-events-none absolute inset-0 opacity-0"
      />
    </div>
  );
}
