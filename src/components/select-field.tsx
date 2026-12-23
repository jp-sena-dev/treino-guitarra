"use client";

import { Label, Select } from "radix-ui";
import { useId } from "react";

export function SelectField<Value extends string>({
  label,
  isLabelHidden = false,
  placeholder,
  value,
  options,
  onValueChange,
}: {
  label: string;
  /** Still read by screen readers. */
  isLabelHidden?: boolean;
  /** Shown while value is empty. */
  placeholder?: string;
  value: Value | "";
  options: { value: Value; label: string }[];
  onValueChange: (value: Value) => void;
}) {
  const triggerId = useId();
  return (
    <div className="min-w-0">
      <Label.Root
        htmlFor={triggerId}
        className={isLabelHidden ? "sr-only" : "mb-1.5 block font-semibold"}
      >
        {label}
      </Label.Root>
      <Select.Root
        value={value}
        onValueChange={(newValue) => onValueChange(newValue as Value)}
      >
        <Select.Trigger
          id={triggerId}
          className="flex min-h-13 w-full cursor-pointer items-center justify-between rounded-[0.875rem] border-[1.5px] border-outline bg-surface px-3.5 text-left"
        >
          <span className="min-w-0 truncate">
            <Select.Value placeholder={placeholder} />
          </span>
          <Select.Icon className="text-xs text-muted" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            className="z-60 max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) overflow-hidden rounded-xl border border-line bg-surface shadow-lg"
          >
            <Select.Viewport className="p-1">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 outline-none data-highlighted:bg-brand-soft data-[state=checked]:font-semibold"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
