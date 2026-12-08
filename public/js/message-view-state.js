// 대화를 다시 그려도 '읽던 자리'와 '펼쳐 둔 글'을 잃지 않게 하는 상태·계산 모음.
// - 폴링으로 새 글이 오면 대화 목록을 통째로 다시 그린다. 그때 사용자가 펼쳐 둔 긴 글이 접히거나
//   화면이 새 글 쪽으로 튀지 않도록, 펼침 상태는 여기(Set)에 남기고 스크롤은 기준점(anchor)으로 되돌린다.
// - DOM 을 직접 만지지 않으므로 단위 테스트로 그대로 검증한다.

/** 이 거리(px) 안에 있으면 '맨 아래, 새 글 자리를 보고 있다'고 본다. */
export const NEAR_BOTTOM_PX = 96;

/**
 * 지금 스크롤 위치가 목록 끝(맨 아래)에 붙어 있는지.
 * scrollTop 은 브라우저에 따라 범위를 벗어난 값이 들어오므로 0~최대 사이로 맞춰 계산한다.
 */
export function isNearBottom({ scrollTop, scrollHeight, clientHeight }, threshold = NEAR_BOTTOM_PX) {
  const maxTop = Math.max(0, (Number(scrollHeight) || 0) - (Number(clientHeight) || 0));
  const top = Math.min(Math.max(0, Number(scrollTop) || 0), maxTop);
  return maxTop - top <= Math.max(0, Number(threshold) || 0);
}

/**
 * 펼쳐 둔 글 ID 와 아직 읽지 않은 새 글 수를 들고 있는 작은 상태.
 * 다시 그려도 이 객체는 그대로이므로 펼침이 유지된다.
 */
export function createMessageViewState() {
  const expandedIds = new Set();
  let unread = 0;
  return {
    isExpanded(id) {
      return expandedIds.has(Number(id));
    },
    setExpanded(id, expanded) {
      if (expanded) expandedIds.add(Number(id));
      else expandedIds.delete(Number(id));
    },
    expandedIds() {
      return [...expandedIds];
    },
    /** 화면에 더 이상 없는 글의 펼침 기록은 버린다(기억이 계속 쌓이지 않게). */
    retain(ids) {
      const keep = new Set([...ids].map(Number));
      for (const id of [...expandedIds]) if (!keep.has(id)) expandedIds.delete(id);
    },
    unreadCount() {
      return unread;
    },
    addUnread(count) {
      const n = Number(count) || 0;
      if (n > 0) unread += n;
    },
    clearUnread() {
      unread = 0;
    },
    clear() {
      expandedIds.clear();
      unread = 0;
    },
  };
}

/**
 * 다시 그리기 전에 화면 위쪽에 걸쳐 있는 글을 기준점으로 고른다.
 * items 는 문서 순서대로의 `{ id, top }` 이고 top 은 스크롤 영역 위쪽 끝 기준 상대 위치다.
 * 화면 위쪽을 지나간 글 중 마지막 글(위쪽에 걸친 글)을 쓰고, 그런 글이 없으면 첫 글을 쓴다.
 */
export function pickScrollAnchor(items, boxTop) {
  let anchor = null;
  for (const item of items ?? []) {
    if (!item) continue;
    if (item.top <= boxTop) {
      anchor = { id: item.id, offset: item.top - boxTop };
      continue;
    }
    if (!anchor) anchor = { id: item.id, offset: item.top - boxTop };
    break;
  }
  return anchor;
}

/**
 * 기준점 글을 같은 자리에 두려면 scrollTop 을 얼마나 옮겨야 하는지.
 * (지금 기준점 글 위치 - 스크롤 영역 위쪽) - (다시 그리기 전 그 값).
 * 위쪽에서 글이 펼쳐지거나 접혀 높이가 달라져도 이 값만큼 되돌리면 읽던 줄이 제자리에 남는다.
 */
export function anchorScrollDelta(anchor, anchorTopNow, boxTop) {
  if (!anchor) return 0;
  const delta = Number(anchorTopNow) - Number(boxTop) - Number(anchor.offset);
  return Number.isFinite(delta) ? delta : 0;
}
