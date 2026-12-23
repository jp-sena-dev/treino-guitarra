import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getHistory,
  getLastPractice,
  getProgress,
  savePractice,
} from "@/services/practice-results-service";
import { queryKeys } from "./query-keys";

export function useLastPractice() {
  return useQuery({
    queryKey: queryKeys.lastPractice,
    queryFn: getLastPractice,
  });
}

export function useHistory() {
  return useQuery({ queryKey: queryKeys.history, queryFn: getHistory });
}

/** Stars of each level. */
export function useProgress() {
  return useQuery({ queryKey: queryKeys.progress, queryFn: getProgress });
}

export function useSavePractice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savePractice,
    // Dropped, not refreshed: the next screen never shows the previous practice.
    onSuccess: () =>
      queryClient.removeQueries({ queryKey: queryKeys.practiceResults }),
  });
}
