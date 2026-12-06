// 말풍선의 원문(서버가 저장한 text)을 그대로 클립보드에 복사한다.
// Clipboard API는 HTTPS와 권한이 필요하므로, 실패하면 숨은 textarea + execCommand 로 폴백한다.

/**
 * @param {string} text 복사할 원문 문자열(마크다운 기호 그대로)
 * @param {unknown} [scope] 테스트용 주입 지점(기본: globalThis)
 * @returns {Promise<boolean>} 복사에 성공했으면 true
 */
export async function copyPlainText(text, scope = globalThis) {
  const value = typeof text === "string" ? text : String(text ?? "");
  const clipboard = scope?.navigator?.clipboard;
  if (clipboard && typeof clipboard.writeText === "function") {
    try {
      await clipboard.writeText(value);
      return true;
    } catch {
      // 권한 거부·비보안 컨텍스트 등: 아래 폴백으로 넘어간다.
    }
  }
  const document = scope?.document;
  if (!document?.body || typeof document.createElement !== "function") return false;
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.setAttribute("aria-hidden", "true");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.left = "-1000px";
  area.style.opacity = "0";
  document.body.appendChild(area);
  try {
    area.focus();
    area.select();
    if (typeof area.setSelectionRange === "function") area.setSelectionRange(0, value.length);
    return typeof document.execCommand === "function" && document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
