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
    rads: [0, 1000],
    dr: [0, 10000],
    apCost: [0, 999],
    kills: [0, 10],
    stacks: [0, 30],
    storm: [0, 20],
    projectiles: [1, 30],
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
    gear: Array.from({ length: 6 }, () => ({ name: '', stars: ['', '', '', ''] })),
    hp: 100,
    team: 0,
    extra: seven(0),
    mutations: [],
    food: [],
    notes: '',
  });
  const group = (p, j) => (j === 0 ? p.weapon : p.armor);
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
      if (!['perks', 'gear', 'conditions'].includes(k) && Object.hasOwn(p, k)) q[k] = p[k];
    check(q.style === '' || data.styles.some((x) => x.id === q.style));
    check(data.linings.some((x) => x.id === q.lining));
    if (p.conditions !== undefined) {
      check(p.conditions && typeof p.conditions === 'object' && !Array.isArray(p.conditions));
      for (const [key, value] of Object.entries(p.conditions)) {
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
    check(
      vector(
        p.gear,
        6,
        (piece, j) =>
          piece &&
          string(piece.name, 80) &&
          vector(piece.stars, 4, (id, t) => {
            const mod = mods.get(id);
            return id === '' || (mod && mod.t === t + 1 && mod.k.includes(group(p, j)));
          }),
      ),
    );
    q.gear = p.gear.map((x) => ({ name: x.name, stars: x.stars }));
    check(!conflicts(q));
    return q;
  }
  function conflicts(p) {
    const a = p.mutations.map((id) => mutations.get(id).n[0]);
    return a.includes('Carnivore') && a.includes('Herbivore');
  }
  function encode(plans, active) {
    return JSON.stringify(
      { format: 'fallout76-planner', schema: 1, game: data.version, active, plans },
      null,
      2,
    );
  }
  function decode(json) {
    const file = JSON.parse(json);
    check(
      file?.format === 'fallout76-planner' &&
        file.schema === 1 &&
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
    const ranks = Object.fromEntries(Object.entries(p.perks).map(([id, r]) => [cards.get(id).n[0], r]));
    const teammates = p.team ? Math.max(p.team === 2 || c.ghoul ? 1 : 0, c.teammates) : 0;
    const hasArmor = p.armor === 'P' || p.gear.slice(1).some((g) => g.name.trim() || g.stars.some(Boolean));
    const bare = !hasArmor && !!c.unarmored;
    const style = data.styles.find((x) => x.id === p.style);
    const lining = data.linings.find((x) => x.id === p.lining);
    const under = style && p.armor !== 'P' ? style.stats : seven(0);
    const resist = style && p.armor !== 'P' ? lining.res : Array(6).fill(0);
    const bonus = seven(0);
    // AbPerkRadicool (00393F7B) tests Rads with strict greater-than comparisons.
    const radStrength = [100, 190, 280, 370, 460].filter((x) => c.rads > x).length;
    if (ranks.Radicool) bonus[0] += radStrength;
    if (ranks['Magnetic Personality']) bonus[3] += teammates * ranks['Magnetic Personality'];
    if (ranks['Happy-Go-Lucky'] && c.alcohol) bonus[6] += 1 + ranks['Happy-Go-Lucky'];
    if (c.night && ranks['Night Person']) {
      bonus[1] += 5;
      bonus[4] += 5;
    }
    if (!c.night && ranks['Solar Powered']) {
      bonus[0] += 5;
      bonus[2] += 5;
    }
    if (teammates && c.ghoul && ranks['United Ordeal'])
      bonus.forEach((_, i) => (bonus[i] += ranks['United Ordeal']));
    if (c.cloaked) {
      gear[1] += count(0, 'Nocturnal') * 4;
      gear[5] += count(0, 'Nocturnal') * 4;
    }
    if (names[0][2] === 'Barbarian') gear[0] += c.kills;
    const { active, boost, scale } = diet(p);
    const penalty = 1 - (p.perks[freak] || 0) * 0.25;
    for (const n of active) {
      const delta =
        n === 'Herd Mentality'
          ? Object.fromEntries(attrs.map((a) => [a, p.team ? 2 : -2]))
          : mutStats[n] || {};
      attrs.forEach((a, i) => {
        const v = delta[a] || 0;
        mutation[i] += v * (v > 0 ? boost : penalty);
      });
    }
    const benefits = {};

    for (const id of p.food) {
      const f = foods.get(id);
      for (const [k, [v]] of Object.entries(f.fx)) {
        const amount = v * scale(f.k);
        if (!amount) continue;
        benefits[k] = { id, amount };
      }
    }
    attrs.forEach((a, i) => (food[i] = benefits[a]?.amount || 0));
    const total = base.map(
      (b, i) => b + legendary[i] + under[i] + bonus[i] + gear[i] + mutation[i] + food[i] + p.extra[i],
    );
    const rank = p.perks[savvy] || 0;
    const need = matrix[Number(lucky)][rank][lb];
    const ok = !wrong.length && !locked.length && !over.some(Boolean) && slots <= allowed && left >= 0;
    return {
      spent,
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
      need,
      short: need == null ? null : Math.max(0, need - total[6]),
    };
  }
  return {
    empty,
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
    group,
    diet,
    matrix,
    conflicts,
    savvy,
  };
})();
