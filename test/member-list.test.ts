// 참가자 목록: 폐기된 자리는 기본 목록과 인원 수에서 빠지고, '폐기된 참가자 보기'로만 보인다.
import { describe, expect, it } from "vitest";
import { splitMembers } from "../public/js/member-list.js";

type Row = { name: string; revoked?: boolean };

describe("splitMembers", () => {
  it("keeps only active participants in the default list and count", () => {
    const rows: Row[] = [
      { name: "공간 주인" },
      { name: "달이" },
      { name: "노트북", revoked: true },
    ];
    const { active, revoked } = splitMembers(rows);
    expect(active.map((p) => p.name)).toEqual(["공간 주인", "달이"]);
    expect(revoked.map((p) => p.name)).toEqual(["노트북"]);
  });

  it("tolerates a missing, malformed or half-empty roster", () => {
    for (const value of [undefined, null, [], "nope", {}]) {
      expect(splitMembers(value as unknown as Row[])).toEqual({ active: [], revoked: [] });
    }
    const rows = [null, { name: "달이" }, { name: "노트북", revoked: true }] as unknown as Row[];
    expect(splitMembers(rows)).toEqual({
      active: [{ name: "달이" }],
      revoked: [{ name: "노트북", revoked: true }],
    });
  });
});
