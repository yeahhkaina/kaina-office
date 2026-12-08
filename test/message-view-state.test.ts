// 새 글이 도착해 대화 목록을 다시 그려도 사용자가 펼쳐 둔 글이 접히거나 읽던 자리가 튀지 않는지.
// (버그: '더 보기'로 펼친 글을 읽는 중 새 글이 오면 글이 다시 접히고 화면이 새 글로 내려가 버림)
import { describe, expect, it } from "vitest";
import {
  NEAR_BOTTOM_PX,
  anchorScrollDelta,
  createMessageViewState,
  isNearBottom,
  pickScrollAnchor,
} from "../public/js/message-view-state.js";

describe("isNearBottom", () => {
  it("treats the end of the list as near bottom", () => {
    expect(isNearBottom({ scrollTop: 2400, scrollHeight: 3000, clientHeight: 600 })).toBe(true);
  });

  it("does not follow new messages while the reader is further up", () => {
    expect(isNearBottom({ scrollTop: 1900, scrollHeight: 3000, clientHeight: 600 })).toBe(false);
  });

  it("still follows when the reader sits exactly on the threshold", () => {
    const threshold = NEAR_BOTTOM_PX;
    expect(
      isNearBottom({ scrollTop: 2400 - threshold, scrollHeight: 3000, clientHeight: 600 }, threshold),
    ).toBe(true);
    expect(
      isNearBottom({ scrollTop: 2400 - threshold - 1, scrollHeight: 3000, clientHeight: 600 }, threshold),
    ).toBe(false);
  });

  it("clamps a scrollTop that the browser reports beyond the list end", () => {
    expect(isNearBottom({ scrollTop: 9999, scrollHeight: 3000, clientHeight: 600 })).toBe(true);
  });

  it("treats an empty or not-yet-measured list as bottom", () => {
    expect(isNearBottom({ scrollTop: 0, scrollHeight: 0, clientHeight: 0 })).toBe(true);
  });
});

describe("createMessageViewState", () => {
  it("keeps an expanded message expanded across a re-render", () => {
    const view = createMessageViewState();
    view.setExpanded(12, true);
    // 폴링으로 다시 그려도 같은 객체를 읽으므로 펼침이 남는다.
    expect(view.isExpanded(12)).toBe(true);
    expect(view.expandedIds()).toEqual([12]);
  });

  it("collapses a message again when the reader presses 접기", () => {
    const view = createMessageViewState();
    view.setExpanded(12, true);
    view.setExpanded(12, false);
    expect(view.isExpanded(12)).toBe(false);
  });

  it("takes message ids that arrive as strings from the DOM", () => {
    const view = createMessageViewState();
    view.setExpanded("42", true);
    expect(view.isExpanded(42)).toBe(true);
  });

  it("forgets expanded messages that are no longer on screen", () => {
    const view = createMessageViewState();
    view.setExpanded(1, true);
    view.setExpanded(2, true);
    view.retain(["2", "3"]);
    expect(view.expandedIds()).toEqual([2]);
  });

  it("counts new messages only while the reader is away from the bottom", () => {
    const view = createMessageViewState();
    view.addUnread(2);
    view.addUnread(0);
    view.addUnread(-1);
    expect(view.unreadCount()).toBe(2);
    view.clearUnread();
    expect(view.unreadCount()).toBe(0);
  });

  it("clears everything when the room changes", () => {
    const view = createMessageViewState();
    view.setExpanded(7, true);
    view.addUnread(3);
    view.clear();
    expect(view.isExpanded(7)).toBe(false);
    expect(view.unreadCount()).toBe(0);
  });
});

describe("pickScrollAnchor", () => {
  it("picks the message that straddles the top edge of the list", () => {
    const anchor = pickScrollAnchor(
      [
        { id: 4, top: -320 },
        { id: 5, top: -40 },
        { id: 6, top: 120 },
      ],
      0,
    );
    expect(anchor).toEqual({ id: 5, offset: -40 });
  });

  it("falls back to the first message when nothing is above the top edge", () => {
    expect(pickScrollAnchor([{ id: 9, top: 24 }], 0)).toEqual({ id: 9, offset: 24 });
  });

  it("has no anchor for an empty list", () => {
    expect(pickScrollAnchor([], 0)).toBeNull();
    expect(pickScrollAnchor(null, 0)).toBeNull();
  });
});

describe("anchorScrollDelta", () => {
  it("keeps the reading line in place when the list is redrawn unchanged", () => {
    const anchor = { id: 5, offset: -40 };
    expect(anchorScrollDelta(anchor, -40, 0)).toBe(0);
  });

  it("scrolls back by the same amount a message above grew or shrank", () => {
    // 위쪽 글(#3)이 다시 900px 만큼 펼쳐지며 기준점 글이 그만큼 아래로 밀린 경우
    expect(anchorScrollDelta({ id: 5, offset: -40 }, 860, 0)).toBe(900);
    // 반대로 위쪽 글이 접혀 기준점 글이 900px 위로 올라간 경우
    expect(anchorScrollDelta({ id: 5, offset: -40 }, -940, 0)).toBe(-900);
  });

  it("ignores a missing anchor or a nonsense measurement", () => {
    expect(anchorScrollDelta(null, 100, 0)).toBe(0);
    expect(anchorScrollDelta({ id: 5, offset: -40 }, Number.NaN, 0)).toBe(0);
  });
});

describe("regression: reading an expanded message when a new message arrives", () => {
  it("keeps both the expansion and the reading position", () => {
    const view = createMessageViewState();
    const box = { scrollTop: 1800, scrollHeight: 3600, clientHeight: 600 };
    // 사용자가 #5 를 펼치고 그 아래 #7 을 읽는 중 — 맨 아래가 아니다.
    view.setExpanded(5, true);
    expect(isNearBottom(box)).toBe(false);

    // 다시 그리기 전: 화면 위쪽을 걸친 글은 #6, 그 위로 30px 잘려 있다.
    const anchor = pickScrollAnchor(
      [
        { id: 4, top: -800 },
        { id: 5, top: -300 },
        { id: 6, top: -30 },
        { id: 7, top: 260 },
      ],
      0,
    );
    expect(anchor).toEqual({ id: 6, offset: -30 });

    // 새 글 #8 이 아래에 붙고, 펼친 #5 는 그대로 펼쳐진 채 다시 그려진다.
    const afterRedraw = { scrollTop: 1800, scrollHeight: 3800, clientHeight: 600 };
    expect(view.isExpanded(5)).toBe(true);
    expect(isNearBottom(afterRedraw)).toBe(false);

    // 기준점 #6 은 그대로 같은 자리 → 스크롤을 옮기지 않는다.
    expect(anchorScrollDelta(anchor, -30, 0)).toBe(0);
    expect(afterRedraw.scrollTop).toBe(1800);

    // 새 글을 알리되 화면은 끌어내리지 않는다.
    view.addUnread(1);
    expect(view.unreadCount()).toBe(1);
  });

  it("still follows the new message when the reader is already at the bottom", () => {
    const view = createMessageViewState();
    const box = { scrollTop: 3000, scrollHeight: 3600, clientHeight: 600 };
    expect(isNearBottom(box)).toBe(true);
    expect(view.unreadCount()).toBe(0);
  });
});
