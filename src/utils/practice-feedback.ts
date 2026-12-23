import {
  formatCounting,
  formatMs,
  formatOrdinal,
  formatSignedMs,
} from "./formatting";
import {
  getUsualToleranceMs,
  MAXIMUM_BPM,
  MINIMUM_BPM,
  PRECISE_TOLERANCE_PERCENT,
} from "./practice-grid";
import {
  getMean,
  MINIMUM_NOTES_TO_JUDGE,
  type PracticeSummary,
} from "./practice-summary";

const GREAT_SCORE = 85;
const GOOD_SCORE = 65;
const FAIR_SCORE = 40;
const SCORE_TO_SPEED_UP = 80;
const SCORE_TO_SLOW_DOWN = 50;

export interface Verdict {
  title: string;
  tendency: string;
  regularity: string;
}

export const canJudge = (summary: PracticeSummary) =>
  summary.notes.length >= MINIMUM_NOTES_TO_JUDGE;

/**
 * What to say about the playing is always measured by the standard tolerance: a
 * larger one forgives more in the score, not in the advice.
 */
const getPreciseMs = (summary: PracticeSummary) =>
  getUsualToleranceMs({
    ...summary,
    tolerancePercent: PRECISE_TOLERANCE_PERCENT,
  });

/** Regular enough for the score not to be luck. */
const isSteady = (summary: PracticeSummary) =>
  summary.variationMs <= getPreciseMs(summary) * 0.6;

export function getVerdict(summary: PracticeSummary): Verdict {
  return {
    title: getTitle(summary),
    tendency: getTendency(summary),
    regularity: getRegularity(summary),
  };
}

function getTitle(summary: PracticeSummary): string {
  const { scorePercent } = summary;
  if (!canJudge(summary)) return "Poucas notas para avaliar";
  if (scorePercent >= GREAT_SCORE && isSteady(summary))
    return "Ótimo, você está no tempo";
  if (scorePercent >= GOOD_SCORE) return "Bom treino";
  if (scorePercent >= FAIR_SCORE) return "Dá pra melhorar";
  return "Fora do tempo hoje";
}

function getTendency(summary: PracticeSummary): string {
  const { meanMs } = summary;
  if (Math.abs(meanMs) <= Math.max(4, getPreciseMs(summary) * 0.2))
    return "Não correu nem arrastou";
  return meanMs < 0
    ? `Você correu: em média ${formatMs(meanMs)} antes do tempo`
    : `Você arrastou: em média ${formatMs(meanMs)} depois do tempo`;
}

function getRegularity(summary: PracticeSummary): string {
  const share = summary.variationMs / getPreciseMs(summary);
  if (share <= 0.4) return "Muito regular";
  if (share <= 0.75) return "Regular";
  if (share <= 1.25) return "Um pouco irregular";
  return "Bem irregular";
}

/** What to work on next, most basic problems first. */
export function getTips(summary: PracticeSummary): string[] {
  const listeningTips = getListeningTips(summary);
  if (!canJudge(summary))
    return [
      ...listeningTips,
      `Toque pelo menos ${MINIMUM_NOTES_TO_JUDGE} notas depois da contagem para eu ter o que analisar.`,
    ];
  return [
    ...listeningTips,
    getTendencyTip(summary),
    getPositionTip(summary),
    getDriftTip(summary),
    getTempoTip(summary),
  ].filter((tip) => tip !== null);
}

function getListeningTips(summary: PracticeSummary): string[] {
  const { notes, expectedCount, missedCount, extraCount } = summary;
  const tips: string[] = [];
  if (missedCount > expectedCount * 0.2)
    tips.push(
      `O microfone não ouviu ${missedCount} de ${expectedCount} notas. Se você tocou todas, aumente a sensibilidade ou chegue o microfone mais perto das cordas.`,
    );
  if (extraCount > (notes.length + extraCount) * 0.1)
    tips.push(
      `Apareceram ${extraCount} notas a mais do que a subdivisão pede. Se não foi você, diminua a sensibilidade ou use fone.`,
    );
  return tips;
}

function getTendencyTip(summary: PracticeSummary) {
  const { meanMs } = summary;
  const limit = Math.max(5, getPreciseMs(summary) / 2);
  if (meanMs < -limit)
    return "Você tende a correr. Relaxe a mão e espere o clique: toque junto com ele, não antes.";
  if (meanMs > limit)
    return "Você tende a arrastar. Prepare o movimento da palheta um pouco antes do clique.";
  return null;
}

function getPositionTip(summary: PracticeSummary) {
  const { positions, meanMs, subdivision } = summary;
  const [worst] = positions
    .map(({ noteCount, meanMs: positionMeanMs }, position) => ({
      position,
      noteCount,
      differenceMs: positionMeanMs - meanMs,
    }))
    .filter(({ position, noteCount }) => position > 0 && noteCount >= 4)
    .sort((a, b) => Math.abs(b.differenceMs) - Math.abs(a.differenceMs));
  if (
    !worst ||
    Math.abs(worst.differenceMs) <= Math.max(6, getPreciseMs(summary) / 2)
  )
    return null;
  const direction = worst.differenceMs < 0 ? "antes" : "depois";
  return `A ${formatOrdinal(worst.position)} nota da batida chega ${formatMs(worst.differenceMs)} ${direction} da média. Treine devagar, contando ${formatCounting(subdivision)} em voz alta, com atenção nela.`;
}

function getDriftTip(summary: PracticeSummary) {
  const { notes } = summary;
  if (notes.length < 16) return null;
  const deviations = notes.map((note) => note.deviationMs);
  const middle = deviations.length >> 1;
  const firstHalfMs = getMean(deviations.slice(0, middle));
  const secondHalfMs = getMean(deviations.slice(middle));
  if (
    Math.abs(secondHalfMs - firstHalfMs) <=
    Math.max(8, getPreciseMs(summary) / 2)
  )
    return null;
  const change = secondHalfMs < firstHalfMs ? "adiantando" : "atrasando";
  return `No fim você foi ${change}: a média passou de ${formatSignedMs(firstHalfMs)} na primeira metade para ${formatSignedMs(secondHalfMs)} na segunda. Treinos mais curtos ajudam a manter o foco.`;
}

function getTempoTip(summary: PracticeSummary): string {
  const { bpm, scorePercent } = summary;
  const goal = `${SCORE_TO_SPEED_UP}% das notas no tempo`;
  if (scorePercent >= GREAT_SCORE && isSteady(summary))
    return bpm < MAXIMUM_BPM
      ? `Está firme a ${bpm} BPM. Pode subir para ${Math.min(MAXIMUM_BPM, bpm + 5)} BPM.`
      : `Está firme a ${bpm} BPM, o máximo do metrônomo.`;
  if (scorePercent < SCORE_TO_SLOW_DOWN && bpm > MINIMUM_BPM)
    return `Desça para ${Math.max(MINIMUM_BPM, bpm - 10)} BPM e volte a subir quando passar de ${goal}.`;
  if (scorePercent < SCORE_TO_SPEED_UP)
    return `Fique em ${bpm} BPM até passar de ${goal}, e então suba 5 BPM.`;
  return `Você já passou de ${goal} a ${bpm} BPM. Repita até ficar mais regular, e então suba 5 BPM.`;
}
