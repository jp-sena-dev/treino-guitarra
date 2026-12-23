import Link from "next/link";
import { practicePaths } from "@/utils/practice-paths";
import { ChartIcon, PlayIcon, SlidersIcon, StarIcon } from "./icons";

const tabs = [
  { id: "setup", href: "/", label: "Configurar", Icon: SlidersIcon },
  { id: "game", href: practicePaths.game, label: "Jogo", Icon: PlayIcon },
  {
    id: "charts",
    href: practicePaths.charts,
    label: "Gráficos",
    Icon: ChartIcon,
  },
  { id: "levels", href: "/fases", label: "Fases", Icon: StarIcon },
] as const;

export type TabId = (typeof tabs)[number]["id"];

export function TabBar({ activeTab }: { activeTab?: TabId }) {
  return (
    <nav
      aria-label="Seções"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas"
    >
      <ul className="mx-auto flex max-w-xl px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        {tabs.map(({ id, href, label, Icon }) => (
          <li key={id} className="flex-1">
            <Link
              href={href}
              aria-current={id === activeTab ? "page" : undefined}
              className="group flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[0.8125rem] text-muted aria-[current=page]:font-bold aria-[current=page]:text-ink"
            >
              <span
                className={`grid h-[1.875rem] w-14 place-items-center rounded-full ${
                  // What the app exists for always stands out.
                  id === "game"
                    ? "bg-brand text-on-brand"
                    : "group-aria-[current=page]:bg-soft"
                }`}
              >
                <Icon className="size-[1.375rem]" />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
