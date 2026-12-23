import type { AudioBlock } from "./microphone";
import type { Onset } from "./onsets/onset";
import { OnsetAnalyzer, type AnalyzerOptions } from "./onsets/onset-analyzer";
import { workInTurns } from "./work-in-turns";

export async function analyzeRecording(
  blocks: AudioBlock[],
  options: AnalyzerOptions,
): Promise<Onset[]> {
  const analyzer = new OnsetAnalyzer(options);
  const onsets: Onset[] = [];
  await workInTurns(blocks, (block) => {
    onsets.push(...analyzer.feed(block.samples, block.firstFrame));
  });
  return [...onsets, ...analyzer.flush()];
}
