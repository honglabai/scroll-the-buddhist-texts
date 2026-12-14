export interface VerseCardStageLayout {
  paddingTop: number;
  paddingBottom: number;
  quoteMaxHeight: number;
}

/**
 * Positions the oval category pill and verse passage:
 * - Normal scroll: starts at the upper 1/3 (~33.3%) of the screen.
 * - Meditation mode: lifted 10% higher (~23.3% of screen height) for airy contemplative framing.
 * Always guarantees safe clearance below the top header/pills and above the bottom menu.
 */
export function computeVerseCardStageLayout(params: {
  cardHeight: number;
  topInset: number;
  topHeaderClearance: number;
  bottomInset: number;
  immersive: boolean;
  isMeditation?: boolean;
}): VerseCardStageLayout {
  const {
    cardHeight,
    topInset,
    topHeaderClearance,
    bottomInset,
    immersive,
    isMeditation = false,
  } = params;
  const targetRatio = isMeditation || immersive ? 1 / 3 - 0.1 : 1 / 3;
  const targetTop = Math.round(cardHeight * targetRatio);
  const paddingTop = immersive
    ? Math.max(targetTop, topInset + 12)
    : Math.max(targetTop, topHeaderClearance + 12);
  const paddingBottom = immersive ? 24 : bottomInset + 36;
  const reservedForPillAndCitation = immersive ? 96 : 104;
  const quoteMaxHeight = Math.max(
    immersive ? 240 : 180,
    cardHeight - paddingTop - paddingBottom - reservedForPillAndCitation
  );

  return {
    paddingTop,
    paddingBottom,
    quoteMaxHeight,
  };
}
