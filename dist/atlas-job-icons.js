// Shared pixel-art weapon/skill icon resolver and auxiliary tactical SVG glyphs
// for NPSC · 탑의 도시록 (#jobs). Mirrors NPSC · 탑 등반 (dist/game/icon-db.js)
// so every weapon and all 134 job skills display the exact same 16x16 pixel art.

import {escapeHTML as h} from './ui/shared.js';

const ROOT = './assets/icon-db';
const itemImg = n => `${ROOT}/items/item${n}.png`;
const farmImg = file => `${ROOT}/farming/${file}`;
const potionImg = n => `${ROOT}/potions/item_${String(n).padStart(2, '0')}.png`;
const skillImg = (sub, file) => `${ROOT}/skills/${sub}/${file}`;

// All 39 canonical job weapons (plus novice 단검 / 곤봉), matching NPSC-Tower-Game/dist/game/icon-db.js.
const EXACT_WEAPON_ICONS = new Map([
  ['단궁', itemImg(102)],
  ['장궁', itemImg(103)],
  ['석궁', itemImg(102)],
  ['중석궁', itemImg(103)],
  ['손쇠뇌', itemImg(102)],
  ['단검', itemImg(2)],
  ['투척 단검', itemImg(15)],
  ['쌍단검', itemImg(7)],
  ['식칼', farmImg('135_Knife.png')],
  ['한손검', itemImg(4)],
  ['대검', itemImg(9)],
  ['레이피어', itemImg(20)],
  ['세이버', itemImg(646)],
  ['장창', itemImg(89)],
  ['창', itemImg(87)],
  ['지팡이', itemImg(427)],
  ['치유 지팡이', itemImg(423)],
  ['마법봉', itemImg(426)],
  ['봉', itemImg(497)],
  ['톤파', itemImg(427)],
  ['철퇴', itemImg(97)],
  ['곤봉', itemImg(94)],
  ['양손망치', itemImg(59)],
  ['전투망치', itemImg(54)],
  ['한손도끼', itemImg(37)],
  ['양손도끼', itemImg(44)],
  ['낫', itemImg(76)],
  ['사슬낫', itemImg(83)],
  ['건틀릿', itemImg(163)],
  ['마력 건틀릿', itemImg(368)],
  ['전투인형', itemImg(512)],
  ['마도서', itemImg(378)],
  ['소환서', itemImg(379)],
  ['마법 카드', itemImg(402)],
  ['수정구', itemImg(420)],
  ['투척 약병', potionImg(29)],
  ['마력 수정', itemImg(295)],
  ['마법 류트', itemImg(406)],
  ['철제 프라이팬', farmImg('130_FryingPan.png')],
]);

const WEAPON_FALLBACK_RULES = [
  [/장궁|중석궁/u, itemImg(103)],
  [/궁|석궁|쇠뇌/u, itemImg(102)],
  [/쌍단검/u, itemImg(7)],
  [/단검|칼/u, itemImg(2)],
  [/대검/u, itemImg(9)],
  [/레이피어/u, itemImg(20)],
  [/세이버/u, itemImg(646)],
  [/검/u, itemImg(4)],
  [/장창|창/u, itemImg(89)],
  [/치유.*지팡이/u, itemImg(423)],
  [/마법봉|완드/u, itemImg(426)],
  [/지팡이|봉|톤파/u, itemImg(427)],
  [/망치/u, itemImg(54)],
  [/철퇴|곤봉/u, itemImg(97)],
  [/도끼/u, itemImg(37)],
  [/낫/u, itemImg(76)],
  [/건틀릿/u, itemImg(163)],
  [/인형/u, itemImg(512)],
  [/소환서/u, itemImg(379)],
  [/도서|책/u, itemImg(378)],
  [/카드/u, itemImg(402)],
  [/수정구/u, itemImg(420)],
  [/수정/u, itemImg(295)],
  [/약병|포션/u, potionImg(29)],
  [/류트|악기/u, itemImg(406)],
  [/프라이팬/u, farmImg('130_FryingPan.png')],
];

// Mirrors SKILL_RULES & SKILL_EFFECT_DEFAULTS in NPSC-Tower-Game/dist/game/icon-db.js.
const SKILL_RULES = [
  [/치유|회복|치료|응급|숨\s*고르|보살피|봉합|손질/u, [skillImg('spells', 'healing_spell.png'), skillImg('buffs', 'regeneration.png')]],
  [/마나|마력\s*보충|호흡\s*정비|영혼|성역|정화/u, [skillImg('spells', 'mana_replenish.png'), skillImg('spells', 'divine_protection_spell.png')]],
  [/화염|불꽃|잿불|발열|화인|연소|불씨|열기/u, [skillImg('spells', 'fire_spell.png'), skillImg('spells', 'fire_spell_2.png'), skillImg('debuffs', 'on_fire_burning.png')]],
  [/서리|얼음|눈\s*녹|빙결|냉기|한기/u, [skillImg('spells', 'ice_spell.png'), skillImg('debuffs', 'frozen.png')]],
  [/번개|낙뢰|전격|천둥|전류|전하/u, [skillImg('spells', 'lightning_spell.png'), skillImg('debuffs', 'paralyzed.png')]],
  [/물결|수류|파도|물방울|비$|바다|정박|돛|순풍/u, [skillImg('spells', 'water_spell.png'), skillImg('buffs', 'swiftness.png')]],
  [/가시|덩굴|숲|뿌리|약초|포자/u, [skillImg('spells', 'thorn_vine_spell.png')]],
  [/독|맹독|부식|암살|급소|단검/u, [skillImg('spells', 'poison_dagger.png'), skillImg('debuffs', 'poisoned.png')]],
  [/소환|인형|사역마|영체|부름/u, [skillImg('spells', 'summoning_spell.png'), skillImg('buffs', 'ghost_form_physical_damage_immunity.png')]],
  [/도약|순간|이동|그림자\s*걸음|은신|안개/u, [skillImg('spells', 'teleportation_spell.png'), skillImg('buffs', 'enemy_spawn_down.png')]],
  [/차단|봉인|무효|역전|흘리|반격|받아넘/u, [skillImg('spells', 'counterspell.png'), skillImg('debuffs', 'silenced.png')]],
  [/섬광|눈부신|빛|백야|신호등|등불|향표|기준향|눈$/u, [skillImg('spells', 'blinding_light_spell.png'), skillImg('buffs', 'glow.png')]],
  [/광란|폭주|결정타|일격|치명|돌파/u, [skillImg('spells', 'frenzy_spell_critical_booster.png'), skillImg('buffs', 'critical_boost.png')]],
  [/방패|방벽|호위|수호|성벽|지키|막아|바람막이|견고/u, [skillImg('spells', 'fortify_spell.png'), skillImg('buffs', 'defense_boost.png'), skillImg('buffs', 'knockback_resistance.png')]],
  [/사슬|속박|묶|올가미|덫|고정|추격로를\s*좁/u, [skillImg('debuffs', 'slowed.png'), skillImg('debuffs', 'paralyzed.png')]],
  [/출혈|베기|절단|상처/u, [skillImg('debuffs', 'bleeding.png')]],
  [/실명|연막|시야\s*차단|가림/u, [skillImg('debuffs', 'blinded.png')]],
  [/혼란|교란|가짜\s*표식|거꾸로|미혹/u, [skillImg('debuffs', 'confused.png')]],
  [/기절|충격|강타|철퇴|울림|진동/u, [skillImg('debuffs', 'stunned.png'), skillImg('buffs', 'knockback_boost.png')]],
  [/무장\s*해제|약화|저주|균열|틈$/u, [skillImg('debuffs', 'defense_down.png'), skillImg('debuffs', 'disarmed.png'), skillImg('debuffs', 'cursed_disarmed_silenced.png')]],
  [/수면|재우|잠잠|고요/u, [skillImg('debuffs', 'sleeping.png')]],
  [/깃발|군기|깃대|답기|도전장|행렬|지휘|교대/u, [skillImg('buffs', 'attack_boost.png'), skillImg('buffs', 'exp_boost.png'), skillImg('buffs', 'lucky_boost.png')]],
  [/바람|속도|질주|발걸음|박자|연속|신속/u, [skillImg('buffs', 'swiftness.png'), skillImg('buffs', 'attack_speed_boost.png')]],
  [/증폭|각성|원소|공명|룬/u, [skillImg('buffs', 'magic_amplification.png'), skillImg('buffs', 'element_boost.png')]],
  [/저항|면역|극복|견딤/u, [skillImg('buffs', 'negative_status_resistance.png')]],
];

const SKILL_EFFECT_DEFAULTS = {
  insight: [skillImg('buffs', 'glow.png'), skillImg('buffs', 'lucky_boost.png'), skillImg('spells', 'blinding_light_spell.png')],
  focus: [skillImg('buffs', 'critical_boost.png'), skillImg('buffs', 'attack_boost.png'), skillImg('spells', 'frenzy_spell_critical_booster.png')],
  guard: [skillImg('spells', 'fortify_spell.png'), skillImg('buffs', 'defense_boost.png'), skillImg('spells', 'divine_protection_spell.png')],
  rally: [skillImg('buffs', 'exp_boost.png'), skillImg('spells', 'mana_replenish.png'), skillImg('buffs', 'swiftness.png')],
  recover: [skillImg('spells', 'healing_spell.png'), skillImg('buffs', 'regeneration.png')],
};

function stableHash(text) {
  let hash = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickFrom(pool, seed) {
  if (!Array.isArray(pool) || !pool.length) return '';
  if (pool.length === 1) return pool[0];
  return pool[stableHash(seed) % pool.length];
}

export function resolveJobWeaponIcon(weaponName) {
  const name = String(weaponName || '').trim();
  if (!name) return itemImg(4);
  if (EXACT_WEAPON_ICONS.has(name)) return EXACT_WEAPON_ICONS.get(name);
  for (const [pattern, path] of WEAPON_FALLBACK_RULES) {
    if (pattern.test(name)) return path;
  }
  return itemImg(4);
}

export function resolveJobSkillIcon(skill = {}) {
  const name = String(skill?.name || '').trim();
  const text = String(skill?.text || '').trim();
  const effect = String(skill?.effect || '').trim();
  const seed = name || skill?.id || effect;
  for (const [pattern, pool] of SKILL_RULES) {
    if (name && pattern.test(name)) return pickFrom(pool, seed);
  }
  for (const [pattern, pool] of SKILL_RULES) {
    if (text && pattern.test(text)) return pickFrom(pool, seed);
  }
  return pickFrom(SKILL_EFFECT_DEFAULTS[effect] || SKILL_EFFECT_DEFAULTS.focus, seed);
}

export function pixelIconHTML(src, size = 16, className = '') {
  if (!src) return '';
  const px = size >= 32 ? 32 : 16;
  const cls = className ? `job-px ${className}` : 'job-px';
  return `<img class="${cls}" src="${h(src)}" width="${px}" height="${px}" alt="" loading="lazy" decoding="async">`;
}

// Auxiliary 24x24 geometric SVG glyphs matching the 2-color Tactical Dossier design.
const GLYPHS = {
  'ef-insight': '<path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/>',
  'ef-guard': '<path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6L12 3z"/><path d="M12 7v10" opacity=".6"/>',
  'ef-recover': '<path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6L12 3z"/><path d="M12 8.5v7M8.5 12h7"/>',
  'ef-focus': '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
  'ef-rally': '<path d="M6 21V4m0 1h12l-3 4.5 3 4.5H6"/>',
  'stat': '<path d="M4 19h16M7 15v-4M12 15V7M17 15v-6"/>',
  'trait': '<path d="M7 4c0 4 10 4 10 8s-10 4-10 8M17 4c0 4-10 4-10 8s10 4 10 8M8.5 8h7M8.5 16h7"/>',
  'ability': '<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3z"/>',
  'mp': '<polygon points="12,3 19,12 12,21 5,12"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
  'power': '<path d="M13 3L5 14h6l-1 7 9-11h-6V3z"/>',
  'crown': '<path d="M4 18h16l1-10-5 4-4-6-4 6-5-4 1 10z"/>',
  'branch': '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M18 8.5c0 4-3 5.5-12 5.5"/>',
  'pin': '<path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="11" r="2"/>',
};

export function jobGlyph(name, size = 13) {
  const body = Object.hasOwn(GLYPHS, name) ? GLYPHS[name] : '';
  if (!body) return '';
  return `<span class="job-glyph" style="width:${size}px;height:${size}px" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="square" stroke-linejoin="miter" focusable="false">${body}</svg></span>`;
}
