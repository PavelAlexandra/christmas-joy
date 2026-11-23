/**
 * Every status either backend can return. Two ladders exist:
 *   grinch → cookie  → snowman → elf      → santa → magus   (older backend)
 *   grinch → penguin → snowman → reindeer → santa → magus   (current backend)
 */
const KNOWN_STATUSES = ['grinch', 'cookie', 'penguin', 'snowman', 'elf', 'reindeer', 'santa', 'magus'];

/** Neutral character for anonymous authors and unrecognised statuses — not a status in either ladder. */
export const NEUTRAL_AVATAR = 'fox';

function imageKey(status: string | null | undefined): string {
  const key = (status || '').toLowerCase();
  return KNOWN_STATUSES.includes(key) ? key : NEUTRAL_AVATAR;
}

/** Square avatar for a christmas status (grinch, penguin, ...). */
export function statusAvatar(status: string | null | undefined): string {
  return `/assets/images/avatars/${imageKey(status)}.jpg`;
}

/** Full-size illustration for a christmas status. */
export function statusPortrait(status: string | null | undefined): string {
  return `/assets/images/${imageKey(status)}.jpg`;
}
