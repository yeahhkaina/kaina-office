export function splitMembers<T extends { revoked?: boolean }>(
  participants: readonly T[] | null | undefined,
): { active: T[]; revoked: T[] };
