export function BrandLogo() {
  return (
    <span className="flex items-center gap-2.5 text-[1.375rem] font-extrabold tracking-tight">
      <span
        aria-hidden
        className="grid size-[1.875rem] place-items-center rounded-[0.5625rem] bg-brand"
      >
        <span className="size-2.5 rounded-full bg-on-brand" />
      </span>
      Tô no tempo?
    </span>
  );
}
