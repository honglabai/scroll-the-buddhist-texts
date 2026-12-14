import { computeVerseCardStageLayout } from '../src/domain/verseCardLayout';

describe('VerseCard upper-third and meditation positioning layout', () => {
  test('starts category oval and passage at exact 1/3 of screen height on normal scroll', () => {
    const layout = computeVerseCardStageLayout({
      cardHeight: 900,
      topInset: 98,
      topHeaderClearance: 150,
      bottomInset: 116,
      immersive: false,
      isMeditation: false,
    });

    expect(layout.paddingTop).toBe(300);
    expect(layout.paddingBottom).toBe(152);
    expect(layout.quoteMaxHeight).toBe(344);
  });

  test('lifts category oval and passage 10% higher in immersive meditation mode', () => {
    const scrollLayout = computeVerseCardStageLayout({
      cardHeight: 900,
      topInset: 98,
      topHeaderClearance: 150,
      bottomInset: 116,
      immersive: false,
      isMeditation: false,
    });
    const meditationLayout = computeVerseCardStageLayout({
      cardHeight: 900,
      topInset: 98,
      topHeaderClearance: 150,
      bottomInset: 116,
      immersive: true,
      isMeditation: true,
    });

    // 33.33% - 10% = 23.33% -> 210dp (90dp = exact 10% of 900dp higher)
    expect(meditationLayout.paddingTop).toBe(210);
    expect(scrollLayout.paddingTop - meditationLayout.paddingTop).toBe(90);
    expect(meditationLayout.paddingBottom).toBe(24);
    expect(meditationLayout.quoteMaxHeight).toBe(570);
  });

  test('keeps meditation card 10% higher even when meditation HUD controls are revealed', () => {
    const layout = computeVerseCardStageLayout({
      cardHeight: 900,
      topInset: 98,
      topHeaderClearance: 150,
      bottomInset: 116,
      immersive: false,
      isMeditation: true,
    });

    expect(layout.paddingTop).toBe(210);
  });

  test('preserves safe top header clearance on very short screens', () => {
    const layout = computeVerseCardStageLayout({
      cardHeight: 450,
      topInset: 100,
      topHeaderClearance: 152,
      bottomInset: 80,
      immersive: false,
      isMeditation: false,
    });

    expect(layout.paddingTop).toBe(164); // topHeaderClearance + 12 > 150
    expect(layout.quoteMaxHeight).toBeGreaterThanOrEqual(180);
  });
});
