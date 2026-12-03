# 예지 비서실 대시보드 (`/dashboard`)

kaina office 안에서 여는 개인 대시보드입니다. 화면과 데이터를 나눠 두어서, 매일 아침 데이터 파일
한 장만 바꾸면 화면이 그대로 갱신됩니다.

## 파일

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 틀 (엄격 CSP 때문에 인라인 script·style 없음) |
| `dashboard.css` | 모든 스타일 |
| `dashboard.js` | 렌더링·바텀시트·체크리스트(브라우저 localStorage `yeji.secretariat.checks.v1`) |
| `data.json` | 화면에 그리는 데이터 한 장 |
| `room.png` | 오피스 지도 그림 (`data.json.map.image`가 가리킴) |
| `cat.png` | 상단 프로필 그림 |

## 갱신 방법

1. `data.json`만 새 내용으로 바꿔 이 폴더에 올립니다.
   - `meta`(owner·title·snapshot·snapshotNote), `map`(image·caption·pins[{tab,label,spot,x,y,tone}]),
     `alerts`[{text,tone}], `tabs.{schedule,blog,travel,ai}`(code·headline·sub·groups[{title,caption,items}]).
2. 아이템 형식: `{ id, title, status, tone, icon, date, dateLabel, summary, meta[], progress,
   memo, detail{ body, facts[{k,v}], checklist[{text,done}], links[{label,url}] } }`.
3. `tone`은 `rose · amber · mint · sky · violet · slate · red` 중 하나입니다.
4. 경로 규칙: 화면은 `/dashboard`, 데이터는 `/dashboard/data.json`. `map.image`는 `./room.png`처럼
   상대 경로로 두어도 `/dashboard/room.png`로 풀립니다.

## 지켜야 할 것

- kaina office는 `default-src 'self'`, `script-src 'self'`, `connect-src 'self'`,
  `img-src 'self' blob:` CSP로 자산을 내려줍니다. 그래서 **인라인 `<script>`·`<style>`·`style="…"`
  속성과 외부 CDN을 쓰지 않습니다.** 위치·진행률 같은 동적 값은 `dashboard.js`에서 CSSOM
  (`element.style.left` 등)으로만 지정합니다.
- 이 폴더는 정적 자산일 뿐이고, 방·API(`/r/...`)·`/api/...` 동작에는 관여하지 않습니다.
