"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSettings } from "@/hooks/use-settings";
import type { PracticeSettings } from "@/types/practice";
import { BrandLogo } from "./brand-logo";
import { Button } from "./button";
import { LoadingMessage } from "./feedback-messages";
import { BackIcon } from "./icons";
import { TabBar, type TabId } from "./tab-bar";

/** Header and tabs, plus the settings that every screen needs. */
export function AppPage({
  title,
  isTitleHidden = false,
  description,
  activeTab,
  backLink,
  children,
}: {
  title: string;
  /** Still read by screen readers. */
  isTitleHidden?: boolean;
  description?: ReactNode;
  activeTab?: TabId;
  backLink?: { href: string; label: string };
  children: (settings: PracticeSettings) => ReactNode;
}) {
  const { data: settings } = useSettings();
  return (
    <div className="mx-auto max-w-xl px-5 pb-32">
      <header className="flex min-h-17 items-center">
        <BrandLogo />
      </header>
      <main className="pt-1">
        {backLink && (
          <Button asChild variant="text" className="-ml-1 mb-1">
            <Link href={backLink.href}>
              <BackIcon className="size-[1.125rem]" />
              {backLink.label}
            </Link>
          </Button>
        )}
        <div className={isTitleHidden ? "sr-only" : "mb-4 min-w-0"}>
          <h1 className="text-[2.125rem] leading-[1.1] font-extrabold tracking-tight">
            {title}
          </h1>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {settings ? children(settings) : <LoadingMessage />}
      </main>
      <TabBar activeTab={activeTab} />
    </div>
  );
}
