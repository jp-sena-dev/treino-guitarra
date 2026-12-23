"use client";

import { ToggleGroup } from "radix-ui";

/** One choice among a few short ones, side by side. */
export function SegmentedControl<Value extends string>({
  label,
  value,
  options,
  onValueChange,
}: {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onValueChange: (value: Value) => void;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(newValue) => newValue && onValueChange(newValue as Value)}
      // Four or more do not fit side by side on a phone.
      className={`grid rounded-3xl bg-soft p-1 ${options.length > 3 ? "grid-cols-2" : "auto-cols-fr grid-flow-col"}`}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="min-h-12 cursor-pointer rounded-full text-[0.9375rem] font-semibold text-muted data-[state=on]:bg-ink data-[state=on]:text-canvas"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
