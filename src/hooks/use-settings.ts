import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, saveSettings } from "@/services/settings-service";
import type { PracticeSettings } from "@/types/practice";
import { queryKeys } from "./query-keys";

export type ChangeSettings = (changes: Partial<PracticeSettings>) => void;

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: getSettings });
}

export function useChangeSettings(): ChangeSettings {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    onMutate: (changes: Partial<PracticeSettings>) => {
      queryClient.setQueryData<PracticeSettings>(
        queryKeys.settings,
        (settings) => settings && { ...settings, ...changes },
      );
    },
    // The changes are already in the cache, together with any other.
    mutationFn: async () => {
      const settings = queryClient.getQueryData<PracticeSettings>(
        queryKeys.settings,
      );
      if (settings) await saveSettings(settings);
    },
  });
  return mutate;
}
