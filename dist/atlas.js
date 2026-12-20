import {escapeHTML as h, icon} from './ui/shared.js';
import {themeButton} from './ui/theme.js';
import {findJobRecord, jobPageHTML, jobResultsHTML} from './atlas-jobs.js?v=4a9953345e19';
import {jobEmblemHTML, jobGlyph} from './atlas-job-icons.js?v=92ae2f317346';

const MODE_KEY = 'npsc.atlas.layout-mode:v2';
const WIDTH_KEY = 'npsc.atlas.layout-width:v1';
const FONT_KEY = 'npsc.atlas.font-size:v1';
const ROSTER_VIEW_KEY = 'npsc.atlas.roster-view:v1';

const WIDTH_OPTIONS = [
  {id: 'full', label: '전체', short: '전체', maxWidth: 'none'},
  {id: 'wide', label: '넓음 1600px', short: '1600', maxWidth: '1600px'},
  {id: 'normal', label: '보통 1400px', short: '1400', maxWidth: '1400px'},
  {id: 'narrow', label: '좁게 1200px', short: '1200', maxWidth: '1200px'},
];
const FONT_SIZES = [12, 13, 14, 15, 16, 17, 18, 20];

const CATEGORY_META = {
  home: {code: '00 IDX', label: '브리핑'},
  world: {code: '01 WLD', label: '세계'},
  cities: {code: '02 CTY', label: '도시'},
  society: {code: '03 SOC', label: '사회'},
  systems: {code: '04 SYS', label: '시스템'},
  people: {code: '05 NPC', label: '인물'},
  jobs: {code: '06 JOB', label: '직업'},
  events: {code: '07 EVT', label: '종루 소식'},
};

const CITY_TIERS = {
  bellgate: {code: '00F', zone: '탑 바깥', exits: ['redforge', 'orchardfold']},
  orchardfold: {code: '00W', zone: '탑 바깥 · 들녘', exits: ['bellgate', 'fourways', 'windmane']},
  redforge: {code: '01F', zone: '하층', exits: ['bellgate', 'sailport']},
  sailport: {code: '02F', zone: '중층', exits: ['redforge', 'floodgarden', 'cloudanchor']},
  floodgarden: {code: '03F', zone: '상층', exits: ['sailport']},
  fourways: {code: '00W', zone: '탑 바깥 · 갈림목', exits: ['orchardfold', 'sunveil', 'charwood', 'sumbi', 'feverbloom']},
  sunveil: {code: '00S', zone: '볕모래 사막', exits: ['fourways', 'cloudanchor', 'glimmercove', 'windmane']},
  charwood: {code: '00N', zone: '산군숲', exits: ['fourways', 'scalemere', 'snowcrest']},
  sumbi: {code: '00W', zone: '숨비 바다', exits: ['fourways', 'scalemere', 'glimmercove']},
  cloudanchor: {code: '00U', zone: '뜬섬 군도', exits: ['sailport', 'sunveil']},
  scalemere: {code: '00E', zone: '청린국', exits: ['charwood', 'sumbi', 'glowmarsh']},
  glimmercove: {code: '00B', zone: '잔잔만', exits: ['sumbi', 'sunveil']},
  snowcrest: {code: '00N', zone: '흰등성이 설산', exits: ['charwood', 'feverbloom']},
  glowmarsh: {code: '00M', zone: '물안개 저지대', exits: ['scalemere', 'feverbloom']},
  feverbloom: {code: '00R', zone: '닫힌 동쪽 대로', exits: ['fourways', 'snowcrest', 'glowmarsh']},
  windmane: {code: '00W', zone: '갈기 초원', exits: ['orchardfold', 'sunveil']},
};

// 인물의 출몰지와 고향은 cast.json에 둔다. 게임 encounter-casting도 같은 기록을 쓴다.
// 도시가 아닌 출몰지는 장소 칩 대신 이름표로 보인다.
const HAUNT_LABELS = {
  practice: '연습층',
  tower: '탑 원정로 · 0~100층',
  'tower-upper': '미답 원정로 · 101~200층',
  tower38: '38층 요양소',
};

const DESCRIPTIONS = {
  world: '탑을 오르는 사람과 그곳에 사는 사람이 같은 길을 어떻게 쓰는지 살펴본다.',
  cities: '탑 바깥 먼 땅의 마을부터 상층의 수몰 정원까지, 길을 따라 각 도시의 일상과 생업을 읽는다.',
  society: '길을 보수하고 곡물을 나누는 주민들의 약속과, 봉쇄선 너머에서 체제에 맞서는 움직임.',
  systems: '등반자의 판정부터 현장 준비와 동행에 이르기까지, 탑에서 통하는 규칙.',
  people: '도시와 탑에서 만나는 동료와 주민, 비공식 NPC의 내력과 인연을 함께 읽는다.',
  events: '게임의 종루 소식판에 정기적으로 올라오는 사건의 원고. 등반자가 수락한 사건만 이야기에 들어오고, 나머지는 등반자 없이 결말을 맞는다.',
};

const main = document.getElementById('main-content');
const topControls = document.getElementById('top-controls');
const root = document.documentElement;

let lore, cast, castContext, portraitByName, searchByName, codeByName, citiesByPerson, cityRoutes;
let filter = '';
let query = '';
let focusReading = false;
let currentRoute = {part: 'home', id: ''};
let jobs, jobRequest, jobError = false;
let jobQuery = '';
const JOB_VIEW_KEY = 'npsc.atlas.job-view:v1';
let jobView = (() => { try { return localStorage.getItem(JOB_VIEW_KEY) === 'tree' ? 'tree' : 'role'; } catch { return 'role'; } })();

let atlasMode = root.dataset.atlasMode === 'console' ? 'console' : 'reader';
let layoutWidth = WIDTH_OPTIONS.some(w => w.id === root.dataset.layoutWidth)
  ? root.dataset.layoutWidth
  : (atlasMode === 'reader' ? 'normal' : 'full');
let fontSize = (() => {
  const n = Number(localStorage.getItem(FONT_KEY));
  return FONT_SIZES.includes(n) ? n : 15;
})();
let rosterView = (() => {
  try { return localStorage.getItem(ROSTER_VIEW_KEY) === 'table' ? 'table' : 'cards'; }
  catch { return 'cards'; }
})();

const url = (part, id = '') => '#' + part + (id ? '/' + encodeURIComponent(id) : '');
const normalizeSearch = text => String(text ?? '').normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/gu, ' ').trim();
const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

function highlightText(text, rawQuery = query) {
  const raw = String(text ?? '');
  const terms = String(rawQuery ?? '').trim().split(/\s+/u).filter(Boolean);
  if (!terms.length || !raw) return h(raw);
  const pattern = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
  const re = new RegExp(pattern, 'giu');
  let out = '', last = 0, m;
  while ((m = re.exec(raw))) {
    if (m.index > last) out += h(raw.slice(last, m.index));
    out += `<mark class="search-hit">${h(m[0])}</mark>`;
    last = m.index + m[0].length;
    if (!m[0].length) re.lastIndex++;
  }
  return out + h(raw.slice(last));
}

function showToast(badge, message) {
  const host = document.getElementById('toast-container');
  if (!host) return;
  const toast = document.createElement('div');
  toast.className = 'dossier-toast';
  toast.innerHTML = `<span class="dossier-toast-badge dossier-mono">${h(badge)}</span><span>${h(message)}</span>`;
  host.replaceChildren(toast);
  clearTimeout(showToast.timer);
  const dismiss = () => {
    if (!toast.isConnected) return;
    if (reducedMotion()) { toast.remove(); return; }
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 160);
  };
  const arm = () => {
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(dismiss, 2400);
  };
  toast.addEventListener('pointerenter', () => clearTimeout(showToast.timer));
  toast.addEventListener('pointerleave', arm);
  arm();
}

function copyLinkButtonHTML() {
  return `<button type="button" class="stage-copy-btn dossier-mono" data-copy-link="" title="현재 문서 주소 복사">링크 복사</button>`;
}

function applyDisplayState() {
  root.dataset.atlasMode = atlasMode;
  root.dataset.layoutWidth = layoutWidth;
  const widthObj = WIDTH_OPTIONS.find(w => w.id === layoutWidth) || WIDTH_OPTIONS[0];
  root.style.setProperty('--layout-max-width', widthObj.maxWidth);
  root.style.setProperty('--atlas-body-size', fontSize + 'px');
}

function setAtlasMode(next) {
  if (next !== 'console' && next !== 'reader') return;
  if (atlasMode === next) return;
  atlasMode = next;
  focusReading = false;
  try { localStorage.setItem(MODE_KEY, atlasMode); } catch {}
  if (!localStorage.getItem(WIDTH_KEY)) {
    layoutWidth = atlasMode === 'reader' ? 'normal' : 'full';
  }
  applyDisplayState();
  renderTopControls();
  renderCurrentRoute(false);
  showToast(
    atlasMode === 'console' ? 'PROPOSAL A' : 'PROPOSAL B',
    atlasMode === 'console' ? '안 A · 3열 택티컬 아카이브 콘솔 모드' : '안 B · 2단 컴팩트 도시에 리포지토리 모드',
  );
}

function setLayoutWidth(next) {
  const found = WIDTH_OPTIONS.find(w => w.id === next);
  if (!found) return;
  layoutWidth = found.id;
  try { localStorage.setItem(WIDTH_KEY, layoutWidth); } catch {}
  applyDisplayState();
  syncDisplayControls();
  refreshAllScrollbars();
  showToast('LAYOUT', `화면 너비: ${found.label}`);
}

function setFontSize(next) {
  const num = Number(next);
  if (!FONT_SIZES.includes(num)) return;
  fontSize = num;
  try { localStorage.setItem(FONT_KEY, String(fontSize)); } catch {}
  applyDisplayState();
  syncDisplayControls();
  refreshAllScrollbars();
  showToast('FONT SIZE', `본문 글자 크기: ${fontSize}px`);
}

function syncDisplayControls() {
  document.querySelectorAll('[data-act="set-mode"]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === atlasMode));
  });
  document.querySelectorAll('[data-atlas-width]').forEach(sel => {
    if (sel.value !== layoutWidth) sel.value = layoutWidth;
  });
  document.querySelectorAll('[data-atlas-font]').forEach(sel => {
    if (sel.value !== String(fontSize)) sel.value = String(fontSize);
  });
}

function renderTopControls() {
  const widthOpts = WIDTH_OPTIONS.map(w =>
    `<option value="${h(w.id)}"${w.id === layoutWidth ? ' selected' : ''}>${h(w.short)}</option>`
  ).join('');
  const consoleBackBtn = atlasMode === 'console'
    ? `<button type="button" class="topbutton dossier-mono" data-act="set-mode" data-mode="reader" title="리더형 레이아웃으로 전환">READER</button>`
    : '';
  topControls.innerHTML = `
    ${consoleBackBtn}
    <label class="top-width-picker" title="헤더 및 본문 최대 가로 너비">
      <span class="dossier-mono top-picker-k">W</span>
      <select class="top-mini-select dossier-mono" data-atlas-width aria-label="화면 가로 너비">${widthOpts}</select>
    </label>
    <a class="topbutton top-play-btn dossier-mono" href="https://tommotomo.github.io/NPSC-Tower-Game/" target="_blank" rel="noopener noreferrer" title="NPSC · 탑 등반 플레이">PLAY ↗</a>
    ${themeButton()}
  `;
}

function fontPickerHTML() {
  const opts = FONT_SIZES.map(size =>
    `<option value="${size}"${size === fontSize ? ' selected' : ''}>${size}px</option>`
  ).join('');
  return `<label class="stage-font-picker" title="본문 글자 크기">
    <span class="dossier-mono stage-font-k">글자</span>
    <select class="stage-font-select dossier-mono" data-atlas-font aria-label="본문 글자 크기">${opts}</select>
  </label>`;
}

// 전용 풍경 그림이 있는 도시. 그림이 아직 없는 마을은 빈 이미지 대신 그림 자리를 비워 둔다.
// 모두 게임과 같은 고화질 장면판(1536×1024)이며, 자르지 않고 칸에 맞추는 일은 CSS(object-fit)에 맡긴다.
const CITY_ART = new Set(['bellgate', 'redforge', 'sailport', 'floodgarden', 'orchardfold', 'fourways', 'sunveil', 'charwood', 'sumbi', 'cloudanchor', 'scalemere', 'glimmercove', 'snowcrest', 'glowmarsh', 'feverbloom', 'windmane']);

function cityPicture(city, attrs = '') {
  if (!CITY_ART.has(city.id)) return '';
  return `<img src="./assets/${encodeURIComponent(city.id)}.webp" width="1536" height="1024" alt="${h(city.name + '의 풍경')}" ${attrs}>`;
}

// 인물 명부(목록 카드·인물 상세)에서는 배경을 지운 누끼 초상을 쓴다. 원본은 assets/portraits에 그대로 둔다.
function personImage(person, attrs = '', {cutout = false} = {}) {
  const unofficial = person.canon === false;
  const portrait = portraitByName.get(person.name);
  const asset = portrait?.asset || (unofficial ? 'npc-extra-silhouette.webp' : '');
  if (!asset) return '<span class="portrait-fallback dossier-mono">' + h(person.name.slice(0, 2)) + '</span>';
  const file = asset.replace(/^portraits\//, '');
  const useCutout = cutout && !unofficial;
  const src = useCutout ? `./assets/portraits-cutout/${encodeURIComponent(file.replace(/\.webp$/, '.png'))}` : `./assets/portraits/${encodeURIComponent(file)}`;
  const focus = Number.isFinite(portrait?.focusY) ? ` style="object-position:50% ${portrait.focusY}%"` : '';
  return `<img src="${src}"${focus}${useCutout ? ' class="is-cutout"' : ''} alt="${h(person.name + (unofficial ? '의 비공식 NPC 초상' : '의 NPSC 원전 초상'))}" ${attrs}>`;
}

function portraitCaption(person) {
  if (person.canon !== false) return 'NPSC 원전 초상';
  const portrait = portraitByName.get(person.name);
  return portrait?.caption || (portrait?.asset ? '비공식 인물 · 실루엣 초상' : '비공식 인물 · 공용 실루엣');
}

function paragraphs(lines) {
  return (lines || []).map(line => `<p>${h(line)}</p>`).join('');
}

function dialogueQuotes(lines) {
  return (lines || []).map(line => `<blockquote class="dossier-quote"><p>${h(line)}</p></blockquote>`).join('');
}

function groupDisclosure(name, open = false) {
  const group = castContext.groups[name];
  if (!group) return '';
  return `<details class="dossier-disclosure"${open ? ' open' : ''}>
    <summary class="dossier-disclosure-summary"><span class="dossier-mono disc-tag">소속</span><strong>${h(name)} · ${h(group.title)}</strong></summary>
    <div class="dossier-disclosure-body">${paragraphs(group.paragraphs)}</div>
  </details>`;
}

function unattributedDisclosure(note) {
  if (!note) return '';
  return `<details class="dossier-disclosure">
    <summary class="dossier-disclosure-summary"><span class="dossier-mono disc-tag">원문</span><strong>귀속 미정 원문</strong></summary>
    <div class="dossier-disclosure-body">
      <p class="source-context">${h(note.note)}</p>
      <h4>행동 양식</h4>${paragraphs(note.behavior)}
      <h4>말투 샘플</h4>${dialogueQuotes(note.speech)}
    </div>
  </details>`;
}

function personJob(person) {
  const {jobId, branchId} = person.progression || {};
  return jobId && jobs ? findJobRecord(jobs, [jobId, branchId].filter(Boolean).join('/')) : null;
}

function progressionLine(person, links = false) {
  const progression = person.progression;
  if (!progression) return '';
  const level = 'Lv.' + h(progression.level);
  if (!progression.jobId) return level + ' · 미전직';
  const record = personJob(person);
  const baseUrl = url('jobs', progression.jobId);
  const name = h(record?.job.name || '기본직 기록');
  const job = links ? `<a class="inline-link" href="${baseUrl}">${name}</a>` : name;
  if (!progression.branchId) return level + ' · ' + job;
  const branch = h(record?.branch?.name || '전문직 기록');
  return links
    ? `${level} · ${job} → <a class="inline-link" href="${baseUrl}/${encodeURIComponent(progression.branchId)}">${branch}</a>`
    : level + ' · ' + branch;
}

function personSkillTree(person) {
  const tree = person.innateTree;
  if (!tree) return '';
  const labels = {attack:'기본 공격', role:'역할기', ability:'이능기'};
  return `<section class="dossier-chapter innate-tree">
    <header class="chapter-head"><h2>고유 스킬 트리 · ${h(tree.title)}</h2></header>
    <div class="chapter-prose"><p>${h(tree.intro)}</p></div>
    <ol class="innate-paths">${tree.paths.map(({slot,name,action,rule,upgrade}) => `<li>
      <div><h3><small>${labels[slot]}</small>${h(name)}</h3>
        <p>${h(action)} ${h(rule)}</p></div>
      <div><h3><small>Lv.${upgrade.level}</small>${h(upgrade.name)}</h3>
        <p>${h(upgrade.bonus)}</p></div>
    </li>`).join('')}</ol>
    <div class="chapter-prose"><p>${h(tree.limit)}</p></div>
  </section>`;
}

function personProgression(person) {
  if (!person.progression) return '';
  return `<section class="dossier-chapter">
    <header class="chapter-head"><h2>등반 기록</h2></header>
    <div class="chapter-prose"><p class="job-crumb">${progressionLine(person, true)}</p><p>${h(person.progression.note)}</p></div>
  </section>`;
}

function formatAge(person, {withBasis = false} = {}) {
  const age = person?.age;
  if (age == null || age === '') return '';
  const baseYear = Number.isInteger(person.ageBaseYear) ? person.ageBaseYear : 2026;
  if (Number.isInteger(age)) {
    const birthYear = baseYear - age;
    return withBasis ? `${age}세 (${baseYear}년 기준 · ${birthYear}년생)` : `${age}세`;
  }
  return withBasis ? `${age} (${baseYear}년 기준)` : String(age);
}

function personAgeRow(person) {
  const label = formatAge(person, {withBasis: true});
  if (!label && person.canon === false) return '';
  return `<div><dt class="dossier-mono">나이</dt><dd>${label ? h(label) : '<span class="muted-val">기록 없음</span>'}</dd></div>`;
}

function profileSearchText(person) {
  const p = person.profile;
  const group = castContext.groups[person.group];
  const record = personJob(person);
  return normalizeSearch([
    codeByName.get(person.name), person.name, person.canon === false && '비공식 NPC', person.gender, formatAge(person), formatAge(person, {withBasis: true}), person.group, person.role, person.summary, ...(person.details || []),
    person.progression && 'Lv.' + person.progression.level, person.progression?.note,
    ...(person.innateTree ? ['고유 스킬 트리', person.innateTree.title, person.innateTree.intro, person.innateTree.limit,
      ...person.innateTree.paths.flatMap(s => [s.name, s.action, s.rule, s.upgrade.name, s.upgrade.bonus])] : []),
    record?.job.name, record?.branch?.name, person.progression && !person.progression.jobId && '미전직',
    person.originalWorld, person.origin, ...Object.values(person.encounter || {}).flat(2), p.voice, p.title, p.brief, ...(p.background || []), ...(p.appearance || []), ...(p.behavior || []), ...(p.speech || []),
    ...(person.relationships || []).flatMap(r => [r.name, r.note, ...(r.paragraphs || [])]),
    ...(group ? [group.title, ...(group.paragraphs || [])] : []),
    ...(citiesByPerson.get(person.name) || []).map(id => lore.cities.find(c => c.id === id)?.name),
    lore.cities.find(c => c.id === person.hometown?.place)?.name, person.hometown?.note,
    ...(person.haunts || []).map(id => HAUNT_LABELS[id]),
  ].filter(Boolean).join(' '));
}

function filteredCast() {
  const term = normalizeSearch(query);
  return cast.filter(p => (!filter || p.group === filter) && searchByName.get(p.name).includes(term));
}

function cityRouteStrip(currentId = '') {
  return `<nav class="tier-strip" aria-label="층별 주요 도시">${lore.cities.map(city => {
    const tier = CITY_TIERS[city.id] || {code: '--', zone: ''};
    return `<a class="tier-node${city.id === currentId ? ' is-current' : ''}" href="${url('cities', city.id)}"${city.id === currentId ? ' aria-current="page"' : ''}>
      <span class="tier-diamond" aria-hidden="true"></span>
      <span class="tier-copy"><span class="dossier-mono tier-code">${h(tier.code)} · ${h(tier.zone)}</span><strong>${h(city.name)}</strong></span>
    </a>`;
  }).join('')}</nav>`;
}

function cityCard(city) {
  const tier = CITY_TIERS[city.id] || {code: '--', zone: ''};
  const visitors = (cityRoutes[city.id] || []).length;
  return `<a class="sector-card" href="${url('cities', city.id)}">
    <figure class="sector-card-art">
      ${cityPicture(city, 'decoding="async"')}
      <span class="sector-badge dossier-mono">${h(tier.code)} · ${h(tier.zone)}</span>
    </figure>
    <div class="sector-card-body">
      <div class="sector-card-head">
        <h3>${h(city.name)}</h3>
        <span class="dossier-mono sector-meta">인물 ${visitors} · ${city.sections.length}장</span>
      </div>
      <p>${h(city.lead)}</p>
    </div>
  </a>`;
}

function personCard(person, {compact = false, cutout = false, highlight = ''} = {}) {
  const code = codeByName.get(person.name);
  const relCount = person.relationships?.length || 0;
  const subText = [person.group, formatAge(person)].filter(Boolean).join(' · ');
  const progText = person.progression ? progressionLine(person) : '';
  const term = normalizeSearch(highlight);
  const visibleJoined = normalizeSearch([code, subText, person.name, person.role, progText].join(' '));
  const deepMatch = Boolean(term && !visibleJoined.includes(term));
  return `<a class="op-card${compact ? ' is-compact' : ''}" href="${url('people', person.name)}">
    <figure class="op-card-art">
      ${personImage(person, 'decoding="async"', {cutout})}
      <span class="op-card-code dossier-mono">${highlightText(code, highlight)}</span>
    </figure>
    <div class="op-card-body">
      <div class="op-card-sub dossier-mono">${highlightText(subText, highlight)}</div>
      <div class="op-card-head">
        <h3>${highlightText(person.name, highlight)}</h3>
        ${relCount ? `<span class="op-rel-pill dossier-mono">인연 ${relCount}</span>` : ''}
      </div>
      <p>${highlightText(person.role, highlight)}</p>
      ${person.progression ? `<small class="job-level">${highlightText(progText, highlight)}</small>` : ''}
      ${deepMatch ? '<span class="search-match-hint dossier-mono">본문 · 설정 일치</span>' : ''}
    </div>
  </a>`;
}

function personTable(list, highlight = query) {
  if (!list.length) return '<p class="empty-box">일치하는 인물이 없습니다. 다른 이름이나 키워드로 검색해 보세요.</p>';
  return `<div class="dossier-table-wrap"><table class="dossier-table">
    <thead><tr><th class="dossier-mono">번호</th><th>인물</th><th>성별</th><th>나이 (2026)</th><th>소속</th><th>직무</th><th>레벨·전직</th><th>개요</th><th class="dossier-mono">인연</th></tr></thead>
    <tbody>${list.map(person => {
      const code = codeByName.get(person.name);
      const ageText = formatAge(person);
      return `<tr data-href="${url('people', person.name)}">
        <td class="dossier-mono cell-code">${highlightText(code, highlight)}</td>
        <td class="cell-person"><a href="${url('people', person.name)}"><span class="mini-avatar">${personImage(person, 'decoding="async"')}</span><strong>${highlightText(person.name, highlight)}</strong></a></td>
        <td>${h(person.gender)}</td>
        <td>${ageText ? highlightText(ageText, highlight) : '<span class="muted-val">—</span>'}</td>
        <td class="cell-group"><span class="inline-tag">${highlightText(person.group, highlight)}</span></td>
        <td class="cell-role">${highlightText(person.role, highlight)}</td>
        <td>${progressionLine(person, true)}</td>
        <td class="cell-summary">${highlightText(person.summary, highlight)}</td>
        <td class="dossier-mono cell-rel">${person.relationships?.length || 0}</td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

function recordRows(part, rows) {
  return `<div class="dossier-list">${rows.map((row, idx) => `
    <a class="dossier-row" href="${url(part, row.id)}">
      <span class="dossier-mono row-code">${String(idx + 1).padStart(2, '0')}</span>
      <strong>${h(row.name || row.title)}</strong>
      <span class="row-lead">${h(row.lead)}</span>
      <span class="dossier-mono row-arrow" aria-hidden="true">→</span>
    </a>`).join('')}</div>`;
}

// 종루 소식 원형(events.json)을 기록 문서 형식으로 읽는다. 게임에는 model/sync-events.mjs로 옮긴다.
function eventRecords(doc) {
  if (!doc || !Array.isArray(doc.archetypes)) return [];
  const categories = new Map((doc.categories || []).map(row => [row.id, row.label]));
  const placeNames = {bellgate: '종문성', redforge: '노을쇠', sailport: '돛나루', floodgarden: '물버들뜰', tower0: '0층 문턱도시'};
  const statNames = {STR: '근력', DEX: '민첩', INT: '지능', VIT: '체력', WIS: '지혜', LUK: '행운'};
  const byId = new Map([...doc.archetypes, ...(doc.seasonals || [])].map(row => [row.id, row]));
  return [...doc.archetypes, ...(doc.seasonals || [])].map(row => {
    const when = row.months ? row.season + ' 절기 · ' + row.months.map(m => m + '월').join('·') : '정기 소식';
    const options = row.choice.options.map(option => {
      const outcome = row.outcomes[option.id];
      const next = outcome.next && byId.get(outcome.next);
      return '‘' + option.label + '’ → ' + outcome.line + (next ? ' (다음에 「' + next.title + '」 소식이 올 수 있다.)' : '');
    });
    return {
      id: row.id, title: row.title,
      lead: categories.get(row.category) + ' · ' + when + ' · ' + row.places.map(place => placeNames[place] || place).join('/') + ' · ' + row.duration + '일 · ' + row.notice,
      sections: [
        {title: '징후', text: row.omen},
        {title: '관련 인물', text: row.people.join(' · ')},
        ...row.roles.map(role => ({title: '역할 · ' + role.label, text: role.summary + ' (' + (statNames[role.stat] || role.stat) + ' 판정)\n' + role.stages.map((stage, i) => (i + 1) + '. ' + stage).join('\n')})),
        {title: '2단계 선택 · ' + row.choice.prompt, text: options.join('\n')},
        {title: '수락하지 않았을 때', text: row.fallback},
      ],
    };
  });
}

function sectionsHTML(record) {
  return record.sections.map((sec, i) => `
    <section class="dossier-chapter" id="section-${i}">
      <header class="chapter-head">
        <span class="dossier-mono chapter-num">${String(i + 1).padStart(2, '0')}</span>
        <h2>${h(sec.title)}</h2>
        <button type="button" class="chapter-copy-btn dossier-mono" data-copy-link="section-${i}" aria-label="${h(sec.title)} 주소 복사" title="이 장의 주소 복사">§ 링크</button>
      </header>
      <div class="chapter-prose">${record.rich ? richProse(sec.text) : String(sec.text).split(/\n+/).map(p => `<p>${h(p)}</p>`).join('')}</div>
      ${(sec.figures || []).map(figureHTML).join('')}
    </section>`).join('');
}

// rich 문서(예: 시스템 · 뒤뜰)의 가벼운 표기.
//   **핵심어**  굵게, 포인트색 밑줄   `수치`  서브색 칩
//   · 로 시작하는 줄  목록           > 로 시작하는 줄  도움말 상자
function richInline(text) {
  return h(text)
    .replace(/\*\*(.+?)\*\*/gu, '<strong class="prose-kw">$1</strong>')
    .replace(/`(.+?)`/gu, '<span class="prose-val">$1</span>');
}
function richProse(text) {
  const out = [];
  let list = [];
  const flush = () => { if (list.length) out.push(`<ul class="prose-list">${list.map(item => `<li>${richInline(item)}</li>`).join('')}</ul>`); list = []; };
  for (const line of String(text).split(/\n+/u)) {
    if (line.startsWith('· ')) { list.push(line.slice(2)); continue; }
    flush();
    if (line.startsWith('> ')) out.push(`<p class="prose-tip"><span class="dossier-mono prose-tip-k">요령</span><span>${richInline(line.slice(2))}</span></p>`);
    else out.push(`<p>${richInline(line)}</p>`);
  }
  flush();
  return out.join('');
}
function figureHTML(fig) {
  return `<figure class="prose-figure${fig.pixel ? ' is-pixel' : ''}${fig.size ? ' is-' + fig.size : ''}">
        <img src="${h(fig.src)}" alt="${h(fig.alt || fig.caption || '')}" loading="lazy" decoding="async"${fig.width ? ` width="${h(fig.width)}" height="${h(fig.height)}"` : ''}>
        ${fig.caption ? `<figcaption>${richInline(fig.caption)}</figcaption>` : ''}
      </figure>`;
}

function adjacentNav(part, list, currentItem, labelKey = 'title', idKey = 'id') {
  const i = list.indexOf(currentItem);
  const prev = list[i - 1];
  const next = list[i + 1];
  const itemLink = (item, tag, arrow, dir) => item
    ? `<a class="adj-link" data-adj="${dir}" href="${url(part, item[idKey])}"><span class="dossier-mono adj-k">${arrow} ${tag}</span><strong>${h(item[labelKey] || item.name)}</strong></a>`
    : '<span class="adj-empty"></span>';
  return `<nav class="adjacent-bar" aria-label="앞뒤 항목">${itemLink(prev, '이전', '←', 'prev')}${itemLink(next, '다음', '→', 'next')}</nav>`;
}

function originalWorldSection(person) {
  return person.originalWorld ? `<section class="dossier-chapter"><header class="chapter-head"><h2>원래 세계의 이력</h2></header>${paragraphs([person.originalWorld])}</section>` : '';
}

function profileBackground(person) {
  const profile = person.profile;
  if (profile.background?.length) return profile.background;
  return [...new Set([profile.brief,person.summary,...(person.details || [])].filter(Boolean))];
}

function encounterSection(person) {
  const encounter = person.encounter;
  if (!encounter) return '';
  const fields = [
    ['종족·출신', person.origin], ['출현 층', encounter.floors], ['출현 장소', encounter.location], ['출현 조건', encounter.condition],
    ['만남의 징후', encounter.sign], ['제공 서비스', encounter.service],
    ['대가', encounter.cost], ['재회', encounter.reunion],
  ].filter(([, value]) => value);
  return `<section class="dossier-chapter"><header class="chapter-head"><h2>${encounter.location ? '도시에서의 만남' : '탑에서의 만남'}</h2></header>
    <dl class="intel-kv">${fields.map(([label, value]) => `<div><dt>${h(label)}</dt><dd>${h(value)}</dd></div>`).join('')}</dl>
  </section>`;
}

function relationSection(person) {
  if (!person.relationships?.length) return '';
  return `<section class="dossier-chapter" id="sec-relations">
    <header class="chapter-head">
      <span class="dossier-mono chapter-num">인연</span>
      <h2>${h(castContext.relationshipTitle)}</h2>
    </header>
    <p class="chapter-note">${h(castContext.relationshipIntro)}</p>
    <div class="relation-cards">${person.relationships.map(rel => {
      const target = cast.find(c => c.name === rel.name);
      return `<article class="relation-card">
        <header class="relation-card-head">
          <a class="relation-link" href="${url('people', rel.name)}">
            <span class="mini-avatar">${target ? personImage(target, 'decoding="async"') : ''}</span>
            <span><strong>${h(rel.name)}</strong><small class="dossier-mono">${h(target ? codeByName.get(target.name) + ' · ' + target.role : '인물')}</small></span>
          </a>
          <span class="dossier-mono relation-jump">열기 ↗</span>
        </header>
        <p class="relation-note">${h(rel.note)}</p>
        <div class="chapter-prose">${paragraphs(rel.paragraphs)}</div>
      </article>`;
    }).join('')}</div>
  </section>`;
}

function cityResidentsChips(cityId) {
  const names = cityRoutes[cityId] || [];
  if (!names.length) return '';
  return `<div class="resident-chips">${names.map(name => {
    const person = cast.find(p => p.name === name);
    if (!person) return '';
    return `<a class="resident-chip" href="${url('people', person.name)}">
      <span class="mini-avatar">${personImage(person, 'decoding="async"')}</span>
      <span class="resident-copy"><strong>${h(person.name)}</strong><small>${h(person.role)}</small></span>
    </a>`;
  }).join('')}</div>`;
}

function personCityChips(personName) {
  const ids = citiesByPerson.get(personName) || [];
  const encounter = cast.find(person => person.name === personName)?.encounter;
  if (encounter?.location || encounter?.floors) return `<span>${h(encounter.location || encounter.floors)}</span>`;
  const other = (cast.find(person => person.name === personName)?.haunts || []).filter(id => HAUNT_LABELS[id]);
  if (!ids.length && !other.length) return '<span class="muted-val">기록된 고정 구역 없음</span>';
  return `<div class="city-chip-row">${ids.map(id => {
    const city = lore.cities.find(c => c.id === id);
    const tier = CITY_TIERS[id];
    if (!city) return '';
    return `<a class="sector-chip dossier-mono" href="${url('cities', id)}">${h(tier.code)} ${h(city.name)}</a>`;
  }).join('')}${other.map(id => `<span class="sector-chip dossier-mono">${h(HAUNT_LABELS[id])}</span>`).join('')}</div>`;
}

function personHometown(person) {
  const home = person.hometown;
  const city = home && lore.cities.find(c => c.id === home.place);
  if (!city) return '<span class="muted-val">기록 없음</span>';
  return `<div class="city-chip-row"><a class="sector-chip dossier-mono" href="${url('cities', city.id)}">${h(CITY_TIERS[city.id].code)} ${h(city.name)}</a></div>
    ${home.note ? `<p class="hometown-note">${h(home.note)}</p>` : ''}`;
}

function cityNativesChips(cityId) {
  const natives = cast.filter(person => person.hometown?.place === cityId);
  if (!natives.length) return '';
  return `<div class="resident-chips">${natives.map(person => `<a class="resident-chip" href="${url('people', person.name)}">
      <span class="mini-avatar">${personImage(person, 'decoding="async"')}</span>
      <span class="resident-copy"><strong>${h(person.name)}</strong><small>${h(person.role)}</small></span>
    </a>`).join('')}</div>`;
}

/* ============================================================================
   PROPOSAL A — TACTICAL ARCHIVE CONSOLE (3-COLUMN 100vh WORKSPACE)
   ============================================================================ */

function consoleLeftRail(part, id) {
  if (part === 'jobs') {
    const jobId = id.split('/')[0];
    return `<aside class="console-rail dossier-panel" aria-label="직업 목차">
      <header class="panel-head hatch-strip"><span class="dossier-mono">06 JOB // 기본직</span><span class="dossier-mono panel-count">${(jobs || []).length}</span></header>
      <div class="rail-scroll"><a class="rail-home-link${!jobId ? ' is-active' : ''}" href="#jobs">${jobGlyph('branch', 13)}<strong>전체 전직 트리</strong></a>
        <nav class="rail-doc-list">${(jobs || []).map(job =>
          `<a class="rail-doc-link rail-job-link${job.id === jobId ? ' is-active' : ''}" href="${url('jobs', job.id)}">${jobEmblemHTML(job.id, 18)}<span class="rail-job-name">${h(job.name)}</span><small class="dossier-mono rail-job-count">${job.branches.length}</small></a>`
        ).join('')}</nav>
      </div></aside>`;
  }
  if (part === 'people') {
    const groups = [...new Set(cast.map(p => p.group))];
    const list = filteredCast();
    return `<aside class="console-rail dossier-panel" aria-label="인물 인덱스">
      <header class="panel-head hatch-strip">
        <span class="dossier-mono">[ ↘ ROSTER // ${cast.length} NPCS ]</span>
        <span class="dossier-mono panel-count" id="rail-count">${list.length} / ${cast.length}</span>
      </header>
      <div class="rail-tools">
        <label class="rail-search">${icon('search')}<span class="sr-only">인물 검색</span>
          <input type="search" id="atlas-search" data-atlas-search placeholder="이름·직업·설정 검색…" autocomplete="off" value="${h(query)}">
          <kbd class="search-kbd-hint dossier-mono" aria-hidden="true">/</kbd>
        </label>
        <div class="rail-filter-chips" role="group" aria-label="소속 필터">
          ${['', ...groups].map(g => `<button type="button" class="filter-chip" data-group="${h(g)}" aria-pressed="${g === filter}">${h(g || '전체')}</button>`).join('')}
        </div>
      </div>
      <nav class="rail-list" id="console-roster-list" aria-label="인물 목록">${consoleRosterRows(list, id)}</nav>
    </aside>`;
  }

  if (part === 'cities') {
    const activeCity = id && lore.cities.find(c => c.id === id);
    const tierTree = [...lore.cities].reverse().map(city => {
      const tier = CITY_TIERS[city.id];
      const active = city.id === id;
      return `<a class="rail-tier-item${active ? ' is-active' : ''}" href="${url('cities', city.id)}"${active ? ' aria-current="page"' : ''}>
        <span class="rail-tier-thumb">${cityPicture(city, 'decoding="async"')}</span>
        <span class="rail-tier-copy">
          <span class="dossier-mono rail-tier-code">${h(tier.code)} // ${h(tier.zone)}</span>
          <strong>${h(city.name)}</strong>
          <small>${(cityRoutes[city.id] || []).length}명 활동</small>
        </span>
      </a>`;
    }).join('');
    const anchors = activeCity
      ? `<div class="rail-section-label dossier-mono">SECTION ANCHORS</div>
         <div class="rail-anchors">${activeCity.sections.map((s, idx) =>
           `<a class="rail-anchor" data-scroll-target="section-${idx}" href="#section-${idx}"><span class="dossier-mono">${String(idx + 1).padStart(2, '0')}</span><span>${h(s.title)}</span></a>`
         ).join('')}</div>`
      : '';
    return `<aside class="console-rail dossier-panel" aria-label="탑 층별 단면 및 도시 목차">
      <header class="panel-head hatch-strip">
        <span class="dossier-mono">[ ↘ ELEVATION ]</span>
        <span class="dossier-mono panel-count">00F–03F</span>
      </header>
      <div class="rail-scroll">
        <div class="rail-section-label dossier-mono">VERTICAL TOWER TIERS</div>
        <nav class="rail-tier-stack" aria-label="층별 도시">${tierTree}</nav>
        ${anchors}
      </div>
    </aside>`;
  }

  // Home / World / Society / Systems -> Full Archive Tree
  const treeParts = [
    ['world', '01 WLD · 탑의 세계', lore.world],
    ['cities', '02 CTY · 주요 도시', lore.cities],
    ['society', '03 SOC · 탑의 사회', lore.society],
    ['systems', '04 SYS · 등반 시스템', lore.systems],
    ['events', '07 EVT · 종루 소식', lore.events],
  ];
  const activeRecord = ['world', 'society', 'systems', 'events'].includes(part) && id
    ? lore[part].find(r => r.id === id)
    : null;
  const sectionsNav = activeRecord
    ? `<div class="rail-section-label dossier-mono">IN THIS RECORD</div>
       <div class="rail-anchors">${activeRecord.sections.map((s, idx) =>
         `<a class="rail-anchor" data-scroll-target="section-${idx}" href="#section-${idx}"><span class="dossier-mono">${String(idx + 1).padStart(2, '0')}</span><span>${h(s.title)}</span></a>`
       ).join('')}</div>`
    : '';
  return `<aside class="console-rail dossier-panel" aria-label="아카이브 전체 색인">
    <header class="panel-head hatch-strip">
      <span class="dossier-mono">[ ↘ ARCHIVE TREE ]</span>
      <span class="dossier-mono panel-count">17 DOCS</span>
    </header>
    <div class="rail-scroll">
      <a class="rail-home-link${part === 'home' ? ' is-active' : ''}" href="#home"><span class="dossier-mono">00</span><strong>아카이브 브리핑 홈</strong></a>
      ${treeParts.map(([key, heading, rows]) => `
        <div class="rail-group">
          <a class="rail-group-head dossier-mono${part === key && !id ? ' is-active' : ''}" href="${url(key)}">
            <span>${h(heading)}</span><span>${String(rows.length).padStart(2, '0')}</span>
          </a>
          <div class="rail-group-items">${rows.map(row => {
            const active = part === key && id === row.id;
            return `<a class="rail-doc-link${active ? ' is-active' : ''}" href="${url(key, row.id)}"${active ? ' aria-current="page"' : ''}>${h(row.name || row.title)}</a>`;
          }).join('')}</div>
        </div>`).join('')}
      <div class="rail-group">
        <a class="rail-group-head dossier-mono" href="#people"><span>05 NPC · 인물 명부</span><span>${cast.length}</span></a>
      </div>
      <div class="rail-group"><a class="rail-group-head dossier-mono" href="#jobs">06 JOB · 전직 계보</a></div>
      ${sectionsNav}
    </div>
  </aside>`;
}

function consoleRosterRows(list, activeName = '') {
  if (!list.length) return '<p class="rail-empty">검색 결과 없음</p>';
  return list.map(person => {
    const active = person.name === activeName;
    return `<a class="rail-op-row${active ? ' is-active' : ''}" href="${url('people', person.name)}"${active ? ' aria-current="page"' : ''}>
      <span class="mini-avatar">${personImage(person, 'decoding="async"')}</span>
      <span class="rail-op-copy">
        <span class="rail-op-top"><strong>${h(person.name)}</strong><span class="dossier-mono rail-op-code">${h(codeByName.get(person.name))}</span></span>
        <small>${h(person.role)}</small>
      </span>
    </a>`;
  }).join('');
}

function consoleRightIntel(part, id) {
  if (part === 'jobs') {
    return `<aside class="console-intel dossier-panel" aria-label="직업과 관련된 기록">
      <header class="panel-head hatch-strip"><span>함께 읽는 기록</span></header>
      <nav class="intel-scroll rail-doc-list"><a class="rail-doc-link" href="#systems/ability">이능 판정</a>
        <a class="rail-doc-link" href="#systems/constitution">생체 형질 판정</a>
        <a class="rail-doc-link" href="#world/inhabited-tower">사람이 사는 탑</a></nav></aside>`;
  }
  if (part === 'people' && id) {
    const person = cast.find(p => p.name === id);
    if (person) {
      const p = person.profile;
      const code = codeByName.get(person.name);
      return `<aside class="console-intel dossier-panel" aria-label="인물 메타 인텔">
        <header class="panel-head hatch-strip">
          <span class="dossier-mono">[ ↘ OPERATOR // ${h(code)} ]</span>
          <span class="dossier-mono panel-sub-pill">${h(person.group)}</span>
        </header>
        <div class="intel-scroll">
          <figure class="intel-portrait">${personImage(person, 'fetchpriority="high"', {cutout: true})}<figcaption class="dossier-mono">${h(portraitCaption(person))} · ${h(code)}</figcaption></figure>
          <dl class="intel-kv">
            <div><dt class="dossier-mono">이름</dt><dd><strong>${h(person.name)}</strong></dd></div>
            <div><dt class="dossier-mono">성별</dt><dd>${h(person.gender)}</dd></div>
            ${personAgeRow(person)}
            <div><dt class="dossier-mono">소속</dt><dd>${h(person.group)}</dd></div>
            <div><dt class="dossier-mono">하는 일</dt><dd>${h(person.role)}</dd></div>
            <div><dt class="dossier-mono">고향</dt><dd>${personHometown(person)}</dd></div>
            <div><dt class="dossier-mono">머무는 곳</dt><dd>${personCityChips(person.name)}</dd></div>
          </dl>
          ${p.speech?.length ? `<div class="intel-block"><div class="intel-block-label dossier-mono">VOICE SAMPLES (${p.speech.length})</div>${p.voice ? paragraphs([p.voice]) : ''}${dialogueQuotes(p.speech)}</div>` : ''}
          ${person.relationships?.length ? `<div class="intel-block"><div class="intel-block-label dossier-mono">LINKED PERSONNEL (${person.relationships.length})</div>
            <div class="intel-rel-list">${person.relationships.map(rel => {
              const target = cast.find(c => c.name === rel.name);
              return `<a class="intel-rel-chip" href="${url('people', rel.name)}">
                <span class="mini-avatar">${target ? personImage(target, 'decoding="async"') : ''}</span>
                <span class="intel-rel-copy"><strong>${h(rel.name)}</strong><small>${h(rel.note)}</small></span>
              </a>`;
            }).join('')}</div></div>` : ''}
          ${adjacentNav('people', cast, person, 'name', 'name')}
        </div>
      </aside>`;
    }
  }

  if (part === 'cities' && id) {
    const city = lore.cities.find(c => c.id === id);
    if (city) {
      const tier = CITY_TIERS[city.id];
      const linked = tier.exits.map(ex => lore.cities.find(c => c.id === ex)).filter(Boolean);
      return `<aside class="console-intel dossier-panel" aria-label="구역 인텔">
        <header class="panel-head hatch-strip">
          <span class="dossier-mono">[ ↘ SECTOR INTEL // ${h(tier.code)} ]</span>
          <span class="dossier-mono panel-sub-pill">${h(tier.zone)}</span>
        </header>
        <div class="intel-scroll">
          <dl class="intel-kv">
            <div><dt class="dossier-mono">SECTOR</dt><dd><strong>${h(city.name)}</strong></dd></div>
            <div><dt class="dossier-mono">CLASS</dt><dd>${h(city.kind)}</dd></div>
            <div><dt class="dossier-mono">LINKED</dt><dd><div class="city-chip-row">${linked.map(c => `<a class="sector-chip dossier-mono" href="${url('cities', c.id)}">↗ ${h(CITY_TIERS[c.id].code)} ${h(c.name)}</a>`).join('')}</div></dd></div>
          </dl>
          <div class="intel-block">
            <div class="intel-block-label dossier-mono">ACTIVE PERSONNEL (${(cityRoutes[city.id] || []).length})</div>
            ${cityResidentsChips(city.id)}
          </div>
          ${cityNativesChips(city.id) ? `<div class="intel-block">
            <div class="intel-block-label dossier-mono">NATIVES (${cast.filter(p => p.hometown?.place === city.id).length})</div>
            ${cityNativesChips(city.id)}
          </div>` : ''}
          ${adjacentNav('cities', lore.cities, city, 'name', 'id')}
        </div>
      </aside>`;
    }
  }

  // General Archive Telemetry Panel
  const groups = [...new Set(cast.map(p => p.group))];
  const spotlight = cast.find(p => p.name === '남라온') || cast[0];
  return `<aside class="console-intel dossier-panel" aria-label="도시록 텔레메트리">
    <header class="panel-head hatch-strip">
      <span class="dossier-mono">[ ↘ ATLAS TELEMETRY ]</span>
      <span class="dossier-mono panel-sub-pill">LIVE DB</span>
    </header>
    <div class="intel-scroll">
      <div class="telemetry-grid">
        <a class="tele-box" href="#cities"><strong class="dossier-mono">${String(lore.cities.length).padStart(2, '0')}</strong><span class="dossier-mono">CITIES</span></a>
        <a class="tele-box" href="#people"><strong class="dossier-mono">${cast.length}</strong><span class="dossier-mono">NPCS</span></a>
        <a class="tele-box" href="#society"><strong class="dossier-mono">${String(lore.world.length + lore.society.length + lore.systems.length).padStart(2, '0')}</strong><span class="dossier-mono">DOCS</span></a>
        <a class="tele-box" href="#people"><strong class="dossier-mono">0${groups.length}</strong><span class="dossier-mono">GROUPS</span></a>
      </div>
      <div class="intel-block">
        <div class="intel-block-label dossier-mono">FACTION DISTRIBUTION</div>
        <div class="faction-bars">${groups.map(g => {
          const count = cast.filter(p => p.group === g).length;
          const pct = Math.round((count / cast.length) * 100);
          return `<button type="button" class="faction-bar-row" data-jump-group="${h(g)}">
            <span class="faction-bar-top"><strong>${h(g)}</strong><span class="dossier-mono">${count}명</span></span>
            <span class="faction-track"><span class="faction-fill" style="width:${pct}%"></span></span>
          </button>`;
        }).join('')}</div>
      </div>
      <div class="intel-block">
        <div class="intel-block-label dossier-mono">SPOTLIGHT DOSSIER</div>
        <a class="intel-rel-chip" href="${url('people', spotlight.name)}">
          <span class="mini-avatar">${personImage(spotlight, 'decoding="async"')}</span>
          <span class="intel-rel-copy"><strong>${h(spotlight.name)} · ${h(codeByName.get(spotlight.name))}</strong><small>${h(spotlight.role)}</small></span>
        </a>
      </div>
      <div class="intel-block">
        <div class="intel-block-label dossier-mono">COMPANION APP</div>
        <a class="intel-cta dossier-mono" href="https://tommotomo.github.io/NPSC-Tower-Game/" target="_blank" rel="noopener noreferrer">NPSC · 탑 등반 플레이 ↗</a>
      </div>
    </div>
  </aside>`;
}

function consoleStageBody(part, id) {
  if (part === 'jobs') return jobsView(id);
  if (part === 'home') {
    const city = lore.cities.find(c => c.id === 'bellgate') || lore.cities[0];
    const opening = lore.world[0];
    const featured = ['차무연', '남라온', '채이레', '모세', '편도아', '백해든']
      .map(name => cast.find(p => p.name === name)).filter(Boolean);
    return `
      <section class="dossier-hero is-console">
        ${cityPicture(city, 'class="hero-bg" fetchpriority="high"')}
        <div class="hero-overlay">
          <span class="hero-kicker dossier-mono">00층 · ${h(city.kind)}</span>
          <h1>탑 아래, <em>${h(city.name)}</em></h1>
          <p>탑문을 받치는 성벽 아래, 겨울밀을 말리는 성시. ${lore.cities.length}개 도시와 ${cast.length}명의 기록이 이곳에서 이어진다.</p>
          <div class="hero-actions">
            <a class="cta-btn primary" href="${url('cities', city.id)}">종문성 기록 열기 →</a>
            <a class="cta-btn secondary" href="#people">인물 ${cast.length}명 명부</a>
          </div>
        </div>
      </section>
      ${cityRouteStrip()}
      <section class="brief-callout">
        <div><span class="dossier-mono callout-k">WORLDVIEW // 01</span><h2>${h(opening.title)}</h2></div>
        <div><p>${h(opening.lead)}</p><a class="inline-link dossier-mono" href="${url('world', opening.id)}">세계관 전문 읽기 →</a></div>
      </section>
      <section class="deck-block">
        <header class="deck-head"><h2>도시의 풍경</h2><a class="inline-link dossier-mono" href="#cities">ALL ${String(lore.cities.length).padStart(2, '0')} →</a></header>
        <div class="sector-grid is-console">${lore.cities.map(cityCard).join('')}</div>
      </section>
      <section class="deck-block">
        <header class="deck-head"><h2>주요 인물 도시에</h2><a class="inline-link dossier-mono" href="#people">ALL ${cast.length} →</a></header>
        <div class="op-grid is-featured-console">${featured.map(p => personCard(p, {compact: true})).join('')}</div>
      </section>
      <div class="split-tables">
        <section class="deck-block"><header class="deck-head"><h2>탑의 사회</h2><a class="inline-link dossier-mono" href="#society">ALL ${String(lore.society.length).padStart(2, '0')} →</a></header>${recordRows('society', lore.society)}</section>
        <section class="deck-block"><header class="deck-head"><h2>등반 시스템</h2><a class="inline-link dossier-mono" href="#systems">ALL ${String(lore.systems.length).padStart(2, '0')} →</a></header>${recordRows('systems', lore.systems)}</section>
      </div>`;
  }

  if (part === 'cities') {
    if (!id) {
      return `${cityRouteStrip()}
        <p class="standfirst-bar">${h(DESCRIPTIONS.cities)}</p>
        <div class="sector-grid is-console">${lore.cities.map(cityCard).join('')}</div>`;
    }
    const city = lore.cities.find(c => c.id === id);
    if (!city) return missingView();
    const tier = CITY_TIERS[city.id];
    return `
      <section class="dossier-hero is-city-console">
        ${cityPicture(city, 'class="hero-bg" fetchpriority="high"')}
        <div class="hero-overlay">
          <span class="hero-kicker dossier-mono">${h(tier.code)} · ${h(city.kind)}</span>
          <h1>${h(city.name)}</h1>
        </div>
        ${CITY_ART.has(city.id) ? `<button type="button" class="hero-zoom-btn dossier-mono" data-hero-zoom="${h(city.name + '의 풍경')}">풍경 크게 보기</button>` : ''}
      </section>
      ${cityRouteStrip(city.id)}
      <p class="standfirst-bar">${h(city.lead)}</p>
      <div class="article-body">${sectionsHTML(city)}${adjacentNav('cities', lore.cities, city, 'name', 'id')}</div>`;
  }

  if (['world', 'society', 'systems', 'events'].includes(part)) {
    const records = lore[part];
    if (!id) {
      return `<p class="standfirst-bar">${h(DESCRIPTIONS[part])}</p>
        <div class="chapter-tile-grid">${records.map((r, idx) => `
          <a class="chapter-card" href="${url(part, r.id)}">
            <div class="chapter-card-top dossier-mono"><span>${String(idx + 1).padStart(2, '0')}</span><span>${r.sections.length}장</span></div>
            <h3>${h(r.title)}</h3>
            <p>${h(r.lead)}</p>
            <span class="inline-link dossier-mono">문서 열기 →</span>
          </a>`).join('')}</div>`;
    }
    const record = records.find(r => r.id === id);
    if (!record) return missingView();
    return `<div class="doc-banner">
        <span class="dossier-mono doc-kicker">${h(CATEGORY_META[part].code)} // ${h(CATEGORY_META[part].label)}</span>
        <h1>${h(record.title)}</h1>
        <p class="standfirst-bar">${h(record.lead)}</p>
      </div>
      <div class="article-body">${sectionsHTML(record)}${adjacentNav(part, records, record, 'title', 'id')}</div>`;
  }

  if (part === 'people') {
    if (!id) {
      const list = filteredCast();
      return `<div class="roster-bar">
          <p class="roster-lead">${h(DESCRIPTIONS.people)}</p>
          <div class="view-switch" role="group" aria-label="명부 보기 형식">
            <button type="button" class="view-btn dossier-mono" data-roster-view="cards" aria-pressed="${rosterView === 'cards'}">카드</button>
            <button type="button" class="view-btn dossier-mono" data-roster-view="table" aria-pressed="${rosterView === 'table'}">표</button>
          </div>
        </div>
        <div id="roster-group-box">${groupDisclosure(filter, Boolean(filter))}</div>
        ${unattributedDisclosure(castContext.unattributed)}
        <div id="roster-output">${rosterView === 'table' ? personTable(list, query) : `<div class="op-grid is-console-roster">${list.length ? list.map(p => personCard(p, {compact: true, cutout: true, highlight: query})).join('') : '<p class="empty-box">일치하는 인물이 없습니다.</p>'}</div>`}</div>`;
    }
    const person = cast.find(p => p.name === id);
    if (!person) return missingView();
    const p = person.profile;
    const code = codeByName.get(person.name);
    const backgroundLines = profileBackground(person);
    const backgroundTitle = p.brief ? '배역 기록' : '배경';
    return `<div class="op-dossier-head">
        <div class="op-dossier-kicker dossier-mono">${h(code)} · ${h(person.group)}</div>
        <h1>${h(person.name)}</h1>
        <p class="op-dossier-role">${h(p.title || person.role)}</p>
        ${backgroundLines.includes(person.summary) ? '' : `<p class="standfirst-bar">${h(person.summary)}</p>`}
      </div>
      <div class="article-body">
        ${personProgression(person)}
        ${personSkillTree(person)}
        ${encounterSection(person)}
        ${backgroundLines?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">01</span><h2>${h(backgroundTitle)}</h2></header><div class="chapter-prose">${paragraphs(backgroundLines)}</div></section>` : ''}
        ${p.appearance?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">02</span><h2>외견</h2></header><div class="chapter-prose">${paragraphs(p.appearance)}</div></section>` : ''}
        ${p.behavior?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">03</span><h2>행동 양식</h2></header><div class="chapter-prose">${paragraphs(p.behavior)}</div></section>` : ''}
        ${originalWorldSection(person)}
        ${relationSection(person)}
        ${groupDisclosure(person.group)}
      </div>`;
  }
  return missingView();
}

function renderConsoleLayout(part, id, pageLabel) {
  const code = CATEGORY_META[part]?.code || 'ATLAS';
  return `<div class="console-desk${focusReading ? ' is-focused' : ''}">
    ${consoleLeftRail(part, id)}
    <section class="console-stage dossier-panel" aria-label="도시에 열람 영역">
      <header class="panel-head hatch-strip stage-head">
        <h2 class="dossier-mono stage-code-title">[ ↘ ${h(code)} // ${h(pageLabel)} ]</h2>
        <div class="stage-head-tools">
          ${copyLinkButtonHTML()}
          ${fontPickerHTML()}
          <button type="button" class="stage-focus-btn dossier-mono" data-act="toggle-focus" aria-pressed="${focusReading}" title="좌우 패널 접고 본문 집중">${focusReading ? 'GRID' : 'FOCUS'}</button>
        </div>
      </header>
      <div class="console-stage-body" id="stage-scroll">${consoleStageBody(part, id)}</div>
    </section>
    ${consoleRightIntel(part, id)}
  </div>`;
}

/* ============================================================================
   PROPOSAL B — COMPACT DOSSIER REPOSITORY (2-COLUMN FOCUSED READER)
   ============================================================================ */

function readerHome() {
  const city = lore.cities.find(c => c.id === 'bellgate') || lore.cities[0];
  const opening = lore.world[0];
  const featured = ['차무연', '남라온', '채이레', '모세', '편도아', '백해든']
    .map(name => cast.find(p => p.name === name)).filter(Boolean);
  return `<div class="reader-wrap">
    <section class="dossier-hero is-reader">
      ${cityPicture(city, 'class="hero-bg" fetchpriority="high"')}
      <div class="hero-overlay">
        <span class="hero-kicker dossier-mono">00층 · ${h(city.kind)}</span>
        <h1>탑 아래, <em>${h(city.name)}</em></h1>
        <p>탑문을 받치는 성벽 아래, 겨울밀을 말리는 성시. ${lore.cities.length}개 도시와 ${cast.length}명의 인물 기록을 한곳에 모았다.</p>
        <div class="hero-actions">
          <a class="cta-btn primary" href="${url('cities', city.id)}">종문성 둘러보기 →</a>
          <a class="cta-btn secondary" href="#people">인물 명부 (${cast.length}명)</a>
        </div>
      </div>
    </section>
    ${cityRouteStrip()}
    <section class="brief-callout is-reader">
      <div><span class="dossier-mono callout-k">세계관</span><h2>${h(opening.title)}</h2></div>
      <div><p>${h(opening.lead)}</p><a class="inline-link dossier-mono" href="${url('world', opening.id)}">탑의 세계 읽기 →</a></div>
    </section>
    <section class="deck-block">
      <header class="deck-head"><h2>도시의 풍경</h2><a class="inline-link dossier-mono" href="#cities">도시 전체 보기 →</a></header>
      <div class="sector-grid is-reader">${lore.cities.map(cityCard).join('')}</div>
    </section>
    <section class="deck-block">
      <header class="deck-head"><h2>탑을 살아가는 사람들</h2><a class="inline-link dossier-mono" href="#people">인물 전체 보기 (${cast.length}) →</a></header>
      <div class="op-grid is-reader-featured">${featured.map(p => personCard(p, {compact: true})).join('')}</div>
    </section>
    <div class="split-tables">
      <section class="deck-block"><header class="deck-head"><h2>탑의 사회</h2><a class="inline-link dossier-mono" href="#society">전체 보기 →</a></header>${recordRows('society', lore.society)}</section>
      <section class="deck-block"><header class="deck-head"><h2>등반 시스템</h2><a class="inline-link dossier-mono" href="#systems">전체 보기 →</a></header>${recordRows('systems', lore.systems)}</section>
    </div>
  </div>`;
}

function readerPeopleRoster() {
  const groups = [...new Set(cast.map(p => p.group))];
  const list = filteredCast();
  return `<div class="reader-wrap">
    <header class="reader-page-head dossier-panel">
      <div class="panel-head hatch-strip">
        <span class="dossier-mono">인물 명부</span>
        <span class="dossier-mono panel-count" id="rail-count">${list.length} / ${cast.length}명</span>
      </div>
      <div class="reader-roster-toolbar">
        <label class="rail-search">${icon('search')}<span class="sr-only">이름·소속·직업·대사 검색</span>
          <input type="search" id="atlas-search" data-atlas-search placeholder="이름·소속·직업·대사 검색…" autocomplete="off" value="${h(query)}">
          <kbd class="search-kbd-hint dossier-mono" aria-hidden="true">/</kbd>
        </label>
        <div class="rail-filter-chips" role="group" aria-label="소속 필터">
          ${['', ...groups].map(g => `<button type="button" class="filter-chip" data-group="${h(g)}" aria-pressed="${g === filter}">${h(g || '전체')}</button>`).join('')}
        </div>
        <div class="view-switch" role="group" aria-label="명부 보기 형식">
          <button type="button" class="view-btn dossier-mono" data-roster-view="cards" aria-pressed="${rosterView === 'cards'}">카드</button>
          <button type="button" class="view-btn dossier-mono" data-roster-view="table" aria-pressed="${rosterView === 'table'}">표</button>
        </div>
      </div>
    </header>
    <div id="roster-group-box">${groupDisclosure(filter, Boolean(filter))}</div>
    ${unattributedDisclosure(castContext.unattributed)}
    <div id="roster-output">${rosterView === 'table' ? personTable(list, query) : `<div class="op-grid is-reader-roster">${list.length ? list.map(p => personCard(p, {compact: true, cutout: true, highlight: query})).join('') : '<p class="empty-box">일치하는 인물이 없습니다.</p>'}</div>`}</div>
  </div>`;
}

function readerPersonDetail(person) {
  const p = person.profile;
  const code = codeByName.get(person.name);
  const backgroundLines = profileBackground(person);
  const backgroundTitle = p.brief ? '배역 기록' : '배경';
  return `<div class="reader-wrap">
    <div class="reader-two-col is-profile">
      <aside class="reader-sticky-card dossier-panel" aria-label="인물 요약 파일">
        <header class="panel-head hatch-strip">
          <span class="dossier-mono">${h(code)} · ${h(person.group)}</span>
          <a class="inline-link dossier-mono" href="#people">목록</a>
        </header>
        <div class="sticky-card-scroll">
          <figure class="intel-portrait">${personImage(person, 'fetchpriority="high"', {cutout: true})}<figcaption class="dossier-mono">${h(portraitCaption(person))}</figcaption></figure>
          <dl class="intel-kv">
            <div><dt class="dossier-mono">이름</dt><dd><strong>${h(person.name)}</strong></dd></div>
            <div><dt class="dossier-mono">성별</dt><dd>${h(person.gender)}</dd></div>
            ${personAgeRow(person)}
            <div><dt class="dossier-mono">소속</dt><dd>${h(person.group)}</dd></div>
            <div><dt class="dossier-mono">하는 일</dt><dd>${h(person.role)}</dd></div>
            <div><dt class="dossier-mono">고향</dt><dd>${personHometown(person)}</dd></div>
            <div><dt class="dossier-mono">머무는 곳</dt><dd>${personCityChips(person.name)}</dd></div>
            <div><dt class="dossier-mono">인연</dt><dd class="dossier-mono">${person.relationships?.length || 0}명</dd></div>
          </dl>
          <div class="sticky-card-foot">${adjacentNav('people', cast, person, 'name', 'name')}</div>
        </div>
      </aside>
      <article class="reader-article dossier-panel">
        <header class="panel-head hatch-strip stage-head">
          <h2 class="dossier-mono stage-code-title">인물 기록 · ${h(person.name)}</h2>
          <div class="stage-head-tools">${copyLinkButtonHTML()}${fontPickerHTML()}</div>
        </header>
        <div class="reader-article-body">
          <div class="op-dossier-head">
            <div class="op-dossier-kicker dossier-mono">${h(code)} · ${h(person.group)}</div>
            <h1>${h(person.name)}</h1>
            <p class="op-dossier-role">${h(p.title || person.role)}</p>
            ${backgroundLines.includes(person.summary) ? '' : `<p class="standfirst-bar">${h(person.summary)}</p>`}
          </div>
          ${personProgression(person)}
          ${personSkillTree(person)}
          ${encounterSection(person)}
          ${backgroundLines?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">01</span><h2>${h(backgroundTitle)}</h2></header><div class="chapter-prose">${paragraphs(backgroundLines)}</div></section>` : ''}
          ${p.appearance?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">02</span><h2>외견</h2></header><div class="chapter-prose">${paragraphs(p.appearance)}</div></section>` : ''}
          ${p.behavior?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">03</span><h2>행동 양식</h2></header><div class="chapter-prose">${paragraphs(p.behavior)}</div></section>` : ''}
          ${p.speech?.length ? `<section class="dossier-chapter"><header class="chapter-head"><span class="dossier-mono chapter-num">04</span><h2>말투 샘플</h2></header>${p.voice ? paragraphs([p.voice]) : ''}${dialogueQuotes(p.speech)}</section>` : ''}
          ${originalWorldSection(person)}
          ${relationSection(person)}
          ${groupDisclosure(person.group)}
        </div>
      </article>
    </div>
  </div>`;
}

function readerCityDetail(city) {
  const tier = CITY_TIERS[city.id];
  return `<div class="reader-wrap">
    <div class="reader-two-col is-article">
      <aside class="reader-sticky-toc dossier-panel" aria-label="도시 목차 및 인물">
        <header class="panel-head hatch-strip"><span class="dossier-mono">도시</span></header>
        <div class="toc-inner">
          <nav class="rail-doc-list" aria-label="${lore.cities.length}개 도시">${lore.cities.map(c =>
            `<a class="rail-doc-link${c.id === city.id ? ' is-active' : ''}" href="${url('cities', c.id)}"><span class="dossier-mono">${h(CITY_TIERS[c.id].code)}</span> ${h(c.name)}</a>`
          ).join('')}</nav>
          <div class="rail-section-label dossier-mono">이 문서의 장</div>
          <div class="rail-anchors">${city.sections.map((s, idx) =>
            `<a class="rail-anchor" data-scroll-target="section-${idx}" href="#section-${idx}"><span class="dossier-mono">${String(idx + 1).padStart(2, '0')}</span><span>${h(s.title)}</span></a>`
          ).join('')}</div>
          <div class="rail-section-label dossier-mono">머무는 인물 (${(cityRoutes[city.id] || []).length})</div>
          ${cityResidentsChips(city.id)}
          ${cityNativesChips(city.id) ? `<div class="rail-section-label dossier-mono">이곳 출신 (${cast.filter(p => p.hometown?.place === city.id).length})</div>
          ${cityNativesChips(city.id)}` : ''}
        </div>
      </aside>
      <article class="reader-article dossier-panel">
        <header class="panel-head hatch-strip stage-head">
          <h2 class="dossier-mono stage-code-title">${h(tier.code)} · ${h(city.name)}</h2>
          <div class="stage-head-tools">${copyLinkButtonHTML()}${fontPickerHTML()}</div>
        </header>
        <section class="dossier-hero is-city-reader">
          ${cityPicture(city, 'class="hero-bg" fetchpriority="high"')}
          <div class="hero-overlay">
            <span class="hero-kicker dossier-mono">${h(tier.code)} · ${h(city.kind)}</span>
            <h1>${h(city.name)}</h1>
          </div>
          ${CITY_ART.has(city.id) ? `<button type="button" class="hero-zoom-btn dossier-mono" data-hero-zoom="${h(city.name + '의 풍경')}">풍경 크게 보기</button>` : ''}
        </section>
        ${cityRouteStrip(city.id)}
        <div class="reader-article-body">
          <p class="standfirst-bar">${h(city.lead)}</p>
          ${sectionsHTML(city)}
          ${adjacentNav('cities', lore.cities, city, 'name', 'id')}
        </div>
      </article>
    </div>
  </div>`;
}

function readerLorePage(part, id) {
  const records = lore[part];
  if (!id) {
    return `<div class="reader-wrap">
      <header class="reader-page-head dossier-panel">
        <div class="panel-head hatch-strip"><span class="dossier-mono">${h(CATEGORY_META[part].label)}</span><span class="dossier-mono panel-count">문서 ${records.length}</span></div>
        <div class="reader-page-copy"><h1>${h({world: '탑의 세계', society: '탑의 사회', systems: '등반 시스템', events: '종루 소식'}[part])}</h1><p>${h(DESCRIPTIONS[part])}</p></div>
      </header>
      <div class="chapter-tile-grid is-reader">${records.map((r, idx) => `
        <a class="chapter-card" href="${url(part, r.id)}">
          <div class="chapter-card-top dossier-mono"><span>${String(idx + 1).padStart(2, '0')}</span><span>${r.sections.length}장</span></div>
          <h3>${h(r.title)}</h3>
          <p>${h(r.lead)}</p>
          <span class="inline-link dossier-mono">읽기 →</span>
        </a>`).join('')}</div>
    </div>`;
  }
  const record = records.find(r => r.id === id);
  if (!record) return `<div class="reader-wrap">${missingView()}</div>`;
  return `<div class="reader-wrap">
    <div class="reader-two-col is-article">
      <aside class="reader-sticky-toc dossier-panel" aria-label="${h(CATEGORY_META[part].label)} 목차">
        <header class="panel-head hatch-strip"><span class="dossier-mono">${h(CATEGORY_META[part].label)} 목차</span></header>
        <div class="toc-inner">
          <nav class="rail-doc-list">${records.map(r =>
            `<a class="rail-doc-link${r.id === id ? ' is-active' : ''}" href="${url(part, r.id)}">${h(r.title)}</a>`
          ).join('')}</nav>
          <div class="rail-section-label dossier-mono">이 문서의 장</div>
          <div class="rail-anchors">${record.sections.map((s, idx) =>
            `<a class="rail-anchor" data-scroll-target="section-${idx}" href="#section-${idx}"><span class="dossier-mono">${String(idx + 1).padStart(2, '0')}</span><span>${h(s.title)}</span></a>`
          ).join('')}</div>
        </div>
      </aside>
      <article class="reader-article dossier-panel">
        <header class="panel-head hatch-strip stage-head">
          <h2 class="dossier-mono stage-code-title">${h(CATEGORY_META[part].label)} · ${h(record.title)}</h2>
          <div class="stage-head-tools">${copyLinkButtonHTML()}${fontPickerHTML()}</div>
        </header>
        <div class="reader-article-body">
          <div class="doc-banner">
            <h1>${h(record.title)}</h1>
            <p class="standfirst-bar">${h(record.lead)}</p>
          </div>
          ${sectionsHTML(record)}
          ${adjacentNav(part, records, record, 'title', 'id')}
        </div>
      </article>
    </div>
  </div>`;
}

function renderReaderLayout(part, id) {
  if (part === 'jobs') return `<div class="reader-wrap">${jobsView(id)}</div>`;
  if (part === 'home') return readerHome();
  if (part === 'cities') {
    if (!id) {
      return `<div class="reader-wrap">
        <header class="reader-page-head dossier-panel">
          <div class="panel-head hatch-strip"><span class="dossier-mono">주요 도시</span><span class="dossier-mono panel-count">도시 ${lore.cities.length}</span></div>
          <div class="reader-page-copy"><h1>주요 도시</h1><p>${h(DESCRIPTIONS.cities)}</p></div>
        </header>
        ${cityRouteStrip()}
        <div class="sector-grid is-reader-wide">${lore.cities.map(cityCard).join('')}</div>
      </div>`;
    }
    const city = lore.cities.find(c => c.id === id);
    return city ? readerCityDetail(city) : `<div class="reader-wrap">${missingView()}</div>`;
  }
  if (part === 'people') {
    if (!id) return readerPeopleRoster();
    const person = cast.find(p => p.name === id);
    return person ? readerPersonDetail(person) : `<div class="reader-wrap">${missingView()}</div>`;
  }
  if (['world', 'society', 'systems', 'events'].includes(part)) return readerLorePage(part, id);
  return `<div class="reader-wrap">${missingView()}</div>`;
}

function missingView() {
  return `<div class="empty-box"><h3>항목을 찾을 수 없습니다</h3><p><a class="cta-btn primary" href="#home">도시록 첫 장으로</a></p></div>`;
}

function resolvePageTitle(part, id) {
  if (part === 'jobs') {
    const record = jobs && findJobRecord(jobs, id);
    return record?.branch?.name || record?.job.name || '직업';
  }
  if (part === 'home') return '브리핑 대시보드';
  if (part === 'cities') return (id && lore.cities.find(c => c.id === id)?.name) || '주요 도시';
  if (part === 'people') return (id && cast.find(p => p.name === id)?.name) || '인물 명부';
  if (['world', 'society', 'systems', 'events'].includes(part)) {
    return (id && lore[part].find(r => r.id === id)?.title) || CATEGORY_META[part].label;
  }
  return '도시록';
}

/* ============================================================================
   ZERO-FOOTPRINT TRANSLUCENT OVERLAY SCROLLBARS
   ============================================================================ */
let viewportScrollbar = null;
let panelScrollbars = [];

function createOverlayScrollbar({host, scroller, isViewport = false}) {
  const track = document.createElement('div');
  track.className = 'overlay-scroll-track is-empty' + (isViewport ? ' is-viewport' : '');
  track.setAttribute('aria-hidden', 'true');
  const thumb = document.createElement('div');
  thumb.className = 'overlay-scroll-thumb';
  track.appendChild(thumb);
  host.appendChild(track);

  let rafId = 0;
  let scrollTimer = 0;
  let dragging = false;
  let dragStartY = 0;
  let dragStartTop = 0;
  let cachedMaxScroll = 0;
  let cachedMaxThumbY = 0;

  const getMetrics = () => {
    if (isViewport) {
      const scrollHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      const clientHeight = window.innerHeight;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      return {scrollHeight, clientHeight, scrollTop};
    }
    return {
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight,
      scrollTop: scroller.scrollTop,
    };
  };

  const setScrollTop = nextTop => {
    if (isViewport) window.scrollTo({top: nextTop, behavior: 'auto'});
    else scroller.scrollTop = nextTop;
  };

  const update = () => {
    rafId = 0;
    if (!isViewport) {
      track.style.top = (scroller.offsetTop + 3) + 'px';
    }
    const {scrollHeight, clientHeight, scrollTop} = getMetrics();
    const maxScroll = Math.max(0, scrollHeight - clientHeight);
    if (maxScroll <= 1 || clientHeight <= 0) {
      track.classList.add('is-empty');
      cachedMaxScroll = 0;
      cachedMaxThumbY = 0;
      return;
    }
    track.classList.remove('is-empty');
    const trackH = track.clientHeight;
    if (trackH <= 0) return;
    const thumbH = Math.max(36, Math.min(trackH, Math.round((clientHeight / scrollHeight) * trackH)));
    const maxThumbY = Math.max(1, trackH - thumbH);
    const thumbY = Math.max(0, Math.min(maxThumbY, (scrollTop / maxScroll) * maxThumbY));
    cachedMaxScroll = maxScroll;
    cachedMaxThumbY = maxThumbY;
    thumb.style.height = thumbH + 'px';
    thumb.style.transform = `translate3d(0, ${thumbY.toFixed(1)}px, 0)`;
  };

  const scheduleUpdate = () => {
    if (!rafId) rafId = requestAnimationFrame(update);
  };

  const onScroll = () => {
    track.classList.add('is-scrolling');
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => track.classList.remove('is-scrolling'), 900);
    scheduleUpdate();
  };

  const onPointerDown = event => {
    if (event.button !== 0 || cachedMaxScroll <= 0) return;
    event.preventDefault();
    dragging = true;
    track.classList.add('is-dragging');
    document.body.classList.add('is-overlay-scrolling');
    try { track.setPointerCapture(event.pointerId); } catch {}

    const trackRect = track.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    if (event.target !== thumb) {
      const clickY = event.clientY - trackRect.top - thumbRect.height / 2;
      const ratio = Math.max(0, Math.min(1, clickY / Math.max(1, cachedMaxThumbY)));
      setScrollTop(ratio * cachedMaxScroll);
      update();
    }
    dragStartY = event.clientY;
    dragStartTop = getMetrics().scrollTop;
  };

  const onPointerMove = event => {
    if (!dragging || cachedMaxScroll <= 0) return;
    const deltaY = event.clientY - dragStartY;
    const nextTop = dragStartTop + (deltaY / Math.max(1, cachedMaxThumbY)) * cachedMaxScroll;
    setScrollTop(Math.max(0, Math.min(cachedMaxScroll, nextTop)));
  };

  const endDrag = event => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
    document.body.classList.remove('is-overlay-scrolling');
    try { track.releasePointerCapture(event.pointerId); } catch {}
  };

  const scrollTarget = isViewport ? window : scroller;
  scrollTarget.addEventListener('scroll', onScroll, {passive: true});
  track.addEventListener('pointerdown', onPointerDown);
  track.addEventListener('pointermove', onPointerMove);
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(scheduleUpdate);
    if (isViewport) {
      ro.observe(document.body);
      if (main) ro.observe(main);
    } else {
      ro.observe(host);
      ro.observe(scroller);
    }
  }
  if (isViewport) window.addEventListener('resize', scheduleUpdate, {passive: true});

  scheduleUpdate();
  return {
    update: scheduleUpdate,
    destroy() {
      cancelAnimationFrame(rafId);
      clearTimeout(scrollTimer);
      scrollTarget.removeEventListener('scroll', onScroll);
      track.removeEventListener('pointerdown', onPointerDown);
      track.removeEventListener('pointermove', onPointerMove);
      track.removeEventListener('pointerup', endDrag);
      track.removeEventListener('pointercancel', endDrag);
      if (isViewport) window.removeEventListener('resize', scheduleUpdate);
      if (ro) ro.disconnect();
      track.remove();
    },
  };
}

function initViewportScrollbar() {
  if (!viewportScrollbar) {
    viewportScrollbar = createOverlayScrollbar({
      host: document.body,
      scroller: document.documentElement,
      isViewport: true,
    });
  }
}

function bindPanelScrollbars() {
  for (const sb of panelScrollbars) sb.destroy();
  panelScrollbars = [];
  const pairs = [
    ['.reader-sticky-toc', '.toc-inner'],
    ['.reader-sticky-card', '.sticky-card-scroll'],
    ['.console-rail', '.rail-list, .rail-scroll'],
    ['.console-stage', '.console-stage-body'],
    ['.console-intel', '.intel-scroll'],
  ];
  for (const [hostSel, scrollerSel] of pairs) {
    main.querySelectorAll(hostSel).forEach(hostEl => {
      const scrollerEl = hostEl.querySelector(scrollerSel);
      if (scrollerEl) {
        panelScrollbars.push(createOverlayScrollbar({host: hostEl, scroller: scrollerEl}));
      }
    });
  }
  refreshAllScrollbars();
}

function refreshAllScrollbars() {
  if (viewportScrollbar) viewportScrollbar.update();
  for (const sb of panelScrollbars) sb.update();
  scheduleReadingChrome();
}

/* ============================================================================
   READING PROGRESS, TOC SCROLL SPY, BACK-TO-TOP, LIGHTBOX & KEYBOARD UX
   ============================================================================ */
let chromeRaf = 0;
let scrollSpyCleanup = null;
let chromeStageEl = null;

function activeScrollMetrics() {
  const stage = document.getElementById('stage-scroll');
  if (stage && atlasMode === 'console') {
    return {el: stage, scrollTop: stage.scrollTop, maxScroll: Math.max(0, stage.scrollHeight - stage.clientHeight), isViewport: false};
  }
  const scrollHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  return {el: window, scrollTop, maxScroll: Math.max(0, scrollHeight - window.innerHeight), isViewport: true};
}

function updateReadingChrome() {
  chromeRaf = 0;
  const {scrollTop, maxScroll} = activeScrollMetrics();
  const bar = document.getElementById('reading-progress');
  const fill = document.getElementById('reading-progress-fill');
  if (bar && fill) {
    const showBar = maxScroll > 160;
    bar.classList.toggle('is-active', showBar);
    const ratio = showBar ? Math.max(0, Math.min(1, scrollTop / maxScroll)) : 0;
    fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }
  const topBtn = document.getElementById('atlas-back-top');
  if (topBtn) {
    const showTop = scrollTop > 400;
    if (showTop) {
      if (topBtn.hidden) {
        topBtn.hidden = false;
        void topBtn.offsetWidth;
      }
      topBtn.classList.add('is-visible');
    } else {
      topBtn.classList.remove('is-visible');
      if (!topBtn.hidden) topBtn.hidden = true;
    }
  }
}

function scheduleReadingChrome() {
  if (!chromeRaf) chromeRaf = requestAnimationFrame(updateReadingChrome);
}

function bindScrollSpy() {
  if (scrollSpyCleanup) { scrollSpyCleanup(); scrollSpyCleanup = null; }
  const anchors = [...main.querySelectorAll('.rail-anchor[data-scroll-target]')];
  if (!anchors.length) return;
  const pairs = anchors
    .map(a => ({anchor: a, section: document.getElementById(a.dataset.scrollTarget)}))
    .filter(p => p.section);
  if (!pairs.length) return;

  const stage = document.getElementById('stage-scroll');
  const scroller = (stage && atlasMode === 'console') ? stage : window;
  let spyRaf = 0;

  const syncActive = () => {
    spyRaf = 0;
    const baseTop = scroller === window ? 0 : stage.getBoundingClientRect().top;
    const threshold = baseTop + 148;
    const {scrollTop, maxScroll} = activeScrollMetrics();
    let active = pairs[0];
    if (maxScroll > 0 && scrollTop >= maxScroll - 24) {
      active = pairs[pairs.length - 1];
    } else {
      for (const pair of pairs) {
        if (pair.section.getBoundingClientRect().top <= threshold) active = pair;
      }
    }
    for (const pair of pairs) {
      const on = pair === active;
      pair.anchor.classList.toggle('is-active', on);
      if (on) pair.anchor.setAttribute('aria-current', 'location');
      else pair.anchor.removeAttribute('aria-current');
    }
  };

  const scheduleSpy = () => { if (!spyRaf) spyRaf = requestAnimationFrame(syncActive); };
  scroller.addEventListener('scroll', scheduleSpy, {passive: true});
  window.addEventListener('resize', scheduleSpy, {passive: true});
  syncActive();

  scrollSpyCleanup = () => {
    cancelAnimationFrame(spyRaf);
    scroller.removeEventListener('scroll', scheduleSpy);
    window.removeEventListener('resize', scheduleSpy);
  };
}

function bindReadingChrome() {
  const stage = document.getElementById('stage-scroll');
  if (chromeStageEl && chromeStageEl !== stage) {
    chromeStageEl.removeEventListener('scroll', scheduleReadingChrome);
    chromeStageEl = null;
  }
  if (stage && atlasMode === 'console' && chromeStageEl !== stage) {
    stage.addEventListener('scroll', scheduleReadingChrome, {passive: true});
    chromeStageEl = stage;
  }
  scheduleReadingChrome();
  bindScrollSpy();
}

function openLightbox({src, alt = '', caption = '', pixel = false, cutout = false}) {
  const dlg = document.getElementById('atlas-lightbox');
  const img = document.getElementById('atlas-lightbox-img');
  const cap = document.getElementById('atlas-lightbox-caption');
  if (!dlg || !img || !src) return;
  img.src = src;
  img.alt = alt;
  img.classList.toggle('is-pixel', Boolean(pixel));
  img.classList.toggle('is-cutout', Boolean(cutout));
  if (cap) cap.textContent = caption;
  if (typeof dlg.showModal === 'function') {
    if (!dlg.open) dlg.showModal();
  } else {
    dlg.setAttribute('open', '');
  }
}

function closeLightbox() {
  const dlg = document.getElementById('atlas-lightbox');
  if (!dlg || !dlg.open) return;
  if (typeof dlg.close === 'function') dlg.close();
  else dlg.removeAttribute('open');
}

async function copyShareLink(sectionId = '', trigger = null) {
  const baseHash = url(currentRoute.part, currentRoute.id);
  const fullHash = sectionId ? `${baseHash}?sec=${encodeURIComponent(sectionId)}` : baseHash;
  const fullUrl = location.origin + location.pathname + fullHash;
  let copied = false;
  try {
    await navigator.clipboard?.writeText(fullUrl);
    copied = true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = fullUrl;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      ta.remove();
    } catch {}
  }
  if (!copied) {
    showToast('LINK', '주소 복사에 실패했습니다.');
    return;
  }
  showToast('LINK', sectionId ? '이 장의 주소를 복사했습니다.' : '문서 주소를 복사했습니다.');
  if (trigger) {
    const prev = trigger.dataset.prevLabel ?? trigger.textContent;
    trigger.dataset.prevLabel = prev;
    trigger.classList.add('is-copied');
    trigger.textContent = '복사됨 ✓';
    clearTimeout(trigger._copyTimer);
    trigger._copyTimer = setTimeout(() => {
      trigger.classList.remove('is-copied');
      trigger.textContent = prev;
    }, 1400);
  }
}

function updateRosterLive() {
  const list = filteredCast();
  const countEl = document.getElementById('rail-count');
  if (countEl) countEl.textContent = atlasMode === 'console' ? `${list.length} / ${cast.length}` : `${list.length} / ${cast.length} NPCS`;
  const railList = document.getElementById('console-roster-list');
  if (railList) railList.innerHTML = consoleRosterRows(list, currentRoute.part === 'people' ? currentRoute.id : '');
  const groupBox = document.getElementById('roster-group-box');
  if (groupBox) groupBox.innerHTML = groupDisclosure(filter, Boolean(filter));
  const output = document.getElementById('roster-output');
  if (output) {
    const gridCls = atlasMode === 'console' ? 'op-grid is-console-roster' : 'op-grid is-reader-roster';
    output.innerHTML = rosterView === 'table'
      ? personTable(list, query)
      : `<div class="${gridCls}">${list.length ? list.map(p => personCard(p, {compact: true, cutout: true, highlight: query})).join('') : '<p class="empty-box">일치하는 인물이 없습니다.</p>'}</div>`;
  }
  refreshAllScrollbars();
}

function renderCurrentRoute(scrollReset = true) {
  const {part, id} = currentRoute;
  const label = resolvePageTitle(part, id);
  const meta = CATEGORY_META[part] || CATEGORY_META.home;
  const codeEl = document.getElementById('top-sec-code');
  const nameEl = document.getElementById('top-sec-name');
  if (codeEl) codeEl.textContent = meta.code;
  if (nameEl) nameEl.textContent = label;

  main.innerHTML = atlasMode === 'console'
    ? renderConsoleLayout(part, id, label)
    : renderReaderLayout(part, id);

  if (scrollReset) {
    const enterTarget = main.querySelector('.reader-wrap, .console-stage-body');
    if (enterTarget) enterTarget.classList.add('is-route-enter');
  }

  document.querySelectorAll('#primary a').forEach(link => {
    if (link.hash === '#' + part) link.setAttribute('aria-current', id ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = part === 'home' ? '탑의 도시록 · NPSC' : `${label} · 탑의 도시록`;
  syncDisplayControls();
  if (scrollReset) {
    const stageScroll = document.getElementById('stage-scroll');
    if (stageScroll) stageScroll.scrollTop = 0;
    else window.scrollTo(0, 0);
  }
  bindPanelScrollbars();
  bindReadingChrome();
}

function route(focus = false) {
  let rawHash = location.hash.slice(1);
  let targetSection = '';
  const qIdx = rawHash.indexOf('?');
  if (qIdx >= 0) {
    const params = new URLSearchParams(rawHash.slice(qIdx + 1));
    targetSection = params.get('sec') || '';
    rawHash = rawHash.slice(0, qIdx);
  }
  let path;
  try { path = decodeURIComponent(rawHash).split('/'); } catch { path = ['missing']; }
  let [part = 'home', id = ''] = path;
  if (part === 'jobs') id = path.slice(1).join('/');
  if (part === 'main-content') { main.focus(); return; }
  if (!part) part = 'home';
  if (part === 'people' && id && !cast.find(p => p.name === id)) {
    id = '';
    history.replaceState(history.state, '', url('people'));
  }
  currentRoute = {part, id};
  renderCurrentRoute(true);
  if (part === 'jobs' && !jobs && !jobError) loadJobs();
  if (targetSection) {
    requestAnimationFrame(() => {
      const target = document.getElementById(targetSection);
      if (target) target.scrollIntoView({behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start'});
    });
  }
  if (focus) main.focus({preventScroll: true});
}

function jobsView(id) {
  if (jobs) return jobPageHTML(jobs, id, jobQuery, {portraits: portraitByName, view: jobView});
  return jobError
    ? '<div class="empty-box"><p>직업 기록을 불러오지 못했습니다.</p><button type="button" class="filter-chip" data-retry-jobs>다시 불러오기</button></div>'
    : '<p class="loading" role="status">직업 기록을 불러오는 중…</p>';
}

async function loadJobs() {
  if (jobRequest) return;
  jobRequest = true;
  jobError = false;
  try {
    const response = await fetch('./data/jobs.json');
    if (!response.ok) throw Error();
    const data = await response.json();
    if (!Array.isArray(data.jobs)) throw Error();
    jobs = data.jobs;
    if (searchByName) searchByName = new Map(cast.map(person => [person.name, profileSearchText(person)]));
  } catch {
    jobError = true;
  } finally {
    jobRequest = false;
    if (currentRoute.part === 'jobs') renderCurrentRoute(false);
  }
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-retry-jobs]')) {
    loadJobs();
    renderCurrentRoute(false);
    return;
  }
  const modeBtn = event.target.closest('[data-act="set-mode"]');
  if (modeBtn) { setAtlasMode(modeBtn.dataset.mode); return; }

  const focusBtn = event.target.closest('[data-act="toggle-focus"]');
  if (focusBtn) {
    focusReading = !focusReading;
    const desk = main.querySelector('.console-desk');
    if (desk) desk.classList.toggle('is-focused', focusReading);
    focusBtn.setAttribute('aria-pressed', String(focusReading));
    focusBtn.textContent = focusReading ? 'GRID' : 'FOCUS';
    return;
  }

  const groupBtn = event.target.closest('button[data-group]');
  if (groupBtn) {
    filter = groupBtn.dataset.group;
    main.querySelectorAll('button[data-group]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.group === filter)));
    updateRosterLive();
    return;
  }

  const jumpGroup = event.target.closest('button[data-jump-group]');
  if (jumpGroup) {
    filter = jumpGroup.dataset.jumpGroup;
    query = '';
    location.hash = '#people';
    return;
  }

  const viewBtn = event.target.closest('button[data-roster-view]');
  if (viewBtn) {
    rosterView = viewBtn.dataset.rosterView === 'table' ? 'table' : 'cards';
    try { localStorage.setItem(ROSTER_VIEW_KEY, rosterView); } catch {}
    main.querySelectorAll('button[data-roster-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rosterView === rosterView)));
    updateRosterLive();
    return;
  }

  const jobViewBtn = event.target.closest('button[data-job-view]');
  if (jobViewBtn && jobs) {
    jobView = jobViewBtn.dataset.jobView === 'tree' ? 'tree' : 'role';
    try { localStorage.setItem(JOB_VIEW_KEY, jobView); } catch {}
    main.querySelectorAll('button[data-job-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.jobView === jobView)));
    const title = document.getElementById('job-list-title');
    if (title) title.textContent = jobView === 'tree' ? '전직 트리' : '역할별 전문직';
    document.getElementById('job-results').innerHTML = jobResultsHTML(jobs, jobQuery, {portraits: portraitByName, view: jobView});
    refreshAllScrollbars();
    return;
  }

  const anchor = event.target.closest('a[data-scroll-target]');
  if (anchor) {
    const target = document.getElementById(anchor.dataset.scrollTarget);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start'});
    }
    return;
  }

  const copyBtn = event.target.closest('[data-copy-link]');
  if (copyBtn) {
    event.preventDefault();
    void copyShareLink(copyBtn.dataset.copyLink || '', copyBtn);
    return;
  }

  const backTopBtn = event.target.closest('#atlas-back-top');
  if (backTopBtn) {
    const {el, isViewport} = activeScrollMetrics();
    const behavior = reducedMotion() ? 'auto' : 'smooth';
    if (isViewport) window.scrollTo({top: 0, behavior});
    else el.scrollTo?.({top: 0, behavior});
    return;
  }

  const lbClose = event.target.closest('[data-lightbox-close]');
  if (lbClose) { closeLightbox(); return; }

  const lbDialog = document.getElementById('atlas-lightbox');
  if (lbDialog && event.target === lbDialog) { closeLightbox(); return; }

  const heroZoom = event.target.closest('[data-hero-zoom]');
  if (heroZoom) {
    const heroImg = heroZoom.closest('.dossier-hero')?.querySelector('img.hero-bg');
    if (heroImg?.src) {
      openLightbox({src: heroImg.src, alt: heroImg.alt, caption: heroZoom.dataset.heroZoom || heroImg.alt});
    }
    return;
  }

  const zoomImg = event.target.closest('.prose-figure img, .intel-portrait img');
  if (zoomImg && zoomImg.src) {
    const fig = zoomImg.closest('figure');
    const caption = fig?.querySelector('figcaption')?.textContent?.trim() || zoomImg.alt || '';
    openLightbox({
      src: zoomImg.src,
      alt: zoomImg.alt || '',
      caption,
      pixel: Boolean(fig?.classList.contains('is-pixel')),
      cutout: zoomImg.classList.contains('is-cutout'),
    });
    return;
  }

  const tableRow = event.target.closest('tr[data-href]');
  if (tableRow && !event.target.closest('a')) {
    location.hash = tableRow.dataset.href;
    return;
  }

  if (event.target.closest('[data-act="theme-toggle"]')) {
    queueMicrotask(() => {
      const isDay = root.dataset.theme === 'day';
      showToast('THEME', isDay ? '아이스 슬레이트(SLATE) 모드' : '옵시디언 다크(NIGHT) 모드');
    });
  }
});

document.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  const lb = document.getElementById('atlas-lightbox');
  if (lb?.open) return;

  const target = event.target;
  const inField = target?.matches?.('input, textarea, select, [contenteditable="true"]');

  if (event.key === 'Escape' && target?.matches?.('[data-atlas-search], [data-job-search]')) {
    if (target.value) {
      event.preventDefault();
      target.value = '';
      target.dispatchEvent(new Event('input', {bubbles: true}));
    } else {
      target.blur();
    }
    return;
  }
  if (inField) return;

  if (event.key === '/') {
    const searchInput = document.querySelector('[data-job-search], [data-atlas-search]');
    event.preventDefault();
    if (searchInput) {
      searchInput.focus({preventScroll: false});
      searchInput.select?.();
    } else {
      location.hash = '#people';
      requestAnimationFrame(() => {
        const input = document.getElementById('atlas-search');
        if (input) { input.focus(); input.select?.(); }
      });
    }
    return;
  }

  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    const dir = event.key === 'ArrowLeft' ? 'prev' : 'next';
    const link = main.querySelector(`.adj-link[data-adj="${dir}"]`);
    if (link?.getAttribute('href')) {
      event.preventDefault();
      location.hash = link.getAttribute('href');
    }
  }
});

window.addEventListener('scroll', scheduleReadingChrome, {passive: true});
window.addEventListener('resize', scheduleReadingChrome, {passive: true});

document.addEventListener('input', event => {
  if (event.target.matches?.('[data-job-search]') && jobs) {
    jobQuery = event.target.value;
    document.getElementById('job-results').innerHTML = jobResultsHTML(jobs, jobQuery, {portraits: portraitByName, view: jobView});
    refreshAllScrollbars();
  }
  if (event.target.matches?.('[data-atlas-search]')) {
    query = event.target.value;
    updateRosterLive();
  }
});

document.addEventListener('change', event => {
  if (event.target.matches?.('[data-atlas-width]')) setLayoutWidth(event.target.value);
  if (event.target.matches?.('[data-atlas-font]')) setFontSize(event.target.value);
});

document.addEventListener('toggle', () => refreshAllScrollbars(), true);
main.addEventListener('load', () => refreshAllScrollbars(), true);

document.querySelector('.skip')?.addEventListener('click', event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});

async function start() {
  applyDisplayState();
  renderTopControls();
  initViewportScrollbar();
  try {
    const read = async name => {
      const response = await fetch('./data/' + name + '.json' + new URL(import.meta.url).search);
      if (!response.ok) throw Error();
      return response.json();
    };
    const [world, characters, portraits, context, events] = await Promise.all([
      ...['lore', 'cast', 'portraits', 'cast-context'].map(read), read('events').catch(() => null), loadJobs(),
    ]);
    lore = {...world, events: eventRecords(events)};
    cast = characters;
    castContext = context;
    portraitByName = new Map(portraits.map(p => [p.name, p]));
    codeByName = new Map(cast.map((p, idx) => [p.name, 'NPC-' + String(idx + 1).padStart(2, '0')]));
    citiesByPerson = new Map();
    cityRoutes = {};
    const partners = new Map(cast.filter(p=>p.travelPartner).map(p=>[p.name,p.travelPartner]));
    for (const cityId of Object.keys(CITY_TIERS)) {
      const visitors = cast.filter(p => (p.haunts || []).includes(cityId)).map(p => p.name);
      const names = [...new Set(visitors.flatMap(name=>partners.has(name) ? [name,partners.get(name)] : [name]))];
      cityRoutes[cityId] = names;
      for (const name of names) {
        const arr = citiesByPerson.get(name) || [];
        arr.push(cityId);
        citiesByPerson.set(name, arr);
      }
    }
    searchByName = new Map(cast.map(p => [p.name, profileSearchText(p)]));
    route(false);
    window.addEventListener('hashchange', () => route(true));
  } catch {
    main.innerHTML = '<div class="reader-wrap"><div class="empty-box"><h3>도시록을 불러오지 못했습니다.</h3><p><a class="cta-btn primary" href="">다시 불러오기</a></p></div></div>';
  }
}

start();
