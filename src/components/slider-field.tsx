"use client";

import { Slider } from "radix-ui";
import { useId, type ReactNode } from "react";

export function SliderField({
  label,
  value,
  valueLabel = String(value),
  minimum,
  maximum,
  hint,
  onValueChange,
}: {
  label: string;
  value: number;
  valueLabel?: string;
  minimum: number;
  maximum: number;
  hint?: ReactNode;
  onValueChange: (value: number) => void;
}) {
  const hintId = useId();
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="font-bold tabular-nums">{valueLabel}</span>
      </p>
      <Slider.Root
        value={[value]}
        min={minimum}
        max={maximum}
        onValueChange={([newValue]) => onValueChange(newValue)}
        className="relative flex h-12 cursor-pointer touch-none items-center"
      >
        <Slider.Track className="relative h-2 grow rounded-full bg-line">
          <Slider.Range className="absolute h-full rounded-full bg-ink" />
        </Slider.Track>
        <Slider.Thumb
          aria-label={label}
          aria-valuetext={valueLabel}
          aria-describedby={hint ? hintId : undefined}
          className="block size-7 rounded-full bg-ink shadow-lg"
        />
      </Slider.Root>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
