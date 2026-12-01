import {escapeHTML as h, icon} from './ui/shared.js';

const awakeningLevels = [50, 75, 100];
const effects = {insight: '현장 관찰', guard: '판정 준비와 HP 회복', recover: 'HP 회복', focus: '탐사 마무리와 판정 준비', rally: '판정 준비와 MP 회복'};
const jobLink = (job, branch) => '#jobs/' + [job.id, branch?.id].filter(Boolean).map(encodeURIComponent).join('/');
const searchText = value => String(value).normalize('NFKC').toLocaleLowerCase('ko').replace(/\s/gu, '');

const progression = [
  ['1–14', '견습', '단검과 곤봉으로 내게 맞는 전투 방식을 익힌다.'],
  ['15', '기본직', '첫 직업을 골라 직업 기술과 무기를 익힌다.'],
  ['30', '전문직', '기본직에서 이어지는 두세 갈래 중 하나를 고른다.'],
  ['50 · 75', '1차 · 2차 각성', '전문직을 이어 가며 새 칭호와 각성기를 얻는다.'],
  ['100', '최종 각성', '100층 귀환자의 인장을 갖추면 마지막 각성기를 익힌다.'],
  ['150', '개척기 창안', '101층 이상을 탐사한 뒤 익힌 기술 하나를 골라 개척기로 발전시킨다.'],
  ['200', '개척기 전승', '200층 정상 조우를 마치고 창안한 기술을 후대에 전한다.'],
];

export function findJobRecord(jobs, id) {
  const [jobId, branchId, ...rest] = id.split('/');
  const job = jobs.find(record => record.id === jobId);
  const branch = job?.branches.find(record => record.id === branchId);
  if (!job || rest.length || (branchId && !branch)) return null;
  return {job, branch};
}

function weaponList(record) {
  return `<dl class="job-arms"><div><dt>주무기</dt><dd>${h(record.weapon)}</dd></div><div><dt>교체용 보조무기</dt><dd>${h(record.sidearm)}</dd></div></dl>`;
}

function skillText(skill) {
  return [skill.name, skill.text, effects[skill.effect], skill.trait, skill.ability,
    ...(skill.traitMatch || []), ...(skill.abilityMatch || [])].join(' ');
}

function jobSearchResults(jobs, query) {
  const term = searchText(query);
  return jobs.flatMap(job => {
    const general = [job.name, job.intro, job.weapon, job.sidearm, job.training?.stat,job.training?.mentor,job.training?.place,skillText(job.skill)].join(' ');
    const branches = searchText(general).includes(term) ? job.branches : job.branches.filter(branch => {
      const specific = [branch.name, branch.action, branch.weapon, branch.sidearm, ...branch.titles,
        ...[branch.skill, ...branch.awakenings].map(skillText)].join(' ');
      return searchText(specific).includes(term);
    });
    return branches.length ? [{job, branches}] : [];
  });
}

export function jobResultsHTML(jobs, query) {
  const matches = jobSearchResults(jobs, query);
  const count = matches.reduce((sum, match) => sum + match.branches.length, 0);
  return `<p class="job-count" role="status">기본직 ${matches.length} · 전문직 ${count}</p>
    ${matches.length ? `<div class="jobs-grid">${matches.map(({job, branches}) =>
      `<article class="job-card">
        <h3><a href="${jobLink(job)}">${h(job.name)}</a></h3>${weaponList(job)}
        <p>${h(job.intro)}</p>
        <ul class="job-paths" aria-label="${h(job.name)}의 전문직">${branches.map(branch =>
          `<li><a href="${jobLink(job, branch)}">${h(branch.name)}</a></li>`).join('')}</ul>
      </article>`).join('')}</div>` : '<p class="empty-box">일치하는 직업이 없습니다. 다른 직업명이나 무기, 기술을 입력해 주세요.</p>'}`;
}

function indexHTML(jobs, query) {
  return `<section class="job-intro dossier-panel">
      <div class="panel-head hatch-strip"><span class="dossier-mono">06 JOB // 전직 계보</span></div>
      <div class="reader-page-copy"><h1>등반자의 직업</h1><p>레벨 15에 기본직을, 레벨 30에 전문직을 고른다. 전문직에 따라 무기와 세 번의 각성기가 달라진다.</p></div>
      <details class="job-progression"><summary>견습부터 개척기 전승까지</summary>
        <ol>${progression.map(([level, title, desc]) =>
          `<li><span class="job-level dossier-mono">Lv.${h(level)}</span><strong>${h(title)}</strong><p>${h(desc)}</p></li>`).join('')}</ol>
        <p>견습의 주무기는 단검, 교체용 보조무기는 곤봉이다. 탑은 총 200층이며 인류의 도달 기록은 100층까지다. 레벨은 등반자 개인의 성장 단계다.</p>
      </details>
    </section>
    <section class="job-directory" aria-labelledby="job-list-title">
      <header class="job-directory-tools"><h2 id="job-list-title">전직 트리</h2>
        <label class="rail-search">${icon('search')}<span class="sr-only">직업·무기·기술·형질·이능 검색</span>
          <input type="search" data-job-search placeholder="직업·무기·기술·형질·이능 검색" autocomplete="off" value="${h(query)}">
        </label>
      </header>
      <div id="job-results">${jobResultsHTML(jobs, query)}</div>
    </section>`;
}

function skillHTML(level, title, skill) {
  const variants = [['형질 운용', skill.trait, skill.traitMatch], ['이능 응용', skill.ability, skill.abilityMatch]];
  return `<li class="job-skill">
      <div class="job-skill-head"><span class="job-level dossier-mono">Lv.${level}</span><div><span class="job-rank">${h(title)}</span><h3>${h(skill.name)}</h3></div></div>
      <p>${h(skill.text)}</p><span class="job-skill-effect">${h(effects[skill.effect])} · 기본 위력 ${h(skill.power)} · 기본 ${h(skill.mpCost || 0)} MP · 이능 응용 ${h((skill.mpCost || 0)+skill.power+1)} MP</span>
      <details class="job-variants"><summary>형질·이능에 따른 운용</summary>
        <dl>${variants.map(([name, text, terms]) => `<div><dt>${h(name)}</dt><dd>${h(text)}
          ${terms?.length ? `<small class="job-match">적용 기록 · ${h(terms.join(' / '))}</small>` : ''}
          ${name==='형질 운용' && skill.minimumStrength ? `<small>강도 수치 기입 시 ${h(skill.minimumStrength)} 이상</small>` : ''}</dd></div>`).join('')}</dl>
      </details>
    </li>`;
}

function detailHTML(job, branch) {
  const current = branch || job;
  const branches = job.branches.map(item =>
    `<li><a href="${jobLink(job, item)}"${branch === item ? ' aria-current="page"' : ''}>${h(item.name)}</a></li>`).join('');
  const entries = branch ? [skillHTML(30, branch.name, branch.skill),
    ...branch.awakenings.map((skill, i) => skillHTML(awakeningLevels[i], branch.titles[i], skill))] : [skillHTML(15, job.name, job.skill)];
  return `<nav class="job-crumb" aria-label="직업 목차"><a href="#jobs">전체 직업</a>
      ${branch ? `<span aria-hidden="true">/</span><a href="${jobLink(job)}">${h(job.name)}</a>` : ''}
      <span aria-hidden="true">/</span><span aria-current="page">${h(current.name)}</span></nav>
    <div class="job-record">
      <article class="job-document dossier-panel">
        <div class="panel-head hatch-strip"><span class="dossier-mono">Lv.${branch ? '30 // 전문직' : '15 // 기본직'}</span></div>
        <div class="job-document-body"><header class="doc-banner"><h1>${h(current.name)}</h1><p class="standfirst-bar">${h(branch ? branch.action : job.intro)}</p></header>
          ${weaponList(current)}
          ${job.training ? `<p>주 능력치 ${h(job.training.stat)} · 15 이상이면 유료 기술의 MP 비용 1 감소${job.training.mentor ? ' · 수련 참고 인물 '+h(job.training.mentor)+(job.training.place ? ' ('+h(job.training.place)+')' : '') : ''}</p>` : ''}
          ${job.training?.specialty ? `<p>${h(job.training.specialty)}</p>` : ''}
          <p>주무기 관찰·해결 기술로 주 단서나 조우를 마치면 경험치 5를 추가로 얻는다. 보조무기는 유료 기술의 MP 비용과 각성기 대기를 1씩 줄인다. 최소 비용은 1 MP다. 호흡 정비는 한 턴에 최대 4 MP를 회복한다.</p>
          <h2>${branch ? '전문 기술과 각성기' : '기본 기술'}</h2><ol class="job-skills">${entries.join('')}</ol>
          ${branch ? '<p class="job-condition">Lv.100 최종 각성에는 100층 귀환자의 인장이 필요하다. Lv.150에는 101층 이상을 탐사하고 익힌 기술 하나를 골라 개척기를 창안한다. Lv.200에 정상 조우를 마치면 그 기술을 전승한다. 두 단계 모두 전문직 무기를 이어 쓴다.</p>' : ''}
        </div>
      </article>
      <nav class="job-siblings dossier-panel" aria-label="${h(job.name)} 전직 갈래">
        <div class="panel-head hatch-strip"><span>Lv.30 전직 갈래</span></div>
        <a class="job-parent" href="${jobLink(job)}"${!branch ? ' aria-current="page"' : ''}>${h(job.name)}</a>
        <ul class="job-paths">${branches}</ul>
      </nav>
    </div>`;
}

export function jobPageHTML(jobs, id, query) {
  if (!id) return indexHTML(jobs, query);
  const record = findJobRecord(jobs, id);
  return record ? detailHTML(record.job, record.branch)
    : '<div class="empty-box"><h2>직업 기록을 찾을 수 없습니다</h2><a class="inline-link" href="#jobs">전체 직업 보기 →</a></div>';
}
