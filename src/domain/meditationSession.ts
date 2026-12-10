/**
 * Session-scoped non-repeating deck for Meditation mode.
 * Guarantees that within a single meditation session, no segment ID is ever shown twice.
 */
export class MeditationDeck {
  private readonly seenIds = new Set<string>();
  private readonly queue: string[] = [];

  constructor(
    segmentIds: readonly string[],
    startSegmentId: string | undefined,
    randomOrder: boolean,
    rng: () => number = Math.random,
    prioritySegmentIds?: readonly string[]
  ) {
    const uniqueIds: string[] = [];
    const dedupe = new Set<string>();
    for (const id of segmentIds) {
      if (!dedupe.has(id)) {
        dedupe.add(id);
        uniqueIds.push(id);
      }
    }

    if (startSegmentId && dedupe.has(startSegmentId)) {
      this.seenIds.add(startSegmentId);
    }

    const prioritySet = new Set<string>();
    if (prioritySegmentIds) {
      for (const pid of prioritySegmentIds) {
        if (dedupe.has(pid) && !this.seenIds.has(pid)) {
          prioritySet.add(pid);
        }
      }
    }

    const shuffle = (arr: string[]) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    };

    if (randomOrder) {
      const priorityRemaining = uniqueIds.filter(
        (id) => !this.seenIds.has(id) && prioritySet.has(id)
      );
      const restRemaining = uniqueIds.filter(
        (id) => !this.seenIds.has(id) && !prioritySet.has(id)
      );
      this.queue.push(...shuffle(priorityRemaining), ...shuffle(restRemaining));
    } else {
      const startIdx = startSegmentId ? uniqueIds.indexOf(startSegmentId) : -1;
      const ordered =
        startIdx >= 0
          ? [...uniqueIds.slice(startIdx + 1), ...uniqueIds.slice(0, startIdx)]
          : uniqueIds;
      const priorityOrdered: string[] = [];
      const restOrdered: string[] = [];
      for (const id of ordered) {
        if (this.seenIds.has(id)) continue;
        if (prioritySet.has(id)) {
          priorityOrdered.push(id);
        } else {
          restOrdered.push(id);
        }
      }
      this.queue.push(...priorityOrdered, ...restOrdered);
    }
  }

  markSeen(segmentId: string): void {
    this.seenIds.add(segmentId);
  }

  hasSeen(segmentId: string): boolean {
    return this.seenIds.has(segmentId);
  }

  get seenCount(): number {
    return this.seenIds.size;
  }

  get remainingCount(): number {
    let count = 0;
    for (const id of this.queue) {
      if (!this.seenIds.has(id)) count++;
    }
    return count;
  }

  /** Returns the next unseen segment ID without consuming it (safe for preloading). */
  peekNext(): string | null {
    while (this.queue.length > 0 && this.seenIds.has(this.queue[0])) {
      this.queue.shift();
    }
    return this.queue[0] ?? null;
  }

  /** Pops and marks the next unseen segment ID as seen, or returns null when all unique cards are exhausted. */
  consumeNext(): string | null {
    const nextId = this.peekNext();
    if (!nextId) return null;
    this.queue.shift();
    this.seenIds.add(nextId);
    return nextId;
  }
}
