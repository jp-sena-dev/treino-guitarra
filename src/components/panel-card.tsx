import type { ReactNode } from "react";
import { Card } from "@/components/card";

export function PanelCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      {description && <p className="text-sm text-muted">{description}</p>}
      {children}
    </Card>
  );
}
