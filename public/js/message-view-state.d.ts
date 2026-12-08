export const NEAR_BOTTOM_PX: number;

export type ScrollMetrics = { scrollTop: number; scrollHeight: number; clientHeight: number };
export type ScrollAnchor = { id: string | number; offset: number };

export function isNearBottom(metrics: ScrollMetrics, threshold?: number): boolean;

export function createMessageViewState(): {
  isExpanded(id: string | number): boolean;
  setExpanded(id: string | number, expanded: boolean): void;
  expandedIds(): number[];
  retain(ids: Iterable<string | number>): void;
  unreadCount(): number;
  addUnread(count: number): void;
  clearUnread(): void;
  clear(): void;
};

export function pickScrollAnchor(
  items: ReadonlyArray<{ id: string | number; top: number }> | null | undefined,
  boxTop: number,
): ScrollAnchor | null;

export function anchorScrollDelta(
  anchor: ScrollAnchor | null | undefined,
  anchorTopNow: number,
  boxTop: number,
): number;
