-- 2026-12: 방 정원 기본값을 8명에서 20명으로 올린다.
-- 예전 기본값(8)이 그대로 남은 공간만 새 기본값으로 바꾸고, 주인이 직접 고른 다른 값은 두었다.
-- (Worker는 읽을 때도 8을 새 기본값으로 읽으므로 이 SQL을 적용하기 전에도 정원은 이미 20명이다.)
UPDATE spaces SET participant_limit = 20 WHERE participant_limit = 8;
