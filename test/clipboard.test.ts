// 말풍선 원문 복사: 화면에 그린 HTML이 아니라 서버가 저장한 원문(마크다운 기호 포함)을 그대로 넘긴다.
import { describe, expect, it } from "vitest";
import { copyPlainText } from "../public/js/clipboard.js";

const RAW = [
  "# 주간 블로그 초안",
  "",
  "아래는 **오늘 정리한** 항목입니다.",
  "",
  "1. 첫 번째 항목",
  "2. [참고 링크](https://example.com/post?id=7)",
  "",
  "```js",
  "const draft = \"원문\";",
  "```",
].join("\n");

describe("copyPlainText", () => {
  it("passes the stored raw markdown text to the Clipboard API unchanged", async () => {
    const written: string[] = [];
    const ok = await copyPlainText(RAW, {
      navigator: { clipboard: { writeText: async (value: string) => { written.push(value); } } },
    });
    expect(ok).toBe(true);
    expect(written).toEqual([RAW]);
    expect(written[0]).toContain("**오늘 정리한**");
    expect(written[0]).toContain("# 주간 블로그 초안");
    expect(written[0]).toContain("[참고 링크](https://example.com/post?id=7)");
  });

  it("falls back to a hidden textarea when the Clipboard API is unavailable", async () => {
    const area = {
      value: "",
      style: {} as Record<string, string>,
      attrs: {} as Record<string, string>,
      setAttribute(name: string, value: string) { this.attrs[name] = value; },
      focus() {},
      select() {},
      setSelectionRange(from: number, to: number) { this.range = [from, to]; },
      range: null as null | [number, number],
      removed: false,
      remove() { this.removed = true; },
    };
    const commands: string[] = [];
    const document = {
      body: { appendChild() {} },
      createElement(tag: string) { expect(tag).toBe("textarea"); return area; },
      execCommand(command: string) { commands.push(command); return true; },
    };
    const ok = await copyPlainText(RAW, { navigator: {}, document });
    expect(ok).toBe(true);
    expect(commands).toEqual(["copy"]);
    expect(area.value).toBe(RAW);
    expect(area.range).toEqual([0, RAW.length]);
    expect(area.removed).toBe(true);
  });

  it("reports failure when neither the Clipboard API nor the fallback works", async () => {
    const ok = await copyPlainText(RAW, {
      navigator: { clipboard: { writeText: async () => { throw new Error("denied"); } } },
      document: {
        body: { appendChild() {} },
        createElement: () => ({
          value: "", style: {}, setAttribute() {}, focus() {}, select() {}, remove() {},
        }),
        execCommand: () => false,
      },
    });
    expect(ok).toBe(false);
  });

  it("returns false without a document when the Clipboard API is missing", async () => {
    expect(await copyPlainText(RAW, { navigator: {} })).toBe(false);
  });
});
