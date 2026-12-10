import { MeditationDeck } from '../src/domain/meditationSession';

describe('MeditationDeck (strictly non-repeating per meditation session)', () => {
  test('never repeats any card across all 1,000 passages in random mode and ends cleanly', () => {
    const ids = Array.from({ length: 1000 }, (_, i) => `bd-${String(i + 1).padStart(2, '0')}`);
    const deck = new MeditationDeck(ids, 'bd-01', true);

    const visited: string[] = ['bd-01'];
    let next = deck.consumeNext();
    while (next !== null) {
      visited.push(next);
      next = deck.consumeNext();
    }

    expect(visited).toHaveLength(1000);
    expect(new Set(visited).size).toBe(1000);
    // Once all unique cards are shown, deck never loops back to repeat
    expect(deck.consumeNext()).toBeNull();
    expect(deck.peekNext()).toBeNull();
  });

  test('never repeats on a small topic feed and respects manually seen cards', () => {
    const ids = ['bd-01', 'bd-02', 'bd-03', 'bd-04', 'bd-05'];
    const deck = new MeditationDeck(ids, 'bd-02', true);

    // Simulate user manually jumping to bd-04 during meditation
    deck.markSeen('bd-04');

    const yielded: string[] = [];
    let next = deck.consumeNext();
    while (next !== null) {
      yielded.push(next);
      next = deck.consumeNext();
    }

    expect(yielded).not.toContain('bd-02');
    expect(yielded).not.toContain('bd-04');
    expect(new Set(yielded)).toEqual(new Set(['bd-01', 'bd-03', 'bd-05']));
    expect(deck.consumeNext()).toBeNull();
  });

  test('peekNext is idempotent for audio preloading and matches subsequent consumeNext', () => {
    const ids = ['bd-01', 'bd-02', 'bd-03', 'bd-04'];
    const deck = new MeditationDeck(ids, 'bd-01', true);

    const p1 = deck.peekNext();
    const p2 = deck.peekNext();
    expect(p1).toBe(p2);
    expect(p1).not.toBeNull();

    const consumed = deck.consumeNext();
    expect(consumed).toBe(p1);
    expect(deck.peekNext()).not.toBe(consumed);
  });

  test('sequential mode visits remaining cards in order without repeating within the same session', () => {
    const ids = ['bd-01', 'bd-02', 'bd-03', 'bd-04'];
    const deck = new MeditationDeck(ids, 'bd-03', false);

    const yielded: string[] = [];
    let next = deck.consumeNext();
    while (next !== null) {
      yielded.push(next);
      next = deck.consumeNext();
    }

    expect(yielded).toEqual(['bd-04', 'bd-01', 'bd-02']);
    expect(deck.consumeNext()).toBeNull();
  });

  test('bookmarks-first mode plays all priority passages first without duplicates, then remaining passages', () => {
    const ids = ['bd-01', 'bd-02', 'bd-03', 'bd-04', 'bd-05', 'bd-06'];
    const bookmarks = ['bd-05', 'bd-02', 'bd-04'];
    const deck = new MeditationDeck(ids, 'bd-05', true, Math.random, bookmarks);

    const yielded: string[] = [];
    let next = deck.consumeNext();
    while (next !== null) {
      yielded.push(next);
      next = deck.consumeNext();
    }

    expect(yielded).toHaveLength(5);
    expect(new Set(yielded).size).toBe(5);
    // Remaining two bookmarked items (bd-02, bd-04) must come BEFORE non-bookmarked items
    expect(new Set(yielded.slice(0, 2))).toEqual(new Set(['bd-02', 'bd-04']));
    expect(new Set(yielded.slice(2))).toEqual(new Set(['bd-01', 'bd-03', 'bd-06']));
    expect(deck.consumeNext()).toBeNull();
  });
});
