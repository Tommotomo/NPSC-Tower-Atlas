import {escapeHTML as h, icon} from './ui/shared.js';
import {jobEmblemHTML, jobGlyph, pixelIconHTML, resolveJobWeaponIcon} from './atlas-job-icons.js?v=92ae2f317346';
import {ROLE_LABEL, TIER_LABEL, baseFormula, effectText, fieldText, flexAttackFor, formulaText, healerGuardSpec, roleHeading, roleSpec, ATTACK_KIND, HEALER_GUARD_NAMES} from './atlas-skill-roles.js?v=9b070ce12b00';

const awakeningLevels = [50, 75, 100];
const STAT_KO = {STR: '근력', DEX: '민첩', INT: '지능', VIT: '체력', WIS: '지혜', LUK: '행운'};
const effects = {
  insight: {label: '현장 관찰', short: '관찰'},
  guard: {label: '판정 준비와 HP 회복', short: '방호'},
  recover: {label: 'HP 회복', short: '회복'},
  focus: {label: '탐사 마무리와 판정 준비', short: '집중'},
  rally: {label: '판정 준비와 MP 회복', short: '집결'},
};
const levelTier = {15: 1, 30: 2, 50: 3, 75: 4, 100: 5};
const attackOf = job => ['DEX', 'LUK'].includes(job?.training?.stat) ? 'precision' : ['INT', 'WIS'].includes(job?.training?.stat) ? 'arcane' : 'melee';
// 전투에서 맡는 역할. 게임과 같은 jobs.json 기술의 combat.role을 그대로 읽는다(계수는 atlas-skill-roles.js).
// 전문직(레벨 30)마다 하나. 기본직은 갈래가 여러 역할로 나뉠 수 있다.
export const JOB_ROLES = [
  {id: 'tank', label: '탱커', en: 'Tank', text: '앞에 서서 보호 · 도발 · 회피 · 보호막으로 일행이 받을 공격을 대신 받는다.'},
  {id: 'dealer', label: '딜러', en: 'Damage', text: '가장 큰 피해를 준다. 돌격 · 저격 · 암살 · 술법 · 제압 · 지속 · 파쇄 · 차단으로 나뉜다.'},
  {id: 'healer', label: '힐러', en: 'Healer', text: '다친 동료의 체력을 되찾는다. 스스로를 지킬 호신기를 따로 하나 갖는다.'},
  {id: 'support', label: '보조', en: 'Support', text: '노출 · 감속 · 봉인 · 고무 · 연계 · 보급으로 싸움의 판을 바꾼다.'},
];
export const branchRole = branch => JOB_ROLES.find(role => role.id === branch?.skill?.combat?.role) || JOB_ROLES[3];
const roleTag = branch => { const role = branchRole(branch); return `<span class="job-role-tag is-${role.id}">${h(role.label)}</span>`; };

const jobLink = (job, branch) => '#jobs/' + [job.id, branch?.id].filter(Boolean).map(encodeURIComponent).join('/');
const personLink = name => '#people/' + encodeURIComponent(name);
const searchText = value => String(value).normalize('NFKC').toLocaleLowerCase('ko').replace(/\s/gu, '');

function highlightJobText(text, query) {
  const raw = String(text ?? '');
  const terms = String(query ?? '').trim().split(/\s+/u).filter(Boolean);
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

const progression = [
  ['1–14', '견습', '단검과 곤봉으로 내게 맞는 전투 방식을 익힌다.', () => pixelIconHTML(resolveJobWeaponIcon('단검'), 16)],
  ['15', '기본직', '첫 직업을 골라 직업 기술과 무기를 익힌다.', () => jobGlyph('stat', 14)],
  ['30', '전문직', '기본직에서 이어지는 두세 갈래 중 하나를 고른다.', () => jobGlyph('branch', 14)],
  ['50 · 75', '1차 · 2차 각성', '전문직을 이어 가며 새 칭호와 각성기를 얻는다.', () => jobGlyph('ability', 14)],
  ['100', '최종 각성', '100층 귀환자의 인장을 갖추면 마지막 각성기를 익힌다.', () => jobGlyph('crown', 14)],
  ['150', '개척기 창안', '101층 이상을 탐사한 뒤 익힌 기술 하나를 골라 개척기로 발전시킨다.', () => jobGlyph('power', 14)],
  ['200', '개척기 전승', '200층 정상 조우를 마치고 창안한 기술을 후대에 전한다.', () => jobGlyph('crown', 14)],
];

export function findJobRecord(jobs, id) {
  const [jobId, branchId, ...rest] = id.split('/');
  const job = jobs.find(record => record.id === jobId);
  const branch = job?.branches.find(record => record.id === branchId);
  if (!job || rest.length || (branchId && !branch)) return null;
  return {job, branch};
}

function mentorAvatarHTML(name, portraits, size = 22) {
  const asset = portraits?.get?.(name)?.asset;
  if (!asset) return `<span class="job-mentor-fallback dossier-mono" aria-hidden="true">${h(name.slice(0, 1))}</span>`;
  return `<img class="job-mentor-avatar" src="./assets/portraits/${encodeURIComponent(asset.replace(/^portraits\//, ''))}" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`;
}

function mentorLinkHTML(training, portraits, {compact = false} = {}) {
  if (!training?.mentor) return '';
  const name = training.mentor;
  const place = !compact && training.place ? `<span class="job-mentor-place">· ${h(training.place)}</span>` : '';
  return `<a class="job-mentor-chip${compact ? ' is-compact' : ''}" href="${personLink(name)}" title="수련 참고 인물 · ${h(name)}${training.place ? ' (' + h(training.place) + ')' : ''}">${mentorAvatarHTML(name, portraits, compact ? 16 : 22)}<span>${h(name)}</span>${place}</a>`;
}

function cardWeaponsHTML(record, query = '') {
  const mainIcon = resolveJobWeaponIcon(record.weapon);
  const sideIcon = resolveJobWeaponIcon(record.sidearm);
  return `<dl class="job-arms job-arms-pills">
    <div class="job-pill is-main-arm" title="주무기 · ${h(record.weapon)}"><dt>주</dt><dd>${pixelIconHTML(mainIcon, 16)}<strong>${highlightJobText(record.weapon, query)}</strong></dd></div>
    <div class="job-pill is-side-arm" title="교체용 보조무기 · ${h(record.sidearm)}"><dt>보조</dt><dd>${pixelIconHTML(sideIcon, 16)}<span>${highlightJobText(record.sidearm, query)}</span></dd></div>
  </dl>`;
}

function awakeningDiamondsHTML(level) {
  const count = level === 50 ? 1 : level === 75 ? 2 : level === 100 ? 3 : 0;
  if (!count) return '';
  return `<span class="job-awaken-pips" aria-label="${count}차 각성">${'<i aria-hidden="true"></i>'.repeat(count)}</span>`;
}

function specMatrixHTML(job, current, portraits) {
  const mainIcon = resolveJobWeaponIcon(current.weapon);
  const sideIcon = resolveJobWeaponIcon(current.sidearm);
  const mentorChip = mentorLinkHTML(job.training, portraits);
  const flexNote = current.id === 'summoner'
    ? '정밀 공격 주 능력치 보정(DEX·LUK 중 높은 값 ×1.5) · '
    : current.id === 'spellbreaker'
      ? '마력 공격 주 능력치 보정(INT·WIS 중 높은 값 ×1.5) · '
      : '';
  const statText = job.training?.stat
    ? `<strong>${h(job.training.stat)} 15+ → 유료 MP -1</strong><small>${h(flexNote)}호흡 정비 한 턴 최대 4 MP 회복</small>`
    : '<strong>호흡 정비 +4 MP</strong><small>한 턴에 최대 4 MP 회복</small>';
  return `<dl class="job-spec-matrix" aria-label="직업 무기와 수련 사양">
    <div class="job-spec-cell is-main">
      <div class="job-spec-ico is-point">${pixelIconHTML(mainIcon, 32)}</div>
      <div class="job-spec-copy">
        <dt class="dossier-mono">주무기 · 경험치 +5</dt>
        <dd><strong>${h(current.weapon)}</strong><small>관찰·해결 주 단서나 조우 완료 시 경험치 +5</small></dd>
      </div>
    </div>
    <div class="job-spec-cell is-side">
      <div class="job-spec-ico is-sub">${pixelIconHTML(sideIcon, 32)}</div>
      <div class="job-spec-copy">
        <dt class="dossier-mono">보조무기 · 마나 · 대기 −1</dt>
        <dd><strong>${h(current.sidearm)}</strong><small>유료 기술 MP·각성기 대기 -1 (최소 1 MP)</small></dd>
      </div>
    </div>
    <div class="job-spec-cell">
      <div class="job-spec-ico">${jobGlyph('stat', 18)}</div>
      <div class="job-spec-copy">
        <dt class="dossier-mono">주 능력치 수련</dt>
        <dd>${statText}</dd>
      </div>
    </div>
    <div class="job-spec-cell">
      <div class="job-spec-ico">${jobGlyph('pin', 18)}</div>
      <div class="job-spec-copy">
        <dt class="dossier-mono">수련 참고 인물</dt>
        <dd>${mentorChip || '<span class="job-mentor-none">현장 독학 (지정 참고 인물 없음)</span>'}</dd>
      </div>
    </div>
  </dl>`;
}

function skillText(skill) {
  const effectLabel = effects[skill.effect]?.label || '';
  const role = skill.combat ? roleHeading(roleSpec(skill.combat, 1)) + ' ' + ROLE_LABEL[skill.combat.role] : '';
  return [skill.name, skill.text, effectLabel, role, skill.trait, skill.ability,
    ...(skill.traitMatch || []), ...(skill.abilityMatch || [])].join(' ');
}

function jobSearchResults(jobs, query) {
  const term = searchText(query);
  return jobs.flatMap((job, index) => {
    const general = [job.name, job.intro, job.weapon, job.sidearm, job.training?.stat, job.training?.mentor, job.training?.place, skillText(job.skill)].join(' ');
    const branches = searchText(general).includes(term) ? job.branches : job.branches.filter(branch => {
      const specific = [branch.name, branch.action, branch.weapon, branch.sidearm, ...branch.titles,
        ...[branch.skill, ...branch.awakenings].map(skillText)].join(' ');
      return searchText(specific).includes(term);
    });
    return branches.length ? [{job, branches, index}] : [];
  });
}

// 역할별 보기: 전문직을 탱커 · 딜러 · 힐러 · 보조로 묶는다. 검색어가 있으면 맞는 갈래만 남긴다.
function roleResultsHTML(matches, query = '') {
  const sections = JOB_ROLES.map(role => {
    const rows = matches.flatMap(({job, branches}) => branches.filter(branch => branchRole(branch).id === role.id).map(branch => ({job, branch})));
    if (!rows.length) return '';
    return `<section class="job-role-group is-${role.id}" aria-labelledby="job-role-${role.id}">
      <header class="job-role-head">
        <h3 id="job-role-${role.id}"><span class="job-role-mark" aria-hidden="true"></span>${h(role.label)}<i>${h(role.en)}</i></h3>
        <p>${h(role.text)}</p>
        <span class="job-role-count">${rows.length}</span>
      </header>
      <ul class="job-role-list">${rows.map(({job, branch}) => `
        <li><a class="job-role-card" href="${jobLink(job, branch)}">
          <span class="job-crest-box is-card">${jobEmblemHTML(branch.id, 28)}</span>
          <span class="job-role-copy">
            <small>${highlightJobText(job.name, query)} ›</small>
            <strong>${highlightJobText(branch.name, query)}</strong>
            <span class="job-role-arms">${pixelIconHTML(resolveJobWeaponIcon(branch.weapon), 16)}${highlightJobText(branch.weapon, query)}<em>·</em>${highlightJobText(branch.sidearm, query)}</span>
          </span>
        </a></li>`).join('')}</ul>
    </section>`;
  }).join('');
  return `<div class="job-role-groups">${sections}</div>`;
}

export function jobResultsHTML(jobs, query, options = {}) {
  const {portraits = null, view = 'role'} = options;
  const matches = jobSearchResults(jobs, query);
  if (view === 'role') {
    const count = matches.reduce((sum, match) => sum + match.branches.length, 0);
    return `<p class="job-count dossier-mono" role="status">전문직 ${count}</p>
      ${matches.length ? roleResultsHTML(matches, query) : '<p class="empty-box">일치하는 직업이 없습니다. 다른 직업명이나 무기, 기술을 입력해 주세요.</p>'}`;
  }
  const count = matches.reduce((sum, match) => sum + match.branches.length, 0);
  return `<p class="job-count dossier-mono" role="status">기본직 ${matches.length} · 전문직 ${count}</p>
    ${matches.length ? `<div class="jobs-grid">${matches.map(({job, branches, index}) => {
      const code = 'JOB-' + String(index + 1).padStart(2, '0');
      const stat = job.training?.stat;
      const mentor = mentorLinkHTML(job.training, portraits, {compact: true});
      return `<article class="job-card">
        <div class="job-card-bar hatch-strip dossier-mono">
          <span class="job-card-code">${h(String(index + 1).padStart(2, '0'))}${stat ? ' · ' + h(STAT_KO[stat] || stat) : ''}</span>
          <span class="job-card-branches">갈래 ${job.branches.length}</span>
        </div>
        <div class="job-card-inner">
          <header class="job-card-head">
            <a class="job-crest-box is-card" href="${jobLink(job)}" aria-label="${h(job.name)} 기본직 상세 보기">
              ${jobEmblemHTML(job.id, 30)}
            </a>
            <div class="job-card-meta">
              <h3><a href="${jobLink(job)}">${highlightJobText(job.name, query)}</a></h3>
              ${cardWeaponsHTML(job, query)}
            </div>
          </header>
          <p class="job-card-intro">${highlightJobText(job.intro, query)}</p>
          <footer class="job-card-foot">
            <div class="job-card-foot-head">
              <span class="job-foot-label dossier-mono">레벨 30 전문직</span>
              ${mentor}
            </div>
            <ul class="job-paths" aria-label="${h(job.name)}의 전문직">${branches.map(branch =>
              `<li><a href="${jobLink(job, branch)}">${jobEmblemHTML(branch.id, 16)}<span>${highlightJobText(branch.name, query)}</span>${roleTag(branch)}</a></li>`
            ).join('')}</ul>
          </footer>
        </div>
      </article>`;
    }).join('')}</div>` : '<p class="empty-box">일치하는 직업이 없습니다. 다른 직업명이나 무기, 기술을 입력해 주세요.</p>'}`;
}

function indexHTML(jobs, query, options = {}) {
  const totalBranches = jobs.reduce((sum, job) => sum + job.branches.length, 0);
  const daggerIco = pixelIconHTML(resolveJobWeaponIcon('단검'), 16);
  const clubIco = pixelIconHTML(resolveJobWeaponIcon('곤봉'), 16);
  return `<section class="job-intro dossier-panel">
      <div class="panel-head hatch-strip">
        <span class="dossier-mono">전직 계보</span>
        <span class="dossier-mono panel-count">기본직 ${jobs.length} · 전문직 ${totalBranches}</span>
      </div>
      <div class="reader-page-copy job-intro-head">
        <div class="job-intro-copy">
          <h1>등반자의 직업</h1>
          <p>레벨 15에 기본직을, 레벨 30에 전문직을 고른다. 전문직에 따라 무기와 세 번의 각성기가 달라진다. 레벨 50·100·150에는 직업을 하나씩 더 배운다. <a class="inline-link" href="#systems/extra-jobs">추가 직업 →</a></p>
        </div>
        <div class="job-novice-arms" aria-label="견습 기본 무기">
          <span class="dossier-mono job-novice-k">견습 무기</span>
          <span class="job-pill is-main-arm">${daggerIco}<strong>단검</strong></span>
          <span class="job-pill is-side-arm">${clubIco}<span>곤봉</span></span>
        </div>
      </div>
      <details class="job-progression"><summary>견습부터 개척기 전승까지</summary>
        <ol>${progression.map(([level, title, desc, ico]) =>
          `<li><span class="job-prog-ico">${ico()}</span><span class="job-level dossier-mono">Lv.${h(level)}</span><strong>${h(title)}</strong><p>${h(desc)}</p></li>`
        ).join('')}</ol>
        <p>견습의 주무기는 단검, 교체용 보조무기는 곤봉이다. 탑은 총 200층이며 인류의 도달 기록은 100층까지다. 레벨은 등반자 개인의 성장 단계다.</p>
      </details>
    </section>
    <section class="job-directory" aria-labelledby="job-list-title">
      <header class="job-directory-tools"><h2 id="job-list-title">${options.view === 'tree' ? '전직 트리' : '역할별 전문직'}</h2>
        <div class="view-switch job-view-switch" role="group" aria-label="직업 보기 방식">
          <button type="button" class="view-btn" data-job-view="role" aria-pressed="${options.view !== 'tree'}">역할별</button>
          <button type="button" class="view-btn" data-job-view="tree" aria-pressed="${options.view === 'tree'}">계보별</button>
        </div>
        <label class="rail-search">${icon('search')}<span class="sr-only">직업·무기·기술·형질·이능 검색</span>
          <input type="search" data-job-search placeholder="직업·무기·기술·형질·이능 검색" autocomplete="off" value="${h(query)}">
          <kbd class="search-kbd-hint dossier-mono" aria-hidden="true">/</kbd>
        </label>
      </header>
      <div id="job-results">${jobResultsHTML(jobs, query, options)}</div>
    </section>`;
}

// 기술 설명: 분류 · 계산식 · 효과 · 비용 · 현장. 계수는 atlas-skill-roles.js 표.
function roleSheetHTML(spec, attack, field, {flexStat = false} = {}) {
  const heal = spec.role === 'healer';
  const rows = [
    ['분류', roleHeading(spec) + ' · ' + (heal ? '회복' : ATTACK_KIND[attack] + ' 공격')],
    ['계산식', formulaText(spec), heal ? 'WIS는 등반자의 지혜 능력치' : baseFormula(attack, {flexStat})],
    ['효과', effectText(spec)],
    ['비용', 'MP ' + spec.mpCost + ' · 대기 ' + spec.cooldown + '라운드', '수련 능력치 15·30 이상이면 MP −1·−2, 보조 무기를 들면 MP −1'],
    ['현장', field],
  ].filter(([, value]) => value);
  return `<dl class="job-role-sheet">${rows.map(([label, value, note]) =>
    `<div><dt>${h(label)}</dt><dd>${h(value)}${note ? `<small>${h(note)}</small>` : ''}</dd></div>`).join('')}</dl>`;
}

function healerGuardHTML(job, tier) {
  const spec = healerGuardSpec(tier);
  const name = HEALER_GUARD_NAMES[job.id] || '호신의 일격';
  return `<li class="job-skill is-guard"><div class="job-tl-node"><div class="job-tl-box">${jobGlyph('power', 20)}</div><span class="job-tl-lv dossier-mono">고정</span></div>
    <div class="job-tl-card"><div class="job-skill-head"><div class="job-skill-titles"><span class="job-rank dossier-mono">힐러 호신기 · 준비 칸 밖</span><h3>${h(name)}</h3></div></div>
    ${roleSheetHTML(spec, attackOf(job), '')}<small class="job-match">단계에 따라 B × 1.4 → 1.5 → 1.6 · 1.7 · 1.8</small></div></li>`;
}

function skillHTML(level, title, skill, {isAwakening = false, job = null, branch = null} = {}) {
  const effectMeta = effects[skill.effect] || {label: skill.effect || '기술', short: '기술'};
  const spec = skill.combat ? roleSpec(skill.combat, levelTier[level] || 1) : null;
  const attack = attackOf(job);
  const flexStat = flexAttackFor(branch?.id, skill.id) === attack;
  const variants = [
    ['trait', '형질 운용', skill.trait, skill.traitMatch],
    ['ability', '이능 응용', skill.ability, skill.abilityMatch],
  ];
  return `<li class="job-skill${isAwakening ? ' is-awakening' : ''}">
      <div class="job-tl-node">
        <div class="job-tl-box" title="${h(effectMeta.label)}">${jobGlyph('ef-' + skill.effect, 20)}</div>
        <span class="job-tl-lv dossier-mono">Lv.${level}</span>
        ${awakeningDiamondsHTML(level)}
      </div>
      <div class="job-tl-card">
        <div class="job-skill-head">
          <div class="job-skill-titles">
            <span class="job-rank dossier-mono">${h(title)}</span>
            <h3>${h(skill.name)}</h3>
          </div>
          <div class="job-skill-badges">
            <span class="job-pill is-point" title="형질 운용 보유">${jobGlyph('trait', 11)}형질</span>
            <span class="job-pill is-sub" title="이능 응용 보유">${jobGlyph('ability', 11)}이능</span>
          </div>
        </div>
        <div class="job-skill-effect" aria-label="기술 분류">
          ${spec ? `<span class="job-pill is-point">${h(roleHeading(spec))}</span>` : ''}
          <span class="job-pill dossier-mono">${h(TIER_LABEL[levelTier[level]] || '')}</span>
          <span class="job-pill is-sub">${jobGlyph('ef-' + skill.effect, 11)}현장 · ${h(effectMeta.label)}</span>
        </div>
        ${spec ? roleSheetHTML(spec, attack, fieldText(skill.effect, skill.power), {flexStat}) : `<p class="job-skill-desc">${h(skill.text)}</p>`}
        <details class="job-variants">
          <summary>
            <span class="job-var-chev" aria-hidden="true">▸</span>
            <span>형질·이능에 따른 운용</span>
          </summary>
          <dl class="job-variants-grid">${variants.map(([kind, label, text, terms]) => `<div class="job-variant-card is-${kind}">
            <dt>${jobGlyph(kind, 13)}<span>${h(label)}</span></dt>
            <dd><p>${h(text)}</p>
              ${terms?.length ? `<small class="job-match">적용 기록 · ${h(terms.join(' / '))}</small>` : ''}
              ${kind === 'trait' && skill.minimumStrength ? `<small class="job-match">강도 수치 기입 시 ${h(skill.minimumStrength)} 이상</small>` : ''}
            </dd>
          </div>`).join('')}</dl>
        </details>
      </div>
    </li>`;
}

function detailHTML(jobs, job, branch, options = {}) {
  const {portraits = null} = options;
  const current = branch || job;
  const jobIndex = jobs.indexOf(job);
  const jobCode = jobIndex >= 0 ? 'JOB-' + String(jobIndex + 1).padStart(2, '0') : 'JOB';
  const branches = job.branches.map(item =>
    `<li><a href="${jobLink(job, item)}"${branch === item ? ' aria-current="page"' : ''}>${jobEmblemHTML(item.id, 16)}<span>${h(item.name)}</span>${item.skill?.combat ? roleTag(item) : ''}</a></li>`
  ).join('');
  const current0 = branch || job;
  const entries = branch
    ? [skillHTML(30, branch.name, branch.skill, {job, branch}),
        ...branch.awakenings.map((skill, i) => skillHTML(awakeningLevels[i], branch.titles[i], skill, {isAwakening: true, job, branch}))]
    : [skillHTML(15, job.name, job.skill, {job})];
  if (current0.skill?.combat?.role === 'healer') entries.unshift(healerGuardHTML(job, branch ? 2 : 1));
  return `<nav class="job-crumb" aria-label="직업 목차"><a href="#jobs">전체 직업</a>
      ${branch ? `<span aria-hidden="true">/</span><a href="${jobLink(job)}">${h(job.name)}</a>` : ''}
      <span aria-hidden="true">/</span><span aria-current="page">${h(current.name)}</span></nav>
    <div class="job-record">
      <article class="job-document dossier-panel">
        <div class="panel-head hatch-strip">
          <span class="dossier-mono">${branch ? '레벨 30 전문직' : '레벨 15 기본직'}</span>
          <span class="dossier-mono panel-count">${branch ? '각성 3' : '갈래 ' + job.branches.length}</span>
        </div>
        <div class="job-document-body">
          <header class="doc-banner job-hero-banner">
            <div class="job-crest-box is-hero">
              ${jobEmblemHTML(branch ? branch.id : job.id, 36)}
            </div>
            <div class="job-hero-copy">
              <div class="job-hero-title-row">
                <span class="job-split-tag dossier-mono">
                  <span class="job-split-k">Lv.${branch ? 30 : 15}</span>
                  <span class="job-split-v">${branch ? h(job.name) + ' 계열' : '기본직'}</span>
                </span>
                ${branch ? roleTag(branch) : ''}
                <h1>${h(current.name)}</h1>
              </div>
              <p class="standfirst-bar">${h(branch ? branch.action : job.intro)}</p>
            </div>
          </header>
          ${specMatrixHTML(job, current, portraits)}
          ${job.training?.specialty ? `<div class="job-specialty-banner">${jobGlyph('ef-insight', 14)}<span><strong>직업 특기</strong> · ${h(job.training.specialty)}</span></div>` : ''}
          <section class="job-skills-section">
            <header class="job-skills-head">
              <h2>${jobGlyph('rules', 15)}<span>${branch ? '전문 기술 · 각성 계보' : '기본 기술'}</span></h2>
              <span class="dossier-mono job-skills-count">${branch ? 'LV.30 → 50 → 75 → 100' : 'LV.15 BASE'}</span>
            </header>
            <ol class="job-skills${entries.length > 1 ? ' is-timeline' : ''}">${entries.join('')}</ol>
          </section>
          ${branch ? `<p class="job-condition">${jobGlyph('crown', 14)}<span>Lv.100 최종 각성에는 100층 귀환자의 인장이 필요하다. Lv.150에는 101층 이상을 탐사하고 익힌 기술 하나를 골라 개척기를 창안한다. Lv.200에 정상 조우를 마치면 그 기술을 전승한다. 두 단계 모두 전문직 무기를 이어 쓴다.</span></p>` : ''}
        </div>
      </article>
      <nav class="job-siblings dossier-panel" aria-label="${h(job.name)} 전직 갈래">
        <div class="panel-head hatch-strip"><span class="job-siblings-head">${jobGlyph('branch', 12)}<span>Lv.30 전직 갈래</span></span></div>
        <a class="job-parent" href="${jobLink(job)}"${!branch ? ' aria-current="page"' : ''}>${jobEmblemHTML(job.id, 17)}<span>${h(job.name)}</span><small class="dossier-mono">Lv.15</small></a>
        <ul class="job-paths">${branches}</ul>
      </nav>
    </div>`;
}

export function jobPageHTML(jobs, id, query, options = {}) {
  if (!id) return indexHTML(jobs, query, options);
  const record = findJobRecord(jobs, id);
  return record ? detailHTML(jobs, record.job, record.branch, options)
    : '<div class="empty-box"><h2>직업 기록을 찾을 수 없습니다</h2><a class="inline-link" href="#jobs">전체 직업 보기 →</a></div>';
}
