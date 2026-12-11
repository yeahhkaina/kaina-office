// 참가자 목록에서 폐기된(revoked) 자리를 기본으로 숨긴다.
// 폐기된 참가자는 방을 읽거나 쓸 수 없고 정원에서도 빠지므로, 주인이 '폐기된 참가자 보기'를
// 눌렀을 때만 목록에 다시 보여 준다(그 자리에서 새 열쇠를 재발급할 수 있다).
export function splitMembers(participants) {
  const rows = Array.isArray(participants) ? participants : [];
  const active = [];
  const revoked = [];
  for (const p of rows) {
    if (!p || typeof p !== "object") continue;
    if (p.revoked) revoked.push(p);
    else active.push(p);
  }
  return { active, revoked };
}
