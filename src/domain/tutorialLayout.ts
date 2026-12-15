export type TourStepId =
  | 'settings'
  | 'picker'
  | 'share'
  | 'music'
  | 'listen'
  | 'like'
  | 'memo'
  | 'study'
  | 'tabToday'
  | 'tabPlans'
  | 'tabMeditate'
  | 'tabLibrary';

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const TUTORIAL_TOP_HEADER_HEIGHT = 48;
export const TUTORIAL_TAB_BAR_BASE_HEIGHT = 68;

/**
 * Computes the exact spotlight target rectangle for each button on the Scroll screen,
 * shifting bottom-tab highlights upward by `bottomInset` whenever an Android 3-button
 * or gesture navigation bar raises the app's bottom tab bar.
 */
export function computeTutorialSpotlightRect(
  id: TourStepId,
  width: number,
  height: number,
  topInset: number,
  bottomInset: number
): SpotlightRect {
  const topSafe = Math.max(topInset, 6);
  const safeBottom = Math.max(bottomInset, 0);
  const tabBarH = TUTORIAL_TAB_BAR_BASE_HEIGHT;
  const tabW = width / 5;
  // Matches app/(tabs)/_layout.tsx: height = 68 + safeBottom, paddingBottom = 8 + safeBottom, paddingTop = 6
  const tabY = height - (tabBarH + safeBottom) + 4;

  if (id === 'settings') {
    return { x: width - 14 - 34, y: topSafe + 7, width: 34, height: 34 };
  }
  if (id === 'picker') {
    return {
      x: width - 10 - 96,
      y: topSafe + TUTORIAL_TOP_HEADER_HEIGHT + 2,
      width: 96,
      height: 34,
    };
  }
  if (id === 'tabToday') {
    return { x: tabW * 0 + (tabW - 56) / 2, y: tabY, width: 56, height: 56 };
  }
  if (id === 'tabPlans') {
    return { x: tabW * 1 + (tabW - 58) / 2, y: tabY, width: 58, height: 56 };
  }
  if (id === 'tabMeditate') {
    return { x: tabW * 2 + (tabW - 60) / 2, y: tabY, width: 60, height: 56 };
  }
  if (id === 'tabLibrary') {
    return { x: tabW * 4 + (tabW - 56) / 2, y: tabY, width: 56, height: 56 };
  }

  // Right-side vertical action rail (공유 → 음악 → 낭독 → 찜 → 메모 → 원문 + % badge)
  const isCompact = height < 700;
  const iconSize = isCompact ? 36 : 40;
  const itemH = iconSize + 15; // icon + label
  const gap = isCompact ? 5 : 8;
  const percentH = 22;
  const railBottom = height - (tabBarH + safeBottom + (isCompact ? 8 : 14));
  const railOrder: TourStepId[] = ['share', 'music', 'listen', 'like', 'memo', 'study'];
  const idx = railOrder.indexOf(id);
  const fromBottom = railOrder.length - 1 - Math.max(0, idx);
  const y = railBottom - percentH - gap - (fromBottom + 1) * itemH - fromBottom * gap;

  return {
    x: width - 8 - iconSize - 2,
    y,
    width: iconSize + 4,
    height: itemH,
  };
}
