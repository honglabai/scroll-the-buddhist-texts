export interface VerseCardStageLayout {
  paddingTop: number;
  paddingBottom: number;
  quoteMaxHeight: number;
}

/**
 * Positions the oval category pill and verse passage starting at the upper 1/3 of the screen,
 * while guaranteeing safe clearance below the top header/pills and above the bottom menu.
 */
export function computeVerseCardStageLayout(params: {
  cardHeight: number;
  topInset: number;
  topHeaderClearance: number;
  bottomInset: number;
  immersive: boolean;
}): VerseCardStageLayout {
  const { cardHeight, topInset, topHeaderClearance, bottomInset, immersive } = params;
  const oneThirdTop = Math.round(cardHeight / 3);
  const paddingTop = immersive
    ? Math.max(oneThirdTop, topInset + 24)
    : Math.max(oneThirdTop, topHeaderClearance + 12);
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
