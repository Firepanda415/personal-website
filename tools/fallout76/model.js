globalThis.Planner = (() => {
  'use strict';
  const data = globalThis.deckData;
  const index = (list) => new Map(list.map((x) => [x.id, x]));
  const cards = index(data.cards),
    mods = index(data.mods),
    foods = index(data.food),
    mutations = index(data.mutations);
  const attrs = 'SPECIAL'.split('');
  const cardId = (name) => data.cards.find((x) => x.n[0] === name).id;
  const savvy = cardId('Critical Savvy'),
    freak = cardId('Class Freak'),
    strange = cardId('Strange In Numbers');
  const gates = [50, 75, 100, 150, 200, 300];
  // Minimum total Luck for a critical every other hit. Rows are Critical Savvy ranks, columns are Limit-Breaking counts.
  // https://www.reddit.com/r/fo76/comments/1x3syln/crit_every_other_shot/
  const matrix = [
    [
      [null, null, null, null, null, 90],
      [null, null, null, null, 96, 49],
      [null, null, null, 80, 48, 29],
      [null, 83, 55, 37, 25, 16],
    ],
    [
      [null, null, null, null, 58, 29],
      [null, null, null, 57, 30, 16],
      [null, 70, 45, 27, 15, 7],
      [40, 28, 18, 11, 5, 3],
    ],
  ];
  const seven = (n) => attrs.map(() => n);
  // Ranges describe controls in saved builds. An omitted field uses the first or the specified default value.
  const ranges = {
    fedOn: [0, 1, 1],
    hydratedOn: [0, 1, 1],
    fed: [0, 100, 100],
    hydrated: [0, 100, 100],
    unarmored: [0, 1],
    matched: [0, 1],
    diseased: [0, 1],
    encumbered: [0, 1],
    cloaked: [0, 1],
    night: [0, 1],
    alcohol: [0, 1],
    ghoul: [0, 1],
    highGlow: [0, 1],
    feral: [0, 1],
    teammates: [0, 3, 1],
    junk: [0, 100],
    dr: [0, 10000],
    apCost: [0, 999],
    kills: [0, 10],
    stacks: [0, 30],
    storm: [0, 25],
    projectiles: [0, 30],
    hits: [0, 1000],
    limbs: [0, 20],
    bleed: [0, 1],
    fire: [0, 1],
    poison: [0, 1],
    frost: [0, 1],
    close: [0, 1],
    gun: [0, 3],
  };
  const conditions = () => Object.fromEntries(Object.entries(ranges).map(([k, [min, , v = min]]) => [k, v]));
  const items = index(data.items);
  const attachments = data.attachments;
  const blankPiece = () => ({ name: '', stars: ['', '', '', ''], item: '', level: 0, attachments: {} });
  const outfit = () => Array.from({ length: 6 }, blankPiece);
  const packChoices = ['', 'grocer', 'chemist', 'capacity'];
  const slotKeys = ['W0', 'W1', 'A1', 'A2', 'A3', 'A4', 'A5', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
  // gear[0] and gear[1..5] are the active pieces consumed by the existing perk and comparison views.
  function slotFor(p, key) {
    const weapon = key[0] === 'W';
    const part = weapon ? 0 : Number(key[1]);
    const active = weapon ? p.primary === Number(key[1]) : p.armor === key[0];
    const kind = weapon ? (active ? p.weapon : p.secondary) : key[0];
    const piece = part === 6 ? p.helmet : (active ? p.gear : p.reserve)[part];
    return { active, part, kind, piece };
  }
  function equip(p, field, value) {
    if (p[field] === value) return;
    const swap = (j) => ([p.gear[j], p.reserve[j]] = [p.reserve[j], p.gear[j]]);
    if (field === 'primary') {
      swap(0);
      [p.weapon, p.secondary] = [p.secondary, p.weapon];
    } else {
      for (let j = 1; j <= 5; j++) swap(j);
    }
    p[field] = value;
  }
  function setItem(piece, id) {
    if (piece.item === id) return;
    piece.item = id;
    piece.level = items.get(id)?.levels.at(-1) ?? 0;
    piece.attachments = {};
  }
  // The Fixer and Circuit Breaker have their own WEAP levels, stats and workbench mods.
  const variants = { df42e: '46d2a1', '4822': '6d3c69' };
  const bases = Object.fromEntries(Object.entries(variants).map(([base, id]) => [id, base]));
  const baseType = (id) => bases[id] || id;
  function withUnique(piece, id) {
    const base = baseType(piece.item);
    const item = items.get(id && variants[base] || base);
    if (id && !item.slots.unique?.includes(id)) throw new Error('Incompatible unique effect');
    const kept = Object.entries(piece.attachments).filter(([slot, mod]) =>
      slot !== 'unique' && item.slots[slot]?.includes(mod));
    if (id) kept.push(['unique', id]);
    return { ...piece, item: item.id, attachments: Object.fromEntries(kept),
      level: item.levels.includes(piece.level) ? piece.level : item.levels.at(-1) };
  }
  function clearEffects(piece) {
    piece.stars.fill('');
    if (piece.attachments.unique) Object.assign(piece, withUnique(piece, ''));
  }
  function interpolate(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [b, y] = pts[i], [a, v] = pts[i - 1];
      if (x <= b) return v + ((y - v) * (x - a)) / (b - a);
    }
    return pts.at(-1)[1];
  }
  const atLevel = (v, level) =>
    typeof v === 'string' ? interpolate(data.itemCurves[v], level) : v;
  // See README, Equipment estimates. OMOD percentages use the same unmodified base.
  function itemStats(piece, extraDamage = 0) {
    const item = items.get(piece.item);
    if (!item) return {};
    const base = {}, scale = {}, add = {};
    for (const [k, v] of Object.entries(item.base)) base[k] = atLevel(v, piece.level);
    const installed = Object.keys(item.slots).map((slot) => attachments[piece.attachments[slot]]);
    for (const mod of [...installed, ...piece.stars.map((id) => mods.get(id))]) {
      for (const [k, op, raw] of mod?.fx || []) {
        const v = atLevel(raw, piece.level);
        if (op === 0) base[k] = v;
        else if (op === 1 && !item.part && /^r[1-5]$/.test(k) && !base[k] && mod === attachments[piece.attachments.unique]) {
          // A named weapon can split its physical base into a new damage type.
          add[k] = (add[k] || 0) + base.r0 * v;
        } else {
          const target = op === 1 ? scale : add;
          target[k] = (target[k] || 0) + v;
        }
      }
    }
    const result = {};
    for (const k of new Set([...Object.keys(base), ...Object.keys(add)])) {
      result[k] = (base[k] || 0) * (1 + (scale[k] || 0)) + (add[k] || 0);
    }
    for (const key of ['weight', 'apCost', 'mag', 'consumption', 'shots', 'range', 'maxRange']) {
      if (key in result) result[key] = Math.max(0, result[key]);
    }
    if (!item.part) {
      if (extraDamage) result.damageBonus = (result.damageBonus || 0) + extraDamage / 100;
      result.weight *= 1 + (result.weightMult || 0);
      for (let j = 0; j < 6; j++) {
        const k = 'r' + j;
        if (k in result) result[k] *= 1 + (result.damageBonus || 0);
      }
    }
    return result;
  }
  function gearStats(p, names, ranks, lining, meals) {
    const armor = p.gear.slice(1);
    if (p.armor === 'P') armor.push(p.helmet);
    const gourmand = names[0][0] === "Gourmand's" ? meals.damage : 0;
    const weapon = itemStats(p.gear[0], gourmand);
    const unique = p.gear[0].attachments.unique;
    const sum = {};
    for (const piece of armor) {
      for (const [k, v] of Object.entries(itemStats(piece))) sum[k] = (sum[k] || 0) + v;
    }
    const count = (name) => names.slice(1).filter((row) => row.includes(name)).length;
    const overeaters = count("Overeater's");
    const overeaterHP = overeaters * meals.hpPerPiece;
    const rejuvenators = p.armor === 'P' ? count("Rejuvenator's") : 0;
    const restore = (tier) => tier ? curve('armor_rejuvenatorregent' + tier, rejuvenators) : 0;
    const pack = p.armor === 'A' ? p.backpack : '';
    const armorRes = lining.map((_, i) => sum['r' + i] || 0);
    const res = lining.map((x, i) => x + armorRes[i]);
    for (let i = 0; i < 6; i++) {
      if (i > 0) res[i] += count('Elementalist') * 25;
      if (i < 5) res[i] += count('Aegis') * (i < 2 ? 50 : 20);
    }
    for (const [i, key] of ["Pyro-Technician's", "Cryologist's", "Poisoner's", 'HazMat'].entries())
      res[i + 2] += count(key) * 50;
    for (const i of [0, 1]) res[i] += count('Adrenal') * p.conditions.kills * 10;
    const stats = attrs.map((a) => (sum[a] || 0) + (weapon[a] || 0));
    if (unique === '5ec269') stats[4] += p.conditions.kills;
    const fdc = 20 * count("Thru-hiker's"), ammo = 20 * count('Belted');
    const reduction = (base, name) => Math.min(90, base + 45 * (ranks[name] || 0));
    const weights = [
      pack === 'grocer' ? 90 : reduction(fdc, 'Thru-hiker'),
      pack === 'chemist' ? 90 : reduction(fdc, 'Traveling Pharmacy'),
      Math.min(90, 20 * count("Arms Keeper's") + [0, 50, 75][ranks['Arms Keeper'] || 0]),
      reduction(ammo, 'Bandolier'),
      reduction(ammo, 'Batteries Included'),
    ];
    return {
      weapon, unique, stats, armorRes, res, weights, gourmand, overeaters, overeaterHP, rejuvenators,
      anyTime: unique === '8f0dd3',
      hpPerSecond: restore(meals.fed.regenTier),
      apPerSecond: restore(meals.hydrated.regenTier),
      drainReduction: p.form === 1 ? count('Glutton') * 10 : 0,
      environmentalDisease: p.form === 1 ? count('Antiseptic') * 25 : 0,
      ap: (sum.ap || 0) + (weapon.ap || 0) + count('Active') * 20,
      hp: (sum.hp || 0) + (weapon.hp || 0) + count('Healthy') * 20 + overeaterHP,
      regen: (sum.regen || 0) + count('Powered') * 5,
      carry: (sum.carry || 0) + count("Hauler's") * 30 + (pack === 'capacity' ? 60 : 0),
      emergency: sum.emergency && p.hp <= 20 ? sum.emergency : 0,
    };
  }
  const empty = () => ({
    conditions: conditions(),
    name: '',
    level: 50,
    form: 1,
    slots: 0,
    base: seven(1),
    auto: true,
    perks: {},
    armor: 'A',
    style: '',
    lining: 'Standard',
    weapon: 'R',
    primary: 0,
    secondary: 'R',
    gear: outfit(),
    reserve: outfit(),
    helmet: blankPiece(),
    backpack: '',
    hp: 100,
    team: 0,
    extra: seven(0),
    mutations: [],
    food: [],
    notes: '',
  });
  function available(p, c) {
    return !c.f || c.f === p.form;
  }
  function check(ok) {
    if (!ok) throw new Error('Invalid plan');
  }
  const int = (n, min, max) => Number.isInteger(n) && min <= n && n <= max;
  const string = (s, max) => typeof s === 'string' && s.length <= max;
  const vector = (v, n, fn) => Array.isArray(v) && v.length === n && v.every(fn);
  const unique = (list, db) =>
    Array.isArray(list) &&
    list.length <= db.size &&
    new Set(list).size === list.length &&
    list.every((k) => db.has(k));
  function validPlan(p) {
    check(
      p &&
        string(p.name, 72) &&
        string(p.notes, 3000) &&
        int(p.level, 1, 32767) &&
        int(p.form, 1, 2) &&
        int(p.slots, 0, 6) &&
        typeof p.auto === 'boolean' &&
        int(p.team, 0, 2) &&
        int(p.hp, 1, 100) &&
        vector(p.base, 7, (x) => int(x, 1, 15)) &&
        vector(p.extra, 7, (x) => int(x, -99, 199)) &&
        ['A', 'P'].includes(p.armor) &&
        ['R', 'M'].includes(p.weapon),
    );
    check(p.perks && typeof p.perks === 'object' && !Array.isArray(p.perks));
    const q = empty();
    for (const k of Object.keys(q))
      if (!['perks', 'gear', 'reserve', 'helmet', 'conditions'].includes(k) && Object.hasOwn(p, k)) q[k] = p[k];
    check(q.style === '' || data.styles.some((x) => x.id === q.style));
    check(data.linings.some((x) => x.id === q.lining));
    if (p.conditions !== undefined) {
      check(p.conditions && typeof p.conditions === 'object' && !Array.isArray(p.conditions));
      for (const [key, value] of Object.entries(p.conditions)) {
        if (key === 'rads') continue;
        check(Object.hasOwn(ranges, key) && int(value, ...ranges[key]));
        q.conditions[key] = value;
      }
    }
    for (const [id, rank] of Object.entries(p.perks)) {
      const c = cards.get(id);
      check(c && int(rank, 1, c.c.length));
      q.perks[id] = rank;
    }
    check(Object.keys(q.perks).filter((id) => cards.get(id).g).length <= 6);
    check(unique(p.food, foods) && unique(p.mutations, mutations));
    check(int(q.primary, 0, 1) && ['R', 'M'].includes(q.secondary) && packChoices.includes(q.backpack));
    function readPiece(piece, kind, part) {
      check(piece && string(piece.name, 80) && vector(piece.stars, 4, (id, t) => {
        const mod = mods.get(id);
        return id === '' || (part !== 6 && mod && mod.t === t + 1 && mod.k.includes(kind));
      }));
      const { item = '', level = 0, attachments = {} } = piece;
      const base = items.get(item);
      check(item === '' ? level === 0 : base && base.k === kind && base.part === part && base.levels.includes(level));
      check(attachments && typeof attachments === 'object' && !Array.isArray(attachments));
      for (const [slot, id] of Object.entries(attachments))
        check(base && Object.hasOwn(base.slots, slot) && base.slots[slot].includes(id));
      return { name: piece.name, stars: piece.stars, item, level, attachments };
    }
    function readSet(list, weapon, armor) {
      check(Array.isArray(list) && list.length === 6);
      return list.map((piece, i) => readPiece(piece, i === 0 ? weapon : armor, i));
    }
    q.gear = readSet(p.gear, q.weapon, q.armor);
    q.reserve = readSet(p.reserve === undefined ? q.reserve : p.reserve, q.secondary, q.armor === 'A' ? 'P' : 'A');
    q.helmet = readPiece(p.helmet === undefined ? q.helmet : p.helmet, 'P', 6);
    check(!conflicts(q));
    return q;
  }
  function conflicts(p) {
    const a = p.mutations.map((id) => mutations.get(id).n[0]);
    return a.includes('Carnivore') && a.includes('Herbivore');
  }
  function encode(plans, active) {
    return JSON.stringify(
      { format: 'fallout76-planner', schema: 2, game: data.version, active, plans },
      null,
      2,
    );
  }
  function decode(json) {
    const file = JSON.parse(json);
    check(
      file?.format === 'fallout76-planner' &&
        [1, 2].includes(file.schema) &&
        Array.isArray(file.plans) &&
        file.plans.length <= 50 &&
        int(file.active, 0, file.plans.length - 1) &&
        string(file.game, 40),
    );
    return { plans: file.plans.map(validPlan), active: file.active, game: file.game };
  }
  const mutStats = {
    'Egg Head': { I: 6, S: -3, E: -3 },
    'Bird Bones': { A: 4, S: -4 },
    'Eagle Eyes': { P: 4, S: -4 },
    Marsupial: { I: -4 },
    Talons: { A: -4 },
  };
  function diet(p) {
    const active = p.mutations.map((id) => mutations.get(id).n[0]);
    const boost = p.team === 2 && p.perks[strange] ? 1.25 : 1;
    const type = active.includes('Herbivore') ? 'plant' : active.includes('Carnivore') ? 'meat' : '';
    return { active, boost, scale: (k) => (!type || k === 'other' ? 1 : type === k ? 2 * boost : 0) };
  }
  // Magnitudes in AbPerk* spells use the specified SPECIAL actor value. Some curves store fractions.
  const scaled = {
    Barbarian: [0, 'barbarianbonus', '伤害抗性', 'DR'],
    'Strong Back': [0, 'strongbackbonus', '负重上限', 'Carry weight'],
    Awareness: [1, 'awarenessbonus', 'V.A.T.S. 命中', 'V.A.T.S. accuracy', '%'],
    Refractor: [1, 'refractorbonus', '能量抗性', 'ER'],
    'Adamantium Skeleton': [2, 'adamantiumskeletonbonus', '肢体减伤', 'Limb damage reduction', '%'],
    'Iron Stomach': [2, 'ironstomachbonus', '伤害和能量抗性各', 'DR & ER'],
    'Lead Belly': [2, 'leadbellybonus', '饮食辐射减免', 'Ingested radiation reduction', '%'],
    LifeGiver: [2, 'lifegiverbonus', '生命上限', 'Max HP'],
    'Natural Resistance': [
      2,
      'naturalresistancebonus',
      '火焰、冰冻、毒素抗性各',
      'Fire, cryo & poison resist',
    ],
    'Rad Resistant': [2, 'radresistantbonus', '辐射抗性', 'Rad resist'],
    'Thirst Quencher': [2, 'thirstquencherbonus', '行动点数上限', 'Max AP'],
    Vaccinated: [2, 'vaccinatedbonus', '疾病抗性', 'Disease resist', '%'],
    Bodyguards: [3, 'bodyguardsbonus', '伤害和能量抗性各', 'DR & ER'],
    Inspirational: [3, 'inspirationalselfbonus', '经验值', 'XP', '%'],
    'Spiritual Healer': [3, 'spiritualhealerselfbonus', '每秒恢复', 'Health regen', ' HP/s'],
    'First Aid': [4, 'firstaidbonus', '治疗针恢复量', 'Stimpak healing', '%'],
    Pharmacist: [4, 'pharmacistbonus', '消辐宁消辐量', 'RadAway removal', '%'],
    'Science!': [4, 'sciencebonus', '能量伤害', 'Energy damage', '%', 100],
    Cryologist: [4, 'scienceexpertbonus', '冰冻伤害', 'Cryo damage', '%', 100],
    'Pyro-Technician': [4, 'sciencemasterbonus', '火焰伤害', 'Fire damage', '%', 100],
    Evasive: [5, 'evasivebonus', '闪避几率', 'Evade chance', '%'],
    Serendipity: [6, 'serendipitybonus', '闪避几率', 'Evade chance', '%'],
    Ricochet: [6, 'ricochetbonus', '远程偏转几率', 'Ranged deflect chance', '%'],
    'Four Leaf Clover': [
      6,
      'fourleafcloverbonus',
      '未命中时获得正常暴击充能的',
      'Miss charge as share of hit',
      '%',
      100,
    ],
    "Grim Reaper's Sprint": [
      6,
      'grimreaperssprintbonus',
      'V.A.T.S. 击杀恢复 AP',
      'AP back per V.A.T.S. kill',
      '%',
      100,
    ],
    'Bloody Mess': [6, 'bloodymesschance', '击杀流血目标时爆炸几率', 'Explosion on bleeding kill', '%', 100],
    'Cap Collector': [6, 'capcollectorbonus', '瓶盖系数', 'Caps factor', '×'],
    Scrounger: [6, 'scroungerbonus', '弹药系数', 'Ammo factor', '×'],
    'Can Do!': [6, 'candobonus', '罐头系数', 'Canned food factor', '×'],
    'Pharma Farma': [6, 'pharmafarmabonus', '药物系数', 'Chem factor', '×'],
  };
  const curve = (key, value) => interpolate(data.curves[key], value);
  const specialScales = {
    ...scaled,
    'Lone Wanderer': [3, 'lonewandererdrbonus', '独行减伤', 'Solo damage reduction', '%'],
    'Lone Wanderer AP': [3, 'lonewandererapregenbonus', '独行 AP 恢复', 'Solo AP regen', '%'],
    'Junk Shield': [6, 'junkshieldscalebonus', '垃圾抗性倍率', 'Junk resistance multiplier', '×'],
    disease: [2, 'surv_scalediseasechance_endurance', '基础患病几率倍率', 'Base disease chance multiplier', '×'],
  };
  const hpPerEnd = 5, apPerAgi = 10, carryPerStr = 5;
  function scaleValue(key, x) {
    const [, source, , , , mult = 1] = specialScales[key];
    const value = curve(source, x) * mult;
    if (key === 'Lone Wanderer') return (1 - value) * 100;
    return key === 'Lead Belly' ? Math.min(100, value) : value;
  }
  // See README, SPECIAL breakpoints. Take endpoint differences before rounding, including across tiers.
  function scalePreview(key, total) {
    const [i, source] = specialScales[key];
    const x = total[i], value = (n) => scaleValue(key, n);
    let points = data.curves[source].map(([n]) => n);
    if (key === 'disease') points = [1, 10, 15];
    if (key === 'Lead Belly') {
      const raw = data.curves[source];
      const j = raw.findIndex(([, y]) => y >= 100);
      if (j > 0) {
        const [a, lo] = raw[j - 1], [b, hi] = raw[j];
        points = [...points.slice(0, j), a + (100 - lo) * (b - a) / (hi - lo)];
      }
    }
    const base = key === 'LifeGiver' ? hpPerEnd : key === 'Strong Back' ? carryPerStr : 0;
    const gain = (step) => value(x + step) - value(x) + base * (Math.max(1, x + step) - Math.max(1, x));
    const bands = points.map((lo, j) => {
      const hi = points[j + 1];
      const from = value(lo), to = hi == null ? from : value(hi);
      const rate = hi == null ? 0 : (to - from) / (hi - lo);
      return { lo, hi, from, to, rate, active: x >= lo && (hi == null || x < hi) };
    });
    return { x, current: value(x), one: gain(1), five: gain(5), bands, base };
  }
  // SURV_Hunger_Ability and SURV_Thirst_Ability use strict thresholds.
  // AbHungerThirstTier includes the boundary itself. See README, Hunger and thirst.
  function nutrition(p, rank, rads) {
    const c = p.conditions;
    const effective = rank === 2 && rads > 100 ? 1 : rank;
    function meter(key) {
      const value = p.form === 1 && c[key + 'On'] ? c[key] : 0;
      const stage = [20, 40, 60, 80].filter((n) => value > n).length;
      const full = stage === 4;
      return {
        value, stage,
        special: full ? [1, 2, 4][effective] : 0,
        bonus: full ? [35, 45, 60][effective] : [0, 15, 15, 25][stage],
        disease: full ? [35, 40, 45][effective] : [0, 0, 15, 25][stage],
        regenTier: full ? 3 + effective : [0, 1, 1, 2][stage],
      };
    }
    const fed = meter('fed'), hydrated = meter('hydrated');
    const tier = [fed, hydrated].reduce((sum, bar) => sum + Math.min(4, Math.floor(bar.value / 20)), 0);
    return {
      fed, hydrated, tier, rank, effective,
      special: [fed.special, 0, hydrated.special, 0, 0, 0, 0],
      hpPerPiece: curve('armor_overeater', tier),
      damage: curve('weapon_gourmand', tier),
    };
  }
  const diseaseSensitive = ['Thirst Quencher', 'Iron Stomach', 'Natural Resistance'];
  function perkValue(p, m, key, rank) {
    const c = p.conditions;
    if (c.diseased && diseaseSensitive.includes(key)) return 0;
    if (scaled[key]) {
      const value = scaleValue(key, m.total[scaled[key][0]]);
      if (key === 'Barbarian' && m.bare) return value * 2;
      if (key === 'Bodyguards') return value * m.teammates;
      return value;
    }
    switch (key) {
      case 'Ironclad': return m.bare || !rank ? 0 : (10 + 5 * rank) * (c.matched ? 2 : 1);
      case 'Junk Shield': return c.junk ? curve('junkshielddrbonus', c.junk) * scaleValue(key, m.total[6]) : 0;
      case 'Nocturnal Fortitude': return c.night || m.equipment.anyTime ? 50 * rank : 0;
      case 'What Rads?': return [0, 50, 75, 100, 300][rank];
      case 'Breathe It In': return -50 * rank;
      case 'Sizzling Style':
      case 'Funky Duds': return c.matched && !m.bare ? 50 * rank : 0;
    }
  }
  // In SeventySix.esm, Player PRPS gives 205 HP and both playable races add 40.
  // fAVDHealthStartEndMult is 5. fAVDActionPointsBase/Mult are 60 and 10.
  // Apply the selected HP fraction once to the resulting maximum, before display rounding.
  function vitals(p, m, mutations, boost, penalty) {
    const rows = [];
    const res = Array(6).fill(0);
    let hp = 0, ap = 0, carry = 0, rawDisease = 0;
    const add = (key, { hp: h = 0, ap: a = 0, carry: w = 0, res: r = [], disease = 0 }) => {
      const values = res.map((_, i) => r[i] ?? 0);
      rows.push({ key, hp: h, ap: a, carry: w, res: values, disease });
      rawDisease += disease;
      hp += h;
      ap += a;
      carry += w;
      values.forEach((v, i) => (res[i] += v));
    };
    const g = m.equipment;
    add('base', { hp: 245 + hpPerEnd * Math.max(1, m.total[2]), ap: 60 + apPerAgi * Math.max(1, m.total[5]) });
    add('equipment', g);
    add('fed', { hp: m.meals.fed.bonus, disease: m.meals.fed.disease });
    add('hydrated', { disease: m.meals.hydrated.disease });
    if (p.form === 2) add('ghoul', { disease: 100 });
    const perk = (key, apply) => {
      const rank = m.ranks[key];
      if (rank) add(key, apply(perkValue(p, m, key, rank)));
    };
    const dr = (v) => ({ res: [v, v] });
    const rr = (v) => ({ res: [0, 0, 0, 0, 0, v] });
    perk('LifeGiver', (v) => ({ hp: v }));
    perk('Nocturnal Fortitude', (v) => ({ hp: v }));
    perk('Thirst Quencher', (v) => ({ ap: v }));
    perk('Vaccinated', (v) => ({ disease: v }));
    perk('Strong Back', (v) => ({ carry: v }));
    // Ironclad modifies the worn armor pieces, before lining, legendary effects and other buffs.
    perk('Ironclad', (v) => ({ res: g.armorRes.map((x) => x * v / 100) }));
    perk('Barbarian', (v) => ({ res: [v] }));
    perk('Refractor', (v) => ({ res: [0, v] }));
    perk('Iron Stomach', dr);
    perk('Bodyguards', dr);
    perk('Junk Shield', dr);
    perk('Natural Resistance', (v) => ({ res: [0, 0, v, v, v] }));
    perk('Sizzling Style', (v) => ({ res: [0, 0, v] }));
    perk('Funky Duds', (v) => ({ res: [0, 0, 0, 0, v] }));
    perk('Rad Resistant', rr);
    perk('What Rads?', rr);
    if (mutations.includes('Adrenal Reaction')) add('Adrenal Reaction', { hp: -50 * penalty });
    if (mutations.includes('Scaly Skin'))
      add('Scaly Skin', { ap: -50 * penalty, ...dr(boost > 1 ? 62 : 50) });
    if (mutations.includes('Grounded')) add('Grounded', { res: [0, 100 * boost] });
    if (mutations.includes('Marsupial')) add('Marsupial', { carry: 20 * boost });
    const food = (key) => m.benefits[key]?.amount || 0;
    add('food', {
      hp: food('hp'), ap: food('ap'), carry: food('carry'), disease: food('disease'),
      res: [food('dr'), food('energy'), 0, 0, food('poison'), food('rad')],
    });
    perk('Breathe It In', (v) => rr(Math.max(v, -res[5])));
    // SURV_DiseaseResistance caps at 100. END separately scales the underlying exposure.
    const disease = Math.min(100, rawDisease);
    const diseaseScale = scaleValue('disease', m.total[2]);
    return { hp, current: hp * p.hp / 100, ap, carry, res, rows, disease, rawDisease, diseaseScale };
  }
  // README, Ironclad comparison. Each column changes only the rank, including for builds at the END limit.
  function ironcladPreview(p, m) {
    const ranks = [0, 1, 2, 3].map((r) => perkValue(p, m, 'Ironclad', r));
    const active = m.ranks.Ironclad || 0;
    const hit = (res) => res > 0 ? 100 * Math.min(0.99, (100 * 0.15 / res) ** 0.365) : 100;
    const rows = m.equipment.armorRes.map((armor, i) => {
      let current = m.vitals.res[i];
      if (i === 5 && m.ranks['Breathe It In']) {
        // Reapply the uncapped penalty before flooring each hypothetical radiation resistance.
        current -= m.vitals.rows.find((r) => r.key === 'Breathe It In').res[i];
        current += perkValue(p, m, 'Breathe It In', m.ranks['Breathe It In']);
      }
      const res = ranks.map((pct) => Math.max(0, current + armor * (pct - ranks[active]) / 100));
      const damage = i === 5 ? null : res.map(hit);
      const saved = damage && 100 * (1 - damage[3] / damage[1]);
      return { res, damage, saved };
    });
    return { ranks, active, rows };
  }
  const ammo = index(data.ammo);
  // README, Ammo conversion. Keep tenths until the final division so an exact batch stays whole.
  function ammoPlan({ source, target, amount, smith, duper, factory, whole, weights = {} }) {
    const to = ammo.get(target);
    const smithPct = [100, 140, 180][smith];
    const factoryPct = [100, 150, 175, 200, 250][factory];
    if (!to || (source !== 'auto' && !ammo.has(source)) || source === target ||
        !Number.isInteger(amount) || amount < 1 || amount > 1000000 ||
        !smithPct || !factoryPct || !Number.isInteger(duper) || duper < 0 || duper > 3) return null;

    function craft(item, count) {
      const regular = Math.floor(item.base * smithPct * factoryPct / 10000);
      const tenths = regular * 10 + item.base * duper;
      const average = count * 10 / tenths;
      const batches = whole ? Math.ceil(average) : average;
      const materials = {};
      let unitCost = 0;
      for (const [key, units] of Object.entries(item.materials)) {
        materials[key] = units * batches;
        unitCost += units * (weights[key] ?? 1);
      }
      return { item, count, yield: tenths / 10, batches, materials, cost: unitCost * batches };
    }

    const buyLots = Math.ceil(amount / to.lot);
    const spent = buyLots * to.buy;
    const direct = craft(to, amount);
    let trade;
    for (const item of source === 'auto' ? data.ammo : [ammo.get(source)]) {
      if (item === to) continue;
      const sellLots = Math.ceil(spent / item.sell);
      const plan = craft(item, sellLots * item.lot);
      if (!trade || plan.cost < trade.cost || (plan.cost === trade.cost && plan.batches < trade.batches))
        trade = { ...plan, earned: sellLots * item.sell };
    }
    return { direct, trade, spent, bought: buyLots * to.lot };
  }
  function critical(lucky, rank, pieces, luck) {
    const need = matrix[Number(lucky)][rank][pieces];
    return { need, short: need == null ? null : Math.max(0, need - luck) };
  }
  function compute(p) {
    const spent = seven(0),
      legendary = seven(0),
      gear = seven(0),
      mutation = seven(0),
      food = seven(0);
    const wrong = [],
      locked = [];
    let slots = 0,
      coins = 0;
    for (const [id, r] of Object.entries(p.perks)) {
      const c = cards.get(id);
      if (!available(p, c)) wrong.push(id);
      if (c.g) {
        slots++;
        coins += [0, 0, 50, 150, 300][r];
        if (c.s) legendary[c.a] = [0, 1, 2, 3, 5][r];
      } else {
        spent[c.a] += c.c[r - 1];
        if (c.l > p.level) locked.push(id);
      }
    }
    const base = p.base.map((n, i) => (p.auto ? Math.max(n, Math.min(15, spent[i] - legendary[i])) : n));
    const capacity = base.map((n, i) => Math.min(15, n + legendary[i]));
    const over = spent.map((n, i) => n > capacity[i]);
    const budget = 7 + Math.min(p.level - 1, 49),
      left = budget - base.reduce((a, b) => a + b, 0);
    const allowed = Math.max(p.slots, gates.filter((l) => l <= p.level).length);
    const names = p.gear.map((x) => x.stars.map((k) => mods.get(k)?.n[0]));
    const count = (i, n) => names.slice(1).filter((row) => row[i] === n).length;
    const lb = count(3, 'Limit-Breaking'),
      lucky = names[0][2] === 'Lucky Hit';
    const uny = count(0, 'Unyielding');
    const step = p.hp <= 20 ? 3 : p.hp <= 40 ? 2 : p.hp <= 60 ? 1 : 0;
    const gain = uny * step;
    const english = ['Strength', 'Perception', 'Endurance', 'Charisma', 'Intelligence', 'Agility', 'Luck'];
    english.forEach((name, i) => {
      gear[i] = count(1, name) * 2 + (names[0][2] === name ? 3 : 0) + (i === 2 ? 0 : gain);
    });
    const c = p.conditions;
    const ranks = Object.fromEntries(Object.entries(p.perks)
      .filter(([id]) => available(p, cards.get(id)))
      .map(([id, r]) => [cards.get(id).n[0], r]));
    const teammates = p.team ? Math.max(p.team === 2 || c.ghoul ? 1 : 0, c.teammates) : 0;
    const hasArmor = p.armor === 'P' || p.gear.slice(1).some((g) => g.item || g.name.trim() || g.stars.some(Boolean));
    const bare = !hasArmor && !!c.unarmored;
    const style = data.styles.find((x) => x.id === p.style);
    const lining = data.linings.find((x) => x.id === p.lining);
    const under = style && p.armor !== 'P' ? style.stats : seven(0);
    const resist = style && p.armor !== 'P' ? lining.res : Array(6).fill(0);
    const rads = (100 - p.hp) * 10;
    const meals = nutrition(p, ranks.Rejuvenated || 0, rads);
    const equipment = gearStats(p, names, ranks, resist, meals);
    if (equipment.unique === '8f20b8' && p.form === 1) ranks.Radicool = 1;
    if (equipment.unique === '66957e') ranks['Gunslinger Master'] = 1;
    // AbPerkRadicool (00393F7B) compares RAD strictly above each threshold.
    const radStrength = [100, 190, 280, 370, 460].filter((x) => rads > x).length;
    const specialPerks = [];
    const bonus = seven(0);
    function specialPerk(key, affected, amount) {
      if (!ranks[key]) return;
      const row = attrs.map((a) => affected.includes(a) ? amount : 0);
      row.forEach((v, i) => (bonus[i] += v));
      specialPerks.push({ key, row });
    }
    specialPerk('Radicool', 'S', radStrength);
    specialPerk('Magnetic Personality', 'C', teammates * ranks['Magnetic Personality']);
    specialPerk('Happy-Go-Lucky', 'L', c.alcohol ? 1 + ranks['Happy-Go-Lucky'] : 0);
    specialPerk('Night Person', 'PI', c.night || equipment.anyTime ? 5 : 0);
    specialPerk('Solar Powered', 'SE', !c.night || equipment.anyTime ? 5 : 0);
    specialPerk('United Ordeal', attrs, teammates && c.ghoul ? ranks['United Ordeal'] : 0);
    if (c.cloaked) {
      gear[1] += count(0, 'Nocturnal') * 4;
      gear[5] += count(0, 'Nocturnal') * 4;
    }
    if (names[0][2] === 'Barbarian') gear[0] += c.kills;
    const { active, boost, scale } = diet(p);
    const penalty = 1 - (p.perks[freak] || 0) * 0.25;
    const boosted = { 'Herd Mentality': 3, 'Egg Head': 8, 'Eagle Eyes': 5, 'Bird Bones': 5 };
    for (const n of active) {
      const delta =
        n === 'Herd Mentality'
          ? Object.fromEntries(attrs.map((a) => [a, p.team ? 2 : -2]))
          : mutStats[n] || {};
      attrs.forEach((a, i) => {
        const v = delta[a] || 0;
        // Mutation_Check_UseSuperVersion (0046793B) selects fixed magnitudes in each spell.
        if (v > 0 && boost > 1) mutation[i] += boosted[n];
        else mutation[i] += v > 0 ? v : v * penalty;
      });
    }
    const benefits = {};

    for (const id of p.food) {
      const f = foods.get(id);
      for (const [k, [v]] of Object.entries(f.fx)) {
        if (k === 'disease' && p.form === 2) continue;
        const amount = v * scale(f.k);
        if (!amount) continue;
        benefits[k] = { id, amount };
      }
    }
    attrs.forEach((a, i) => (food[i] = benefits[a]?.amount || 0));
    const total = base.map(
      (b, i) => b + legendary[i] + under[i] + equipment.stats[i] + bonus[i] + gear[i] + mutation[i] + food[i] + meals.special[i] + p.extra[i],
    );
    const rank = p.perks[savvy] || 0;
    const ok = !wrong.length && !locked.length && !over.some(Boolean) && slots <= allowed && left >= 0;
    const result = {
      spent,
      rads,
      meals,
      specialPerks,
      equipment,
      style,
      lining,
      under,
      resist,
      ranks,
      bonus,
      teammates,
      hasArmor,
      bare,
      radStrength,
      weaponMods: names[0],
      legendary,
      gear,
      food,
      mutation,
      benefits,
      base,
      capacity,
      over,
      budget,
      left,
      allowed,
      slots,
      coins,
      wrong,
      locked,
      ok,
      total,
      lb,
      lucky,
      uny,
      step,
      gain,
      rank,
      ...critical(lucky, rank, lb, total[6]),
    };
    result.vitals = vitals(p, result, active, boost, penalty);
    const vanguard = count(0, "Vanguard's");
    equipment.vanguard = vanguard ? (1 - curve('armor_vanguard_0' + vanguard, result.vitals.hp)) * 100 : 0;
    return result;
  }
  return {
    empty, nutrition,
    ammoPlan,
    critical, curve, scaled, diseaseSensitive, perkValue,
    specialScales, scalePreview, scaleValue, ironcladPreview, hpPerEnd, apPerAgi, carryPerStr,
    items, attachments, itemStats, slotFor, slotKeys, equip, setItem, interpolate, atLevel, packChoices,
    variants, baseType, withUnique, clearEffects,
    ranges,
    compute,
    encode,
    decode,
    available,
    attrs,
    cards,
    foods,
    mods,
    mutations,
    diet,
    matrix,
    conflicts,
    savvy,
  };
})();
