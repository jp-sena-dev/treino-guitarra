import { useRouter } from "next/navigation";
import type { Level } from "@/utils/levels";
import { practicePaths } from "@/utils/practice-paths";
import { useChangeSettings } from "./use-settings";

/** Sets the tempo and the subdivision of a level and goes to practice it. */
export function useStartLevel() {
  const router = useRouter();
  const changeSettings = useChangeSettings();
  return ({ bpm, subdivision }: Level) => {
    changeSettings({ bpm, subdivision });
    router.push(practicePaths.game);
  };
}
