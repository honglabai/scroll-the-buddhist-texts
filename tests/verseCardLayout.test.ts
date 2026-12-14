import { computeVerseCardStageLayout } from '../src/domain/verseCardLayout';

describe('VerseCard upper-third positioning layout', () => {
  test('starts category oval and passage at exact 1/3 of screen height on standard phones', () => {
    const layout = computeVerseCardStageLayout({
      cardHeight: 900,
      topInset: 98,
      topHeaderClearance: 150,
      bottomInset: 116,
      immersive: false,
    });

    expect(layout.paddingTop).toBe(300);
    expect(layout.paddingBottom).toBe(152);
    expect(layout.quoteMaxHeight).toBe(344);
  });

  test('starts at exact 1/3 in immersive meditation mode with expanded vertical room', () => {
    const layout = computeVerseCardStageLayout({
      cardHeight: 900,
      topInset: 98,
      topHeaderClearance: 150,
      bottomInset: 116,
      immersive: true,
    });

    expect(layout.paddingTop).toBe(300);
    expect(layout.paddingBottom).toBe(24);
    expect(layout.quoteMaxHeight).toBe(480);
  });

  test('preserves safe top header clearance on very short screens', () => {
    const layout = computeVerseCardStageLayout({
      cardHeight: 450,
      topInset: 100,
      topHeaderClearance: 152,
      bottomInset: 80,
      immersive: false,
    });

    expect(layout.paddingTop).toBe(164); // topHeaderClearance + 12 > 150
    expect(layout.quoteMaxHeight).toBeGreaterThanOrEqual(180);
  });
});
