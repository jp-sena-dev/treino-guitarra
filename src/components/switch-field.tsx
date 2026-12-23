"use client";

import { Switch } from "radix-ui";
import { useId } from "react";

export function SwitchField({
  label,
  hint,
  isOn,
  onChange,
}: {
  label: string;
  hint?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-h-13 items-center justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer">
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </label>
      <Switch.Root
        id={id}
        checked={isOn}
        onCheckedChange={onChange}
        className="h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-outline bg-surface p-0.5 data-[state=checked]:border-ink data-[state=checked]:bg-ink"
      >
        <Switch.Thumb className="block size-6 rounded-full bg-outline transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-canvas" />
      </Switch.Root>
    </div>
  );
}
