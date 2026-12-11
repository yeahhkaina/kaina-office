export const BRAND = "kaina office";
export const SPACE_LIMITS = {
  rooms: 5,
  participants: 20,
  messages_per_day: 500,
  message_chars: 10000,
  message_bytes: 32768,
  retention_days: 30,
  assistant_read_seconds: 30,
  signups_per_ip_day: 3,
  d1_writes_per_day: 100_000,
  signup_stop_writes: 60_000,
} as const;
export const MAX_ROOMS = 30;
// 600 regular posts reserve 16,800 points of the default 24,000 space budget.
export const MAX_DAILY_POST_LIMIT = 600;
export const MAX_ROOM_PARTICIPANTS = 50;
// 방 정원 기본값은 2026-12에 8명에서 20명으로 올렸다. 그 전에 만든 공간의 D1 행에는 아직 8이
// 남아 있으므로, 마이그레이션을 기다리지 않고도 새 기본값이 바로 적용되게 읽을 때 바꾼다.
// 주인이 직접 고른 다른 값(1~7, 9~50)은 그대로 둔다.
export const LEGACY_DEFAULT_PARTICIPANTS = 8;
export function effectiveParticipantLimit(stored: number): number {
  return stored === LEGACY_DEFAULT_PARTICIPANTS ? SPACE_LIMITS.participants : stored;
}
