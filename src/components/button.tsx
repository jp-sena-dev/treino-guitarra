import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

const variantClassNames = {
  primary: "min-h-13 bg-ink px-5 text-canvas hover:opacity-85",
  accent: "min-h-13 bg-brand px-5 text-on-brand hover:opacity-85",
  secondary: "min-h-13 border-[1.5px] border-line px-5 text-ink hover:bg-soft",
  danger: "min-h-13 bg-danger-fill px-5 text-on-brand hover:opacity-85",
  text: "min-h-11 px-1 text-ink hover:opacity-70",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variantClassNames;
  /** Renders the child element (e.g. a Link) with the button's look. */
  asChild?: boolean;
};

export function Button({
  variant = "primary",
  asChild = false,
  className = "",
  type = "button",
  ...buttonProps
}: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      type={asChild ? undefined : type}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[0.875rem] font-bold transition-opacity disabled:cursor-default disabled:opacity-60 ${variantClassNames[variant]} ${className}`}
      {...buttonProps}
    />
  );
}
