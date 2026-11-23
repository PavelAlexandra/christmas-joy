/**
 * Status tiers by points. Thresholds are the same in both backends; two tiers have a
 * different name depending on which backend is running:
 *   current backend: grinch → penguin → snowman → reindeer → santa → magus
 *   older backend:   grinch → cookie  → snowman → elf      → santa → magus
 * The first name in each tier is the current backend's.
 */
export class StatusPoints {
  static readonly tiers: { Points: number; Names: string[] }[] = [
    { Points: 0, Names: ['grinch'] },
    { Points: 3, Names: ['penguin', 'cookie'] },
    { Points: 10, Names: ['snowman'] },
    { Points: 25, Names: ['reindeer', 'elf'] },
    { Points: 50, Names: ['santa'] },
    { Points: 67, Names: ['magus'] }
  ];

  /** Statuses that only exist in the older ladder. */
  static readonly olderLadderOnly = ['cookie', 'elf'];
}
