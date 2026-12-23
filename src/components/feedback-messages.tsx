import type { ReactNode } from "react";

export function LoadingMessage() {
  return (
    <p role="status" className="py-20 text-center text-muted">
      Carregando…
    </p>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-danger">
      {children}
    </p>
  );
}

/** Something to know, that does not stop anyone. */
export function NoticeMessage({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-soft px-4 py-3">
      {children}
    </p>
  );
}
