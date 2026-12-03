/* 예지 비서실 대시보드 — kaina office 안에서 도는 화면 스크립트
 * - 엄격 CSP(script-src 'self') 때문에 이 파일은 외부 파일 하나로만 둡니다.
 * - 마크업에는 인라인 style·이벤트 속성을 쓰지 않습니다. 위치·진행률은 이 파일에서
 *   CSSOM(pin.style.left 등)으로만 지정합니다. (style 속성 파싱이 아니라 CSSOM 호출)
 * - 데이터는 같은 폴더의 data.json 한 장입니다. 매일 아침 이 파일만 갱신하면 화면이 바뀝니다. */

'use strict';

const DATA_URL = '/dashboard/data.json';
const ASSET_BASE = '/dashboard/';

const TABS = [
  { id: 'office',   label: '오피스',    icon: '🏠' },
  { id: 'schedule', label: '일정·알림', icon: '📌' },
  { id: 'blog',     label: '블로그실',  icon: '✍️' },
  { id: 'travel',   label: '여행·생활', icon: '🧳' },
  { id: 'ai',       label: 'AI 허브',   icon: '🤖' },
];

/* data.json을 읽지 못했을 때만 쓰는 최소 샘플 */
const FALLBACK = {
  meta: { owner: '예지', title: '예지 비서실', snapshot: new Date().toISOString(), snapshotNote: 'data.json을 읽지 못해 샘플로 표시 중' },
  map: {
    image: './room.png',
    caption: '방 안을 눌러 각 파트로 이동하세요',
    pins: [
      { id: 'pin-schedule', tab: 'schedule', label: '일정·알림', spot: '코르크보드',   x: 18.5, y: 37.5, tone: 'rose'  },
      { id: 'pin-blog',     tab: 'blog',     label: '블로그실',  spot: '노트북·카메라', x: 17.0, y: 56.5, tone: 'mint'  },
      { id: 'pin-travel',   tab: 'travel',   label: '여행·생활', spot: '책장',         x: 39.0, y: 26.5, tone: 'amber' },
      { id: 'pin-ai',       tab: 'ai',       label: 'AI 허브',   spot: '모니터',       x: 66.5, y: 40.0, tone: 'sky'   },
    ],
  },
  alerts: [{ text: '샘플 데이터로 표시 중입니다', tone: 'slate' }],
  tabs: {
    schedule: { headline: '일정·알림', sub: '코르크보드 · 진행 중인 생활 트랙', groups: [
      { title: '진행 중', items: [
        { id: 'f1', title: '성당 혼배 모니터링', status: '진행중', tone: 'rose', icon: '⛪', summary: '본당 혼배 가능일 확인 중.', meta: ['서류 3종'], detail: { body: 'data.json을 불러오면 실제 내용이 표시됩니다.' } },
      ] },
    ] },
    blog: { headline: '블로그실', sub: "피클 2 전담 · 네이버 블로그 '예지하다'", groups: [
      { title: '12월 챌린지', items: [
        { id: 'f2', title: '세시간전 12월 챌린지', status: '진행중', tone: 'mint', icon: '✍️', summary: '총 3편 작성 예정.', meta: ['3편'], detail: { body: 'data.json을 불러오면 실제 내용이 표시됩니다.' } },
      ] },
    ] },
    travel: { headline: '여행·생활', sub: '책장 · 여행과 생활 관리', groups: [
      { title: '베트남 가족여행', items: [
        { id: 'f3', title: '12월 베트남 가족여행', status: '예약 완료', tone: 'amber', icon: '✈️', summary: '12/15 ~ 12/29.', meta: ['항공', '숙소'], detail: { body: 'data.json을 불러오면 실제 내용이 표시됩니다.' } },
      ] },
    ] },
    ai: { headline: 'AI 허브', sub: '모니터 · 역할 분담 현황판', groups: [
      { title: '비서실 구성', items: [
        { id: 'f4', title: '달이 (피클1 · 총괄)', status: '가동중', tone: 'amber', icon: '🌙', summary: '생활·일정·결혼·여행 총괄.', meta: ['총괄'], detail: { body: 'data.json을 불러오면 실제 내용이 표시됩니다.' } },
      ] },
    ] },
  },
};

const state = { tab: 'office', data: null, live: false, checks: {}, loadError: '' };

/* ---------- 도우미 ---------- */
const $ = (sel, root = document) => root.querySelector(sel);

const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));

const TONES = ['rose', 'amber', 'mint', 'sky', 'violet', 'slate', 'red'];
const toneName = (tone) => (TONES.includes(tone) ? tone : 'slate');
const toneClass = (tone) => 'tone-' + toneName(tone);

function assetUrl(value, fallback) {
  const raw = String(value || fallback || '').trim();
  if (!raw) return '';
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  return ASSET_BASE + raw.replace(/^\.?\//, '');
}

function midnight(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function ddayOf(dateStr) {
  if (!dateStr) return null;
  const when = new Date(dateStr + (String(dateStr).length <= 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(when.getTime())) return null;
  const diff = Math.round((midnight(when) - midnight(new Date())) / 86400000);
  return { diff, text: diff === 0 ? 'D-DAY' : diff > 0 ? 'D-' + diff : 'D+' + Math.abs(diff) };
}

function fmtDate(value) {
  if (!value) return '';
  const date = new Date(value + (String(value).length <= 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(date.getTime())) return String(value);
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
  return (date.getMonth() + 1) + '.' + date.getDate() + '(' + weekday + ')';
}

function fmtSnapshot(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return value ? String(value) : '';
  const pad = (n) => String(n).padStart(2, '0');
  return pad(date.getMonth() + 1) + '.' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

/* ---------- 체크 상태(브라우저별 로컬 저장, 예전 kaina-s-office와 같은 키) ---------- */
const CHECK_KEY = 'yeji.secretariat.checks.v1';

function loadChecks() {
  try { return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') || {}; } catch (error) { return {}; }
}
function saveChecks() {
  try { localStorage.setItem(CHECK_KEY, JSON.stringify(state.checks)); } catch (error) { /* 저장 실패는 무시 */ }
}
function isDone(itemId, index, fallback) {
  const saved = state.checks[itemId + '#' + index];
  return saved === undefined ? Boolean(fallback) : Boolean(saved);
}
function setDone(itemId, index, done) {
  state.checks[itemId + '#' + index] = Boolean(done);
  saveChecks();
}

/* ---------- 데이터 조회 ---------- */
function itemsOf(tabId) {
  const tab = state.data && state.data.tabs ? state.data.tabs[tabId] : null;
  if (!tab) return [];
  return (tab.groups || []).flatMap((group) => group.items || []);
}

function findItem(id) {
  const tabs = (state.data && state.data.tabs) || {};
  for (const key of Object.keys(tabs)) {
    const hit = itemsOf(key).find((item) => item.id === id);
    if (hit) return hit;
  }
  return null;
}

function checkStat(item) {
  const list = (item && item.detail && item.detail.checklist) || [];
  if (!list.length) return null;
  const done = list.filter((entry, index) => isDone(item.id, index, entry.done)).length;
  return { done, total: list.length };
}

/* ---------- 위치·진행률 (CSP: 마크업 style 속성 대신 CSSOM으로만) ---------- */
function placeDynamic(root) {
  const scope = root || document;
  scope.querySelectorAll('.pin').forEach((pin) => {
    const x = Number(pin.dataset.x);
    const y = Number(pin.dataset.y);
    pin.style.left = (Number.isFinite(x) ? x : 50) + '%';
    pin.style.top = (Number.isFinite(y) ? y : 50) + '%';
  });
  scope.querySelectorAll('.bar-fill[data-progress]').forEach((fill) => {
    const value = Math.max(0, Math.min(100, Number(fill.dataset.progress) || 0));
    fill.style.width = value + '%';
  });
}

/* ---------- 마크업 ---------- */
function badge(item) {
  if (!item || !item.status) return '';
  return '<span class="badge ' + toneClass(item.tone) + '">' + esc(item.status) + '</span>';
}

function cardHTML(item) {
  const dd = ddayOf(item.date);
  const stat = checkStat(item);
  const tone = toneClass(item.tone);
  const meta = (item.meta || []).map((entry) => '<span class="chip">' + esc(entry) + '</span>').join('');
  const hasFoot = Boolean(dd) || item.progress != null || Boolean(stat);
  const foot = hasFoot
    ? '<span class="item-foot">' +
        (dd
          ? '<span class="badge ' + tone + '">' + esc(dd.text) + '</span>' +
            '<span class="date-label">' + esc(item.dateLabel || '') + ' ' + esc(fmtDate(item.date)) + '</span>'
          : '') +
        (stat
          ? '<span class="foot-right"><span class="check-count">체크 ' + stat.done + '/' + stat.total + '</span></span>'
          : '') +
        (item.progress != null && !stat
          ? '<span class="foot-right"><span class="bar"><span class="bar-fill" data-progress="' + esc(item.progress) + '"></span></span>' +
            '<span class="progress-num">' + esc(item.progress) + '%</span></span>'
          : '') +
      '</span>'
    : '';
  return '<button type="button" class="item item-hover ' + tone + '" data-open="' + esc(item.id) + '">' +
    '<span class="item-top">' +
      '<span class="item-icon">' + esc(item.icon || '•') + '</span>' +
      '<span class="item-main">' +
        '<span class="item-head">' +
          '<span class="item-title">' + esc(item.title) + '</span>' +
          badge(item) +
        '</span>' +
        (item.summary ? '<span class="item-summary">' + esc(item.summary) + '</span>' : '') +
        (meta ? '<span class="item-meta">' + meta + '</span>' : '') +
      '</span>' +
    '</span>' + foot +
  '</button>';
}

function groupHTML(group) {
  return '<section class="section">' +
    '<div class="section-head">' +
      '<h2 class="section-title">' + esc(group.title) + '</h2>' +
      (group.caption ? '<span class="section-caption">' + esc(group.caption) + '</span>' : '') +
    '</div>' +
    '<div class="cards">' + (group.items || []).map(cardHTML).join('') + '</div>' +
  '</section>';
}

function renderTabs() {
  const bar = $('#tabbar');
  if (!bar) return;
  bar.innerHTML = TABS.map((tab) =>
    '<button type="button" class="tab" role="tab" data-tab="' + tab.id + '" ' +
      'aria-selected="' + (state.tab === tab.id ? 'true' : 'false') + '">' +
      '<span aria-hidden="true">' + tab.icon + '</span> ' + esc(tab.label) +
    '</button>').join('');
}

/* ---------- 오피스 ---------- */
function renderOffice() {
  const data = state.data || FALLBACK;
  const counts = TABS.filter((tab) => tab.id !== 'office').map((tab) => ({
    ...tab, count: itemsOf(tab.id).length,
  }));
  const parts = counts.filter((entry) => entry.count > 0).length;

  const alerts = (data.alerts || []).map((entry) =>
    '<span class="badge ' + toneClass(entry.tone) + '">' + esc(entry.text) + '</span>').join('');

  const countCards = counts.map((entry) =>
    '<button type="button" class="count" data-goto="' + entry.id + '">' +
      '<span class="count-head"><span aria-hidden="true">' + entry.icon + '</span><span>' + esc(entry.label) + '</span></span>' +
      '<span class="count-num"><strong>' + entry.count + '</strong><span>건</span></span>' +
    '</button>').join('');

  const pins = ((data.map && data.map.pins) || []).map((pin) =>
    '<button type="button" class="pin ' + toneClass(pin.tone) + '" data-goto="' + esc(pin.tab) + '" ' +
      'data-x="' + esc(pin.x) + '" data-y="' + esc(pin.y) + '" aria-label="' + esc(pin.label) + '">' +
      '<span class="pin-ring" aria-hidden="true"></span>' +
      '<span class="pin-dot" aria-hidden="true">' + esc(iconOf(pin.tab)) + '</span>' +
      '<span class="pin-label">' + esc(pin.label) + '</span>' +
    '</button>').join('');

  const pinLinks = ((data.map && data.map.pins) || []).map((pin) =>
    '<button type="button" class="pinlink ' + toneClass(pin.tone) + '" data-goto="' + esc(pin.tab) + '">' +
      '<span class="pinlink-dot" aria-hidden="true"></span>' +
      '<span class="pinlink-text">' +
        '<span class="pinlink-label">' + esc(pin.label) + '</span>' +
        '<span class="pinlink-spot">' + esc(pin.spot || '') + '</span>' +
      '</span>' +
    '</button>').join('');

  const caption = (data.map && data.map.caption) || '';
  const image = assetUrl(data.map && data.map.image, 'room.png');

  $('#view').innerHTML =
    '<div class="fade-in">' +
      '<section class="card pad mt-2">' +
        '<div class="row"><span class="label-xs">WORKSPACE</span>' +
          '<span class="small faint foot-right">' + esc(fmtDate(new Date().toISOString().slice(0, 10))) + '</span>' +
        '</div>' +
        '<h2 class="t-h2">' + esc((data.meta && data.meta.owner) || '예지') + ' 님, 오늘 챙길<br>' +
          '<span class="accent-text">' + parts + '개 파트</span>가 준비돼 있어요</h2>' +
        (alerts ? '<div class="alerts">' + alerts + '</div>' : '') +
        '<div class="counts">' + countCards + '</div>' +
      '</section>' +
      '<section class="card pad mt-3">' +
        '<div class="map-head"><span class="label-xs">OFFICE MAP</span>' +
          '<span class="small faint" >' + esc(caption) + '</span>' +
        '</div>' +
        '<div class="maproom">' +
          '<img src="' + esc(image) + '" alt="예지 비서실 방 일러스트" draggable="false">' +
          pins +
        '</div>' +
        '<div class="pinlinks">' + pinLinks + '</div>' +
      '</section>' +
    '</div>';

  placeDynamic($('#view'));
}

function iconOf(tabId) {
  const hit = TABS.find((tab) => tab.id === tabId);
  return hit ? hit.icon : '📍';
}

/* ---------- 일반 탭 ---------- */
function renderTab(tabId) {
  const tab = state.data && state.data.tabs ? state.data.tabs[tabId] : null;
  if (!tab) {
    $('#view').innerHTML = '<p class="empty">데이터가 없습니다.</p>';
    return;
  }
  const total = itemsOf(tabId).length;
  $('#view').innerHTML =
    '<div class="fade-in">' +
      '<section class="card pad mt-2">' +
        '<div class="row"><span class="label-xs">' + esc(tab.code || String(tab.headline || '').toUpperCase()) + '</span>' +
          '<span class="foot-right"><span class="badge tone-amber">' + total + '건</span></span>' +
        '</div>' +
        '<h2 class="t-h3">' + esc(tab.headline || '') + '</h2>' +
        '<p class="t-body">' + esc(tab.sub || '') + '</p>' +
      '</section>' +
      (tab.groups || []).map(groupHTML).join('') +
    '</div>';
  placeDynamic($('#view'));
}

function render() {
  renderTabs();
  if (state.tab === 'office') renderOffice();
  else renderTab(state.tab);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goTab(tabId) {
  if (!TABS.some((tab) => tab.id === tabId)) return;
  state.tab = tabId;
  try {
    const url = new URL(location.href);
    if (tabId === 'office') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tabId);
    history.replaceState(history.state, '', url);
  } catch (error) { /* file:// 등에서는 주소를 못 바꿔도 화면은 바뀐다 */ }
  render();
}

/* ---------- 바텀시트 ---------- */
function sheetHTML(item) {
  const dd = ddayOf(item.date);
  const detail = item.detail || {};
  const stat = checkStat(item);
  const tone = toneClass(item.tone);

  const facts = (detail.facts || []).map((fact) =>
    '<div class="fact"><span class="fact-k">' + esc(fact.k) + '</span>' +
      '<span class="fact-v">' + esc(fact.v) + '</span></div>').join('');

  const checklist = (detail.checklist || []).map((entry, index) => {
    const done = isDone(item.id, index, entry.done);
    return '<button type="button" class="checkitem" data-check="' + index + '" data-item="' + esc(item.id) + '" ' +
      'data-done="' + (done ? '1' : '0') + '">' +
      '<span class="checkbox" aria-hidden="true">' + (done ? '✓' : '') + '</span>' +
      '<span class="checktext">' + esc(entry.text) + '</span></button>';
  }).join('');

  const links = (detail.links || []).map((link) =>
    '<a class="link-row" href="' + esc(link.url) + '" target="_blank" rel="noopener noreferrer">' +
      '<span aria-hidden="true">🔗</span>' +
      '<span>' + esc(link.label) + '</span>' +
      '<span class="link-arrow" aria-hidden="true">↗</span>' +
    '</a>').join('');

  return '<div class="sheet-head">' +
      '<span class="sheet-icon ' + tone + '">' + esc(item.icon || '•') + '</span>' +
      '<div class="sheet-main">' +
        '<h2 class="sheet-title" id="sheetTitle">' + esc(item.title) + '</h2>' +
        '<span class="sheet-badges">' +
          badge(item) +
          (dd ? '<span class="badge ' + tone + '">' + esc(dd.text) + '</span>' : '') +
          (item.date ? '<span class="date-label">' + esc(item.dateLabel || '') + ' ' + esc(fmtDate(item.date)) + '</span>' : '') +
        '</span>' +
      '</div>' +
      '<button type="button" class="sheet-close" id="sheetClose" aria-label="닫기">✕</button>' +
    '</div>' +
    (item.progress != null
      ? '<div class="sheet-progress ' + tone + '"><span class="bar"><span class="bar-fill" data-progress="' + esc(item.progress) + '"></span></span>' +
        '<span class="progress-num">' + esc(item.progress) + '%</span></div>'
      : '') +
    (detail.body ? '<p class="sheet-body-text">' + esc(detail.body) + '</p>' : '') +
    (facts ? '<div class="facts">' + facts + '</div>' : '') +
    (checklist
      ? '<div class="checklist"><div class="checklist-head"><span class="label-xs">CHECKLIST</span>' +
        '<span class="checklist-count" id="checkCount">' + stat.done + '/' + stat.total + ' 완료</span></div>' +
        '<div class="checklist-items">' + checklist + '</div></div>'
      : '') +
    (item.memo
      ? '<div class="memo"><div class="memo-head"><span aria-hidden="true">📝</span><span class="label-xs">MEMO</span></div>' +
        '<p>' + esc(item.memo) + '</p></div>'
      : '') +
    (links ? '<div class="links"><span class="label-xs">LINKS</span>' + links + '</div>' : '') +
    '<button type="button" class="sheet-done" id="sheetDone">닫기</button>';
}

let sheetPushed = false;

function openSheet(itemId) {
  const item = findItem(itemId);
  const sheet = $('#sheet');
  if (!item || !sheet) return;
  if (!sheetPushed) {
    try { history.pushState({ sheet: itemId }, ''); sheetPushed = true; } catch (error) { /* 무시 */ }
  }
  $('#sheetBody').innerHTML = sheetHTML(item);
  $('#sheetBody').scrollTop = 0;
  placeDynamic($('#sheetBody'));
  sheet.classList.add('open');
  $('#backdrop').classList.add('open');
  document.body.classList.add('sheet-open');
}

function closeSheet(fromPop) {
  const sheet = $('#sheet');
  if (!sheet || !sheet.classList.contains('open')) return;
  if (sheetPushed && !fromPop) { sheetPushed = false; history.back(); return; }
  sheetPushed = false;
  sheet.classList.remove('open');
  $('#backdrop').classList.remove('open');
  document.body.classList.remove('sheet-open');
  if (state.tab === 'office') renderOffice();
  else renderTab(state.tab);
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (tab) { goTab(tab.dataset.tab); return; }

  const go = event.target.closest('[data-goto]');
  if (go) { goTab(go.dataset.goto); return; }

  const open = event.target.closest('[data-open]');
  if (open) { openSheet(open.dataset.open); return; }

  const check = event.target.closest('[data-check]');
  if (check) {
    const index = Number(check.dataset.check);
    const itemId = check.dataset.item;
    const nowDone = check.dataset.done === '1';
    setDone(itemId, index, !nowDone);
    check.dataset.done = nowDone ? '0' : '1';
    const box = check.querySelector('.checkbox');
    if (box) box.textContent = nowDone ? '' : '✓';
    const item = findItem(itemId);
    const stat = item ? checkStat(item) : null;
    const counter = document.getElementById('checkCount');
    if (counter && stat) counter.textContent = stat.done + '/' + stat.total + ' 완료';
    return;
  }

  if (event.target.closest('#sheetClose') || event.target.closest('#sheetDone') || event.target.id === 'backdrop') {
    closeSheet();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSheet();
});

window.addEventListener('popstate', () => closeSheet(true));

/* 시트를 아래로 끌어 닫기 */
(function enableSwipeClose() {
  const sheet = document.getElementById('sheet');
  if (!sheet) return;
  let startY = null;
  let moved = 0;
  sheet.addEventListener('touchstart', (event) => {
    const body = document.getElementById('sheetBody');
    if (body && body.scrollTop > 2 && !event.target.closest('#grabber')) return;
    startY = event.touches[0].clientY;
    moved = 0;
    sheet.style.transition = 'none';
  }, { passive: true });
  sheet.addEventListener('touchmove', (event) => {
    if (startY === null) return;
    moved = Math.max(0, event.touches[0].clientY - startY);
    sheet.style.transform = 'translateY(' + moved + 'px)';
  }, { passive: true });
  sheet.addEventListener('touchend', () => {
    if (startY === null) return;
    sheet.style.transition = '';
    sheet.style.transform = '';
    if (moved > 90) closeSheet();
    startY = null;
  });
})();

/* ---------- 부팅 ---------- */
function paintMeta() {
  const meta = (state.data && state.data.meta) || {};
  document.title = (meta.title || '예지 비서실') + ' · kaina office';
  const titleNode = $('#brandTitle');
  if (titleNode) titleNode.textContent = meta.title || '예지 비서실';
  const subNode = $('#headerSub');
  if (subNode) subNode.textContent = meta.snapshotNote || '오늘의 브리핑';
  const timeNode = $('#snapshotTime');
  if (timeNode) timeNode.textContent = fmtSnapshot(meta.snapshot);
  const footNode = $('#footNote');
  if (footNode) {
    footNode.textContent = state.live
      ? '예지 비서실 · data.json 기준 ' + fmtSnapshot(meta.snapshot)
      : 'data.json을 읽지 못해 내장 샘플로 표시 중 — ' + state.loadError;
  }
  if (!state.live) {
    const snap = $('#snapshotBadge');
    if (snap) snap.classList.add('is-stale');
  }
}

function initialTab() {
  try {
    const want = new URLSearchParams(location.search).get('tab');
    if (want && TABS.some((tab) => tab.id === want)) return want;
  } catch (error) { /* 무시 */ }
  return 'office';
}

async function boot() {
  state.checks = loadChecks();
  state.tab = initialTab();
  try {
    const response = await fetch(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!data || !data.tabs) throw new Error('data.json 형식이 아닙니다');
    state.data = data;
    state.live = true;
  } catch (error) {
    state.loadError = error && error.message ? error.message : String(error);
    state.data = FALLBACK;
    state.live = false;
  }
  paintMeta();
  render();
}

boot();
