import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

const toneClassNames = {
  outlined: "border border-line bg-surface",
  soft: "bg-soft",
  pink: "bg-pink text-pink-ink",
};

export function Card({
  tone = "outlined",
  asChild = false,
  className = "",
  ...cardProps
}: ComponentProps<"div"> & {
  tone?: keyof typeof toneClassNames;
  asChild?: boolean;
}) {
  const Component = asChild ? Slot.Root : "div";
  return (
    <Component
      className={`block rounded-[1.375rem] p-5 ${toneClassNames[tone]} ${className}`}
      {...cardProps}
    />
  );
}
