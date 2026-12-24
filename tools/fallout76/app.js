(() => {
  'use strict';
  const P = globalThis.Planner,
    D = globalThis.deckData,
    $ = (id) => document.getElementById(id);
  const ammoTab = 5;
  const tabHashes = { 1: '#gear', 2: '#food', [ammoTab]: '#ammo', 6: '#mechanics' };
  let scaleKey = 'LifeGiver';
  const linkedTab = () => Number(Object.keys(tabHashes).find((i) => tabHashes[i] === location.hash) || 0);
  const ammo = {
    source: 'RRSpike', target: 'CryoCell', amount: 1000,
    smith: 2, duper: 3, factory: 4, whole: false, weights: {},
  };
  let plans = [P.empty()],
    active = 0,
    tab = linkedTab(),
    filter = '*',
    mode = 'normal',
    search = '',
    only = false,
    compare = 0,
    defaultBuild = null,
    previewLucky = false,
    foodQ = '',
    foodType = '',
    dirty = false,
    timer;
  let zh = !/^en/i.test(navigator.language);
  try {
    zh = localStorage.getItem('fo76-language') ? localStorage.getItem('fo76-language') === 'zh' : zh;
  } catch {}
  const langQuery = new URLSearchParams(location.search).get('lang');
  if (['zh', 'en'].includes(langQuery)) zh = langQuery === 'zh';
  const t = (cn, en) => (zh ? cn : en);
  const val = () => plans[active];
  const esc = (x) =>
    String(x).replace(
      /[&<>"']/g,
      (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
    );
  const text = (x) => esc(x.n[zh ? 1 : 0]);
  const alt = (x) => esc(x.n[zh ? 0 : 1]);
  const name = (x, i) => esc(x.name.trim() || t('方案 ', 'Build ') + (i + 1));
  const num = (x) => (x == null ? '—' : Number(x.toFixed(2)));
  const signed = (n) => (n > 0 ? '+' + num(n) : num(n));
  const letters = P.attrs;
  const attribute = (i) =>
    t(
      ['力量', '感知', '耐力', '魅力', '智力', '敏捷', '运气'][i],
      ['Strength', 'Perception', 'Endurance', 'Charisma', 'Intelligence', 'Agility', 'Luck'][i],
    );
  const parts = () =>
    t(
      ['武器', '躯干', '左臂', '右臂', '左腿', '右腿'],
      ['Weapon', 'Chest', 'Left arm', 'Right arm', 'Left leg', 'Right leg'],
    );
  const tabs = () =>
    t(
      ['加点配卡', '传奇装备', '变异与饮食', '暴击与属性', '方案对比', '弹药转换', '机制说明'],
      ['Perks', 'Gear', 'Mutations & food', 'Criticals & stats', 'Compare', 'Ammo converter', 'Mechanics'],
    );
  const icons = {
    plus: 'M12 5v14M5 12h14',
    copy: 'M9 9h11v12H9zM15 6V3H4v12h2',
    open: 'M2 6h8l2 3h10l-3 11H2zM2 12h14',
    save: 'M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5',
    close: 'M6 6l12 12M18 6 6 18',
    find: 'M17 17l5 5M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0',
    blank: 'M6 3h9l4 4v14H6zM14 3v5h5',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    check: 'm4 12 5 5 11-11',
    gear: 'm3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
    S: 'M2 10v4m3-7v10m3-7v4m0-2h8m0-2v4m3-7v10m3-7v4',
    P: 'M2 12Q12-2 22 12 12 26 2 12M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
    E: 'M3 10C0 2 10 1 12 7c2-6 12-5 9 3l-9 11zM2 12h5l2-3 3 6 2-3h8',
    C: 'M3 4h18v13H11l-5 4v-4H3zM8 10h.5m3.5 0h.5m3.5 0h.5',
    I: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm0 4h6m-3-5v-6',
    A: 'M14 2 4 14h7l-1 8 10-13h-7z',
    L: 'M12 12C0 7 8-1 12 4c4-5 12 3 0 8 5-12 13-4 8 0 5 4-3 12-8 0 12 5 4 13 0 8-4 5-12-3 0-8-5 12-13 4-8 0-5-4 3-12 8 0Z',
  };
  const icon = (key) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`;
  function button(act, label, cls = '', ico = '', title = '') {
    return `<button type="button" class="${cls}" data-act="${act}" ${title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : ''}>${ico ? icon(ico) : ''}${label}</button>`;
  }
  function options(items, v) {
    return items
      .map(([id, label]) => `<option value="${id}" ${id == v ? 'selected' : ''}>${label}</option>`)
      .join('');
  }
  const select = (key, list, v, label) =>
    `<label>${label}<select data-field="${key}">${options(list, v)}</select></label>`;
  const input = (key, v, min, max, label, required = false) =>
    `<label>${label}<input type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}" data-field="${key}"${required ? ' required' : ''}></label>`;
  const msg = (value) => {
    clearTimeout(timer);
    $('toast').textContent = value;
    $('toast').classList.add('show');
    timer = setTimeout(() => $('toast').classList.remove('show'), 4400);
  };
  const source = 'https://www.reddit.com/r/fo76/comments/1x3syln/crit_every_other_shot/';
  function header() {
    document.documentElement.lang = t('zh-Hans', 'en');
    document.title = t('辐射 76 · 加点模拟器', 'Fallout 76 · Perk Planner');
    $('top').innerHTML = `<div class="wrap bar"><img src="./mark.svg" alt=""><div class="brand">
 <h1>${t('辐射 76', 'Fallout 76')} <span>${t('加点模拟器', 'Perk Planner')}</span></h1>
 <small>${t('游戏版本', 'GAME')} ${D.version}　/　${t('第 27 赛季', 'SEASON 27')}</small></div>
 <div class="tools">${button('language', t('EN', '简体中文'), 'language')}
 ${button('open', t('读取文件', 'Load file'), 'outline', 'open')}
 ${button('save', t('保存文件', 'Save file'), 'primary', 'save')}</div></div>`;
    $('foot').innerHTML =
      `<div class="wrap foot"><a href="https://mqzh.science/">↖ mqzh.science</a><span>${t('玩家自制工具 · 方案文件仅在浏览器中读取。', 'Unofficial fan tool · Build files stay in this browser.')}</span>
 <a href="https://fallout.bethesda.net/en-US/news/fallout-76-world-pets-release-notes">${t('游戏更新说明', 'Game update')} ↗</a></div>`;
  }
  function toolbar(p, m) {
    const planOptions = plans.map((s, i) => [i, name(s, i)]);
    const startup = plans.length > 1 ? select('startup',
      [[-1, t('保存时的当前方案', 'Current at save')], ...planOptions], plans.indexOf(defaultBuild), t('读取时打开', 'Open on load')) : '';
    return `<div class="planline"><div class="cluster">
 ${plans.length > 1 ? select('plan', planOptions, active, t('切换', 'Switch')) : ''}
 <input class="title" maxlength="72" data-field="name" aria-label="${t('方案名称', 'Build name')}" value="${esc(p.name)}" placeholder="${t('未命名方案', 'Untitled build')}">
 ${button('new', t('新建', 'New'), 'mini', 'plus')}${button('clone', '', 'mini', 'copy', t('复制方案', 'Duplicate build'))}
 ${button('remove', '', 'mini', 'trash', t('删除当前方案', 'Delete build'))}</div>
 <div class="cluster">${startup}${input('level', p.level, 1, 32767, t('等级', 'Level'))}
 ${select(
   'form',
   [
     [1, t('人类', 'Human')],
     [2, t('尸鬼', 'Ghoul')],
   ],
   p.form,
   t('角色', 'Type'),
 )}
 ${input('hp', p.hp, 1, 100, t('生命 %', 'HP %'))}</div></div>
 <section class="dashboard" id="dashboard">${dashboard(p, m)}</section>`;
  }
  function dashboard(p, m) {
    return `
 <div class="statsline"><b>S.P.E.C.I.A.L.</b>
 <div>${t('剩余属性点', 'Points left')} <strong class="${m.left < 0 ? 'bad' : ''}">${m.left}</strong></div>
 <div>${t('传奇卡槽', 'Legendary slots')} <strong>${m.slots}/${m.allowed}</strong></div>
 <div>${t('升级所需卡片币', 'Perk coins')} <strong>${m.coins}</strong></div>
 <label><input type="checkbox" data-field="auto" ${p.auto ? 'checked' : ''}>${t('按卡自动加点', 'Auto-allocate')}</label></div>
 <div class="attributes">${letters
   .map(
     (l, i) => `<article class="attr co${i} ${m.over[i] ? 'error' : ''}">
 <button class="attname" data-act="jump:${i}"><b>${l}</b>${attribute(i)}${icon(l)}</button>
 <div class="adjust">${button('minus:' + i, '−', '', '', t('减少', 'Decrease ') + attribute(i))}<strong>${m.base[i]}</strong>${button('plus:' + i, '+', '', '', t('增加', 'Increase ') + attribute(i))}</div>
 <span class="meter"><i style="width:${Math.min(100, (m.spent[i] * 100) / m.capacity[i])}%"></i></span>
 <div class="cap"><span>${t('占用', 'Used')} ${m.spent[i]}/${m.capacity[i]}</span><b>${m.legendary[i] ? '★+' + m.legendary[i] : ''}</b></div>
 <div class="effective"><span>${t('总属性', 'Total')}</span><b>${num(m.total[i])}</b></div></article>`,
   )
   .join('')}</div>${overview(p, m)}`;
  }
  function warnings(p, m) {
    const list = [];
    if (m.left < 0) list.push(t('基础属性点超出 ', 'Base points over budget by ') + -m.left);
    if (m.over.some(Boolean))
      list.push(
        t('卡槽点数不足 · ', 'Perk cost exceeds capacity · ') +
          m.over.map((v, i) => (v ? letters[i] : '')).join(''),
      );
    if (m.slots > m.allowed)
      list.push(
        t('传奇卡槽不足。可在传奇卡页设置账号已解锁的槽数。', 'Check account slots in Legendary perks.'),
      );
    if (m.locked.length)
      list.push(
        t('等级不足 · ', 'Level too low · ') + m.locked.map((id) => text(P.cards.get(id))).join(', '),
      );
    if (m.wrong.length)
      list.push(
        t('角色类型不符 · ', 'Incompatible · ') + m.wrong.map((id) => text(P.cards.get(id))).join(', '),
      );
    return list.length
      ? `<aside class="alert" role="status">${list.join(' / ')}<small>${t('预览仍包含这些卡的效果。', 'Preview includes these perks.')}</small></aside>`
      : '';
  }
  const section = (heading, body, top = '') =>
    `<section class="box"><div class="boxhead"><h2>${heading}</h2>${top}</div>${body}</section>`;
  const quick = (m) =>
    `<button class="quick" data-act="tab:3"><b>${t('两枪一暴', 'Every other hit')}</b><span>${t('运气', 'LCK')} ${num(m.total[6])} / ${m.need ?? '?'}　↗</span></button>`;
  const effects = (p, m = P.compute(p)) => PerkEffects.view(p, m, t);
  const resultLine = (value) => (value ? `<strong class="live">${esc(value)}</strong>` : '');
  const estimate = () =>
    t(
      '数值用当前总属性估算。游戏曲线的相邻点之间按直线计算，显示到小数点后两位。',
      'Estimates use current SPECIAL and linear interpolation between game data points, rounded to two decimals.',
    );
  function health(p, m, v) {
    const items = [];
    if (m.uny)
      items.push(
        t('不屈不挠 ', 'Unyielding ') +
          m.uny +
          ' × ' +
          m.step +
          ' → ' +
          t('耐力以外各 +', 'All except END +') +
          m.gain,
      );
    for (const x of D.cards)
      if (
        p.perks[x.id] &&
        ['Radicool', 'Nerd Rage!', 'Serendipity', 'Born Survivor', 'Dead Man Sprinting'].includes(x.n[0])
      )
        items.push(text(x) + ' · ' + esc(v.perk(x, p.perks[x.id])));
    const first = P.mods.get(p.gear[0].stars[0]);
    if (first?.n[0] === 'Bloodied') items.push(text(first) + ' · ' + esc(v.mod(first)));
    return items.length
      ? `<div id="lowhp" class="readout">${items.map((x) => '<span>' + x + '</span>').join('')}</div>`
      : '';
  }
  function conditions(p, m, v) {
    const c = p.conditions;
    const amount = (k, cn, en) => input('case:' + k, c[k], ...P.ranges[k].slice(0, 2), t(cn, en));
    const toggle = (k, cn, en, disabled = false) =>
      `<label><input type="checkbox" data-field="case:${k}" ${c[k] && !disabled ? 'checked' : ''} ${disabled ? 'disabled' : ''}>${t(cn, en)}</label>`;
    const group = (name, fields) => `<fieldset><legend>${name}</legend>${fields.join('')}</fieldset>`;

    return `<details class="settings box" id="conditions"><summary>${t('战斗条件', 'Combat conditions')} <span>${t('猛攻', 'Onslaught')} ${v.count}/${v.maxStacks}　${t('致残部位', 'Crippled limbs')} ${c.limbs}　${t('负面效果', 'Impairments')} ${v.impaired}</span></summary>
      <div class="pad"><p class="hint">${t('只修改当前方案。层数按本方案上限计算。辐射比例按 100% 减去生命比例计算。', 'Settings apply to this build. Stack counts stop at its caps. Radiation is estimated as 100% minus HP %.')}</p>
      <div class="settings-grid">
      ${group(t('角色与队伍', 'Character & team'), [
        teamField(p),
        ...(p.form === 2
          ? [toggle('highGlow', '高荧光值', 'High Glow'), toggle('feral', '狂尸化', 'Feral')]
          : []),
        ...(p.team
          ? [amount('teammates', '队友人数', 'Teammates'), toggle('ghoul', '有尸鬼队友', 'Ghoul teammate')]
          : []),
        amount('junk', '垃圾件数', 'Junk items'),
        toggle('night', '夜间', 'Night'),
        toggle('diseased', '患病', 'Diseased', p.form === 2),
        toggle('alcohol', '饮酒中', 'Alcohol active'),
        toggle('encumbered', '超重', 'Overencumbered'),
      ])}
      ${group(t('装备与攻击', 'Equipment & attacks'), [
        ...(p.weapon === 'R'
          ? [
              select(
                'case:gun',
                [
                  [0, t('不限枪种', 'Any ranged')],
                  [1, t('小型枪械', 'Small gun')],
                  [2, t('重型枪械', 'Heavy gun')],
                  [3, t('弓或弩', 'Bow or crossbow')],
                ],
                c.gun,
                t('类别', 'Type'),
              ),
              amount('projectiles', '每次弹丸数', 'Projectiles'),
            ]
          : []),
        amount('apCost', '单次 AP 消耗', 'AP per attack'),
        amount('dr', '总伤害抗性（铁拳）', 'Total DR (Iron Fist)'),
        toggle(
          'unarmored',
          m.hasArmor ? '无甲（需先卸甲）' : '无甲',
          m.hasArmor ? 'Unarmored (gear equipped)' : 'Unarmored',
          m.hasArmor,
        ),
        toggle('matched', '同套护甲', 'Matching set', m.bare),
        toggle('cloaked', '隐形', 'Cloaked'),
      ])}
      ${group(t('层数与命中', 'Stacks & hits'), [amount('stacks', '猛攻层数', 'Onslaught'), amount('storm', '子弹风暴层数', 'Bullet Storm'), amount('kills', '连杀层数', 'Kill streak'), amount('hits', '松肉锤命中次数', 'Tenderizer hits'), toggle('close', '近距离', 'Close range')])}
      ${group(t('目标状态', 'Target conditions'), [amount('limbs', '致残部位数', 'Crippled limbs'), toggle('bleed', '流血', 'Bleeding'), toggle('fire', '燃烧', 'Burning'), toggle('poison', '中毒', 'Poisoned'), toggle('frost', '冰冻减速', 'Cryo slow')])}
      </div><p class="fine">${t('总伤害抗性、单次 AP 和弹丸数填 0 时使用角色估值。手填的总伤害抗性只用于铁拳。无甲加成要求普通护甲五个部位均为空。', 'Set DR, AP cost or projectiles to 0 to use build estimates. A DR override affects Iron Fist alone. Unarmored requires five empty body armor slots.')}</p>
      </div></details>`;
  }
  const resistNames = () =>
    t(
      ['物理', '能量', '火焰', '冰冻', '毒素', '辐射'],
      ['Physical', 'Energy', 'Fire', 'Cryo', 'Poison', 'Radiation'],
    );
  const formatVector = (v, labels) =>
    v
      .map((x, i) => (x ? labels[i] + ' ' + signed(x) : ''))
      .filter(Boolean)
      .join(' · ');
  const special = (v) =>
    formatVector(
      v,
      letters.map((_, i) => attribute(i)),
    );
  const resist = (v) => formatVector(v, resistNames());
  function underarmor(p, m) {
    const custom = m.style && p.armor === 'A';
    const choose = select(
      'style',
      [
        ['', t('未装备', 'Unequipped')],
        ...D.styles.map((x) => [x.id, text(x) + ' · ' + formatVector(x.stats, letters)]),
      ],
      p.style,
      t('风格', 'Style'),
    );
    const lining = select(
      'lining',
      D.linings.map((x) => [x.id, text(x)]),
      p.lining,
      t('内衬', 'Lining'),
    );
    return section(
      t('内衣与内衬', 'Underarmor'),
      `<div class="pad under">
    <div class="cluster">${choose}${m.style ? lining : ''}</div>
    ${custom ? `<div class="readout"><span>${special(m.under)}</span><span>${t('内衬抗性', 'Lining resistances')} · ${resist(m.resist)}</span></div>` : ''}
    ${m.style && !custom ? resultLine(t('穿动力装甲时，风格和内衬均不生效。', 'Power armor disables both the style and lining.')) : ''}
    <p class="fine">${t('各类内衣共用风格与内衬。风格加属性，内衬加抗性。旧方案若已在「其他修正」中填写过内衣加成，请扣掉那部分。', 'All underarmor shares these options. Style adds SPECIAL and lining adds resistances. Remove any underarmor bonuses already entered under Other.')}</p></div>`,
    );
  }
  function modLabel(id, v) {
    const mod = P.mods.get(id);
    return `<b>${text(mod)}</b><span class="detail">${esc(mod.d[zh ? 1 : 0])}</span>${resultLine(v?.mod(mod))}`;
  }
  function cardEffects(p, m, b, other) {
    const builds = [[p, effects(p, m), active]];
    if (b) builds.push([b, effects(b, other), compare]);
    const rows = D.cards
      .filter((card) => builds.some(([plan]) => plan.perks[card.id]))
      .sort((a, b) => a.g - b.g || a.a - b.a || a.n[0].localeCompare(b.n[0]));
    if (!rows.length) return '';
    const body = rows
      .map((card) => {
        const cells = builds.map(([plan, v]) => {
          const r = plan.perks[card.id];
          if (!r) return '–';
          const detail = v.perk(card, r);
          return `<b>${r}★</b> ${resultLine(detail)}<span class="detail">${esc(card.d[r - 1][zh ? 1 : 0])}</span>`;
        });
        const diff = b && cells[0] !== cells[1];
        return `<tr data-perk="${card.id}"><th scope="row">${button('inspect:' + card.id, text(card), 'link')}<small>${alt(card)}</small></th>${cells.map((x, i) => `<td class="${diff && i ? 'changed' : ''}">${x}</td>`).join('')}</tr>`;
      })
      .join('');
    return section(
      t('逐卡效果', 'Perk effects') + ' · ' + rows.length,
      `<div class="pad"><p class="hint">${estimate()} ${t('每列按该方案的战斗条件计算。只有卡面文字的项目需按说明判断是否触发。', 'Green values use each build’s settings. If only the rank text appears, its stated conditions apply.')}</p>
    <div class="scroll compare"><table class="effect-table"><thead><tr><th>${t('卡片', 'Perk')}</th>${builds.map(([plan, , i]) => `<th>${name(plan, i)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div></div>`,
    );
  }
  const scaleCard = (key) => sourceByName.get(key === 'Lone Wanderer AP' ? 'Lone Wanderer' : key);
  function specialGuide(p, m, v) {
    const [i, , cn, en] = P.specialScales[scaleKey];
    const unit = PerkEffects.scaleUnit(scaleKey, t);
    const card = scaleCard(scaleKey);
    const rank = card && p.perks[card.id];
    const hp = scaleKey === 'LifeGiver';
    const { x, current, one, five, bands, base } = P.scalePreview(scaleKey, m.total);
    const format = (n) => unit === '×' ? '×' + num(n) : num(n) + unit;
    const rate = (n) => {
      const rounded = Number(n.toFixed(Math.abs(n) < 0.1 ? 4 : 2));
      return (rounded > 0 ? '+' : '') + rounded + (unit === '%' ? t(' 个百分点', ' pp') : unit);
    };
    const attrs = letters.map((letter, j) =>
      `<button type="button" class="co${j}" data-act="scalestat:${j}" aria-pressed="${i === j}" aria-label="${attribute(j)} ${num(m.total[j])}">
        <b>${letter}</b><span>${attribute(j)}</span><strong>${num(m.total[j])}</strong></button>`).join('');
    const choices = Object.entries(P.specialScales).filter(([, spec]) => spec[0] === i).map(([key, spec]) => {
      const c = scaleCard(key);
      const title = c ? text(c) + (key.startsWith('Lone Wanderer') ? ' · ' + (key.endsWith(' AP') ? 'AP' : t('减伤', 'DR %')) : '')
        : t(spec[2], spec[3]);
      return `<button type="button" class="chip" data-act="scale:${esc(key)}" aria-pressed="${scaleKey === key}">${title}${c && p.perks[c.id] ? ' ★' : ''}</button>`;
    }).join('');
    const extra = {
      0: t(`每点力量增加 ${P.carryPerStr} 负重上限。`, `Each STR adds ${P.carryPerStr} carry capacity.`),
      2: t(`每点耐力增加 ${P.hpPerEnd} 基础 HP。`, `Each END adds ${P.hpPerEnd} base HP.`),
      5: t(`每点敏捷增加 ${P.apPerAgi} 基础 AP。`, `Each AGI adds ${P.apPerAgi} base AP.`),
    }[i] || '';
    const note = {
      Bodyguards: t('表中为每名队友提供的加成。', 'The table shows the bonus per teammate.'),
      Barbarian: t('无甲时卡片加成翻倍。', 'The perk bonus doubles when unarmored.'),
      'Junk Shield': t('运气倍率乘以所带垃圾提供的基础抗性。', 'Luck multiplies the base resistance from carried junk.'),
      disease: t('倍率越低，基础患病几率越低。尸鬼免疫疾病。', 'A lower multiplier reduces the base chance of disease. Ghouls are immune.'),
      'Spiritual Healer': t(`持续组队 30 秒，最多恢复 ${num(current * 30)} HP。`, `Up to ${num(current * 30)} HP over 30 seconds on a team.`),
    }[scaleKey] || '';
    const live = rank && (!Object.hasOwn(P.scaled, scaleKey) || ['Bodyguards', 'Barbarian', 'Spiritual Healer',
      'Inspirational', 'Serendipity', 'Evasive', ...P.diseaseSensitive].includes(scaleKey));
    const rows = bands.map(({ lo, hi, from, to, rate: per, active }) =>
      `<tr class="${active ? 'in-band' : ''}"><th scope="row">${num(lo)}${hi == null ? '+' : '–' + num(hi)}
        ${active ? `<small>${t('当前', 'Now')}</small>` : ''}</th>
        <td>${format(from)}${hi == null ? '' : ' → ' + format(to)}</td><td>${rate(per)}</td>
        ${base ? `<td>${signed(base + per)}</td>` : ''}
        ${hp ? `<td>${signed((base + per) * p.hp / 100)}</td>` : ''}</tr>`).join('');
    const delta = (n, gain) => `<div><small>${attribute(i)} +${n}${base ? t(' · 含基础', ' · incl. base') : ''}</small>
      <strong>${rate(gain)}${hp ? ' HP' : ''}</strong>${hp ? `<span>${p.hp}% HP · ${signed(gain * p.hp / 100)}</span>` : ''}</div>`;
    return section(t('SPECIAL 属性分段加成', 'SPECIAL gains by range'),
      `<div class="pad growth co${i}">
        <div class="stat-picks">${attrs}</div>
        <div class="chips">${choices}</div>
        <div class="growth-head"><b>${attribute(i)} ${num(x)} · ${t(cn, en)}</b>
          ${card ? button('inspect:' + card.id, text(card) + ' ↗', 'link') : ''}</div>
        <div class="gain-strip"><div><small>${card ? t('卡片基础加成', 'Base perk effect') : t('当前倍率', 'Current multiplier')}</small>
          <strong>${format(current)}</strong><span>${rank ? t('已装备', 'Equipped') : card ? t('未装备 · 预览', 'Preview · unequipped') : ''}</span></div>
          ${delta(1, one)}${delta(5, five)}</div>
        <p class="scale-note">${extra} ${note} ${base ? t('合计包含基础值与所选卡片加成。', 'Totals include the base gain and selected perk.') : ''}
          ${x < 1 ? t('属性低于 1 时，卡片按 1 点计算。', 'Below 1, the perk uses its value at 1.') : ''}
          ${live ? resultLine(v.perk(card, rank)) : ''}</p>
        <div class="scroll"><table class="bands"><thead><tr><th>${attribute(i)}</th><th>${t('区间起止值', 'Start → end')}</th>
          <th>${t('每点变化', 'Per point')}</th>${base ? `<th>${t('每点合计', 'Total per point')}</th>` : ''}
          ${hp ? `<th>${p.hp}% HP · ${t('每点可用生命', 'Usable HP per point')}</th>` : ''}</tr></thead><tbody>${rows}</tbody></table></div>
        <p class="fine">${t('★ 表示已装备。表格按总属性预览单项基础效果，假设满足触发条件。跨段时分段计算，达到分界值后，下一点按新区间计算。', '★ marks equipped perks. Each preview uses total SPECIAL and assumes the effect can trigger. Gains across ranges include each part. At a boundary the next point uses the new rate.')}</p>
      </div>`);
  }
  function ironcladGuide(p, m) {
    const { ranks, active, rows } = P.ironcladPreview(p, m);
    const title = t('铁甲衣 · 抗性与承伤', 'Ironclad · Resistance and damage taken');
    const matched = p.conditions.matched ? t('已勾选「同套护甲」', 'Matching set selected') : t('未勾选「同套护甲」', 'Matching set off');
    const link = button('inspect:' + sourceByName.get('Ironclad').id, t('查看卡片', 'View perk'), 'mini');
    if (!m.equipment.armorRes.some(Boolean)) return section(title,
      `<div class="pad">${t('在「传奇装备」选择护甲后，这里会对比铁甲衣各级的抗性和预计承伤。', 'Choose armor under Gear to compare resistance and damage taken at each Ironclad rank.')}</div>`, link);
    const headers = ranks.map((pct, r) => `<th scope="col" class="${r === active ? 'in-band' : ''}">${r ? r + '★' : t('未装备', 'Off')} · +${pct}%</th>`).join('');
    const body = rows.map(({ res, damage, saved }, j) =>
      `<tr><th scope="row">${resistNames()[j]}</th>${res.map((x, r) => `<td class="${r === active ? 'in-band' : ''}">${num(x)}
        <small>${damage ? num(damage[r]) + ' HP' : '–'}</small></td>`).join('')}<td><b>${saved == null ? '–' : num(saved) + '%'}</b></td></tr>`).join('');
    return section(title, `<div class="pad growth co2">
      <p class="hint">${matched} · ${t('固定总属性和其他加成，只改变铁甲衣等级。每格上方是总抗性，下方是单次受到 100 点该类伤害时预计损失的 HP。', 'Only Ironclad rank changes. Each cell shows total resistance above and estimated HP lost below for a 100 damage hit of that type.')}</p>
      <div class="scroll"><table class="armor-ranks"><thead><tr><th>${t('伤害类型', 'Damage type')}</th>${headers}<th>${t('1★ → 3★ 少受伤害', 'Less damage at 3★ vs 1★')}</th></tr></thead><tbody>${body}</tbody></table></div>
      <p class="fine">${t('铁甲衣只提高护甲和改件提供的抗性。「同套护甲」使加成翻倍。按无穿甲的直接伤害估算，未计入偏转、闪避和额外减伤。辐射只列抗性。', 'Ironclad increases resistance from armor and fitted mods. A matching set doubles the bonus. Estimates assume a direct hit without armor penetration, deflection, evasion or further reductions. Radiation shows resistance only.')}
        <a href="https://fallout76.wiki/wiki/glossary" target="_blank" rel="noreferrer">${t('抗性公式', 'Resistance formula')} ↗</a></p></div>`, link);
  }
  function mechanics(p, m, v) {
    const article = (title, reading, content, perks) =>
      section(
        title,
        `<div class="pad"><div class="reading">${reading}</div>${content.map((line) => `<p>${line}</p>`).join('')}<div class="chips">${perks
          .map((key) => {
            const card = D.cards.find((x) => x.n[0] === key);
            return button(
              'inspect:' + card.id,
              text(card) + (p.perks[card.id] ? ' · ' + p.perks[card.id] + '★' : ''),
              'chip',
            );
          })
          .join('')}</div></div>`,
      );
    const c = p.conditions;
    const limb = article(
      t('致残与肢体伤害', 'Crippling & limb damage'),
      t('致残部位 ', 'Crippled limbs ') + c.limbs,
      [
        t(
          '用 V.A.T.S. 选中同一个部位，观察部位条。部位耐久耗尽就会致残，例如断腿会限制部分敌人的移动。治疗或部位恢复后，依赖致残的加成也会变化。',
          'Target one body part in V.A.T.S. and watch its condition bar. Emptying the bar cripples the limb. A crippled leg can slow an enemy. Bonuses change when a limb heals.',
        ),
        t(
          '二星「瘫痪」增加 50% 肢体伤害。原本扣 100 点部位耐久的一击，单算这项会扣 150 点。敌人的总生命不会因此多扣 50%。「散弹」还能把 20% 的肢体伤害传给其他部位。',
          'Crippling adds 50% limb damage. A hit that would remove 100 limb points removes 150 with that effect alone. The enemy does not lose an extra 50% HP. Scattershot spreads 20% of limb damage to other limbs.',
        ),
        t(
          '满级「完美枪手」只看目标是否致残。「折磨者」和四星「恶霸的」按部位计数。两处致残时，三者分别给远程伤害 +75%、伤害 +40%、伤害 +50%。',
          'Easy Target checks for any cripple. Tormentor and Bully’s count limbs. With two cripples, max-rank Easy Target grants +75% ranged damage, Tormentor +40% damage and Bully’s +50% damage.',
        ),
      ],
      ['Scattershot', 'Easy Target', 'Tormentor', 'Shotgun Champ'],
    );
    const stagger = article(
      t('失衡与动作打断', 'Stagger & interruptions'),
      t('失衡不增加致残部位数', 'Stagger adds no crippled limbs'),
      [
        t(
          '失衡会让敌人踉跄，短暂打断动作。即使部位条还满着也能触发。敌人恢复动作后，这次打断就结束了。',
          'Stagger briefly interrupts an action and can happen at full limb condition. The interruption ends when the enemy recovers.',
        ),
        t(
          '满级「执法者」让小型枪械有 15% 几率造成失衡，「一枪敌万军」给重型枪械 12%，「向我臣服」给弓弩 10%。穿动力装甲也能用「动力冲撞」冲刺撞敌。实际效果取决于敌人的抗性和免疫。',
          'At max rank, Enforcer grants small guns a 15% stagger chance, One Gun Army gives heavy guns 12%, and Bow Before Me gives bows and crossbows 10%. Pain Train can stagger enemies you ram in power armor. Resistance or immunity can prevent the interruption.',
        ),
        t(
          '「执法者」还会增加肢体伤害。一次命中可以同时造成失衡和致残，但只看到踉跄时，先检查部位条再计算致残加成。',
          'Enforcer also increases limb damage. A hit can do both. If an enemy stumbles, check the limb bar before counting a cripple.',
        ),
      ],
      ['Enforcer', 'One Gun Army', 'Bow Before Me', 'Pain Train'],
    );
    const onslaught = article(
      t('猛攻与反向猛攻', 'Onslaught & reverse Onslaught'),
      (v.reverse ? t('反向', 'Reverse') : t('普通', 'Normal')) + ' · ' + v.count + ' / ' + v.maxStacks,
      [
        t(
          '普通猛攻每次有效命中增加 1 层，每秒掉 1 层，换目标也能继续叠。「枪手大师」改为每秒回 1 层，命中消耗层数。层数上限取决于武器和卡片。',
          'Normal Onslaught gains a stack per qualifying hit and loses one per second, even as you change targets. Gunslinger Master reverses the flow. You gain one per second and spend stacks on hits. Your weapon and perks set the cap.',
        ),
        t(
          '每层给什么由来源决定。一星「狂怒」加 9 层上限，每层伤害 +5%。远程的「游击队员专家」「游击队员大师」「枪手专家」分别加 3、5、3 层上限，每层给换弹速度 +1%、近距离伤害 +5%、弱点伤害 +1%。',
          'Furious adds 9 to the cap and 5% damage per stack. For ranged weapons, Guerrilla Expert adds 3 to the cap and 1% reload speed per stack. Guerrilla Master adds 5 and 5% close-range damage. Gunslinger Expert adds 3 and 1% weak point damage.',
        ),
        t(
          '上面四项合计上限 20 层，再加「枪手大师」是反向 30 层。近战可用「狂怒」配四星「捣碎的」，上限 19 层，后者每层加 10% 伤害。',
          'Those four sources allow 20 stacks. Gunslinger Master adds another 10 for 30 in reverse. In melee, Furious plus Pounder’s allows 19 stacks. Pounder’s adds 10% damage per stack.',
        ),
      ],
      ['Guerrilla Expert', 'Guerrilla Master', 'Gunslinger Expert', 'Gunslinger Master'],
    );
    const impair = article(
      t('负面效果与成交专家', 'Impairments & Deal Sealer'),
      t('负面效果种类 ', 'Distinct impairments ') + v.impaired + ' / 5',
      [
        t(
          '「成交专家」按目标当前的致残、流血、燃烧、中毒、冰冻减速计数，每种伤害 +10%。同一类只算一次。失衡不计入。',
          'Deal Sealer grants 10% damage for each distinct impairment on the target. It counts crippling, bleeding, burning, poisoning and cryo slow once each. Stagger does not count.',
        ),
        t(
          '动力装甲装上四星「火车的」后，用「动力冲撞」撞到敌人可使其流血 5 秒。三星「燃烧」「剧毒」「冻结」可施加对应的持续伤害。冰冻伤害要触发减速才计入。',
          'With Choo-Choo’s on power armor, ramming an enemy with Pain Train inflicts bleeding for 5 seconds. Burning, Toxic and Frozen add damage over time. Cryo damage counts when it slows the enemy.',
        ),
        t(
          '两条腿致残，再加燃烧和中毒，算 3 种，伤害 +30%。火熄灭后剩下 2 种，伤害 +20%。在上方「战斗条件」里可以逐项试算。',
          'Two crippled legs plus burning and poison give three types and +30% damage. When the fire goes out, two remain for +20%. Try changing the target conditions above.',
        ),
      ],
      ['Deal Sealer', 'Blood Luster', 'Wound Salter', 'Bloody Mess'],
    );
    const more = article(
      t('连杀与子弹风暴', 'Kill streaks & Bullet Storm'),
      t('连杀 ', 'Kill streak ') +
        c.kills +
        '/10 · ' +
        t('子弹风暴 ', 'Bullet Storm ') +
        v.storm +
        '/' +
        v.maxStorm,
      [
        t(
          '你或队友刚伤害过的敌人死亡时，可获得连杀层数。上限 10 层，连续 30 秒没有新的击杀或助攻会清空。「肾上腺素」每层加 10% 伤害。',
          'A recent hit by you or a teammate can grant a kill streak stack when the enemy dies. The cap is 10. After 30 seconds without a kill or assist, all stacks expire. Adrenaline adds 10% damage per stack.',
        ),
        t(
          '「子弹风暴」每消耗 30 发弹药获得 1 层，上限 10 层。满级每层伤害 +9%。「大杀器降临」把上限提到 20 层，「子弹上膛」让换弹时保留一半层数。',
          'Bullet Storm gains one stack for every 30 rounds spent, up to 10 stacks. At max rank each gives +9% damage. Bringing the Big Guns raises the cap to 20. Lock and Load saves half the stacks on reload.',
        ),
      ],
      ['Adrenaline', 'Bullet Storm', 'Bringing the Big Guns', 'Lock and Load'],
    );
    const low = article(
      t('低血量与不屈不挠', 'Low health & Unyielding'),
      t('生命 ', 'HP ') + p.hp + '% · ' + t('不屈不挠 ', 'Unyielding ') + m.uny + ' × ' + m.step,
      [
        t(
          '修改顶部的「生命 %」。生命不高于 60%、40%、20% 时，每件「不屈不挠」分别给耐力之外的属性 +1、+2、+3。五件在 20% 时共加 15 点。卡槽点数不会跟着增加。',
          'Set HP % at the top. Each Unyielding piece grants +1, +2 or +3 to every stat except END at or below 60%, 40% or 20% HP. Five pieces give +15 at 20% HP. Perk capacity stays the same.',
        ),
        t(
          '「走运」要求生命低于 30%，穿动力装甲或超重时无法闪避。「辐无敌」按辐射量加力量。规划器假设缺失生命全部来自辐射。例如生命 40% 时，辐射为 600 RAD，力量 +5。',
          'Serendipity requires HP below 30%. Power armor and excess carry weight prevent evasion. For Radicool the planner assumes all missing HP is radiation. At 40% HP, 600 RAD grants +5 STR.',
        ),
      ],
      ['Barbarian', 'Nerd Rage!', 'Serendipity', 'Radicool'],
    );
    const links = [
      ['fallout-76-ghoul-within-release-notes', t('猛攻', 'Onslaught')],
      ['fallout-76-c-a-m-p-revamp-release-notes', t('卡片调整', 'Perk changes')],
      ['fallout-76-update-notes-october-21-2025', t('冰冻减速', 'Cryo slow')],
      ['fallout-76-the-backwoods-release-notes', t('内衣与词条', 'Underarmor & mods')],
      ['fallout-76-world-pets-release-notes', t('最新词条调整', 'Elemental mods')],
    ];
    return specialGuide(p, m, v) + ironcladGuide(p, m) +
      `<div class="pair guide">${limb + stagger + onslaught + impair + more + low}</div><div class="actions references">${t('官方更新说明', 'Official notes')} ${links.map(([slug, label]) => `<a href="https://fallout.bethesda.net/en-US/news/${slug}" target="_blank" rel="noreferrer">${label} ↗</a>`).join('')}</div>`;
  }
  function normal(p, m) {
    const chosen = Array.from(P.cards.values())
      .filter((c) => p.perks[c.id])
      .sort((a, b) => a.a - b.a);
    const selected = [...letters, '★']
      .map((l, i) => {
        const cells = chosen.filter((c) => (i === 7 ? c.g : !c.g && c.a === i));
        if (!cells.length) return '';
        return `<div class="chosen co${i}"><h3>${i === 7 ? t('传奇', 'Legendary') : attribute(i)}<small>${i === 7 ? m.slots + '/' + m.allowed : m.spent[i] + '/' + m.capacity[i]}</small></h3>
   ${cells
     .map(
       (c) => `<div class="row ${!P.available(p, c) || (!c.g && c.l > p.level) ? 'error' : ''}">
   ${button('inspect:' + c.id, text(c), 'pickname', '', '' + c.d[p.perks[c.id] - 1][zh ? 1 : 0])}
   ${button('lower:' + c.id, '−', 'tiny', '', t('降级', 'Rank down'))}<b>${p.perks[c.id]}</b>${button('higher:' + c.id, '+', 'tiny', '', t('升级', 'Rank up'))}
   ${button('drop:' + c.id, '', 'tiny', 'close', t('移除', 'Remove'))}</div>`,
     )
     .join('')}</div>`;
      })
      .join('');
    return `<div class="split"><div class="box lib">
 <div class="boxhead"> <div class="modes">${['normal', 'legend'].map((v, i) => button('mode:' + v, i ? t('传奇卡', 'Legendary') : t('普通卡', 'Perks'), v === mode ? 'on' : '')).join('')}</div>
 <div class="find">${icon('find')}<input id="search" type="search" value="${esc(search)}" placeholder="${t('中英文搜索卡名、效果', 'Find perks or effects in either language')}" aria-label="${t('搜索卡片', 'Search perks')}"></div></div>
 <div class="filters">${
   mode === 'normal'
     ? ['*', ...letters]
         .map((l, i) =>
           button(
             'filter:' + l,
             i ? l : t('全部', 'All'),
             'filter ' + (l === filter ? 'active ' : '') + 'co' + (i - 1),
           ),
         )
         .join('')
     : select(
         'slots',
         Array.from({ length: 7 }, (_, i) => [i, i || t('按等级', 'By level')]),
         p.slots,
         t('账号已解锁卡槽', 'Account slots'),
       )
 }
 <label><input type="checkbox" data-field="only" ${only ? 'checked' : ''}>${t('仅看可用', 'Available only')}</label><small id="count"></small></div>
 <div class="library" id="library"></div></div>
 <div class="side">${quick(m)}
 ${section(t('已装备', 'Equipped') + ' <small>' + chosen.length + '</small>', selected || `<div class="empty">${icon('gear')}<strong>${t('还没有装备卡片', 'No perks equipped')}</strong><p>${t('点卡片上的等级即可装备。再点同一级可移除。', 'Pick a rank on any card. Select it again to remove the perk.')}</p></div>`, chosen.length ? button('clear', t('清空卡片', 'Clear perks'), 'link') : '')}
 <textarea maxlength="3000" data-field="notes" aria-label="${t('方案笔记', 'Notes')}" placeholder="${t('写下方案笔记…', 'Build notes…')}">${esc(p.notes)}</textarea>
 </div></div>`;
  }
  const matches = (x, q) =>
    x.n
      .concat((x.d || []).flat())
      .join(' ')
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  function listCards(p, m = P.compute(p)) {
    const v = effects(p, m);
    const catalog = D.cards.filter(
      (c) =>
        c.g === (mode === 'legend') &&
        (c.g || filter === '*' || filter === letters[c.a]) &&
        (!only || (P.available(p, c) && (c.g || c.l <= p.level))) &&
        matches(c, search),
    );
    catalog.sort(
      (a, b) =>
        Number(!P.available(p, a)) - Number(!P.available(p, b)) ||
        a.a - b.a ||
        a.l - b.l ||
        a.n[0].localeCompare(b.n[0]),
    );
    $('count').textContent = catalog.length + t(' 张', ' cards');
    $('library').innerHTML =
      catalog
        .map((c) => {
          const r = p.perks[c.id] || 0;
          const desc = c.d[Math.max(0, r - 1)][zh ? 1 : 0];
          const note = !P.available(p, c) ? t('角色不符', 'Other form') : c.g ? '★' : 'Lv. ' + c.l;
          return `<article class="card co${c.g ? 7 : c.a} ${r ? 'picked' : ''} ${!P.available(p, c) ? 'off' : ''}" data-id="${c.id}">
    <button class="name" data-act="inspect:${c.id}"><b>${c.g ? '★' : letters[c.a]}</b><span>${text(c)}<small>${alt(c)}</small></span></button>
    <p>${esc(desc)}${resultLine(v.perk(c, r || 1))}</p><div class="ranks"><small class="${(!c.g && p.level < c.l) || !P.available(p, c) ? 'bad' : ''}">${note}</small>
    ${c.c.map((cost, i) => button('rank:' + c.id + ':' + (i + 1), i + 1 + '★' + (c.g ? '' : '<em> ' + cost + t('点', 'pt') + '</em>'), i + 1 === r ? 'on' : '', '', c.d[i][zh ? 1 : 0])).join('')}</div></article>`;
        })
        .join('') ||
      `<p class="hint">${t('没有匹配的卡片。试试清空搜索或切换类别。', 'No matches. Clear the search or try a different category.')}</p>`;
  }
  const armorName = (type) => type === 'A' ? t('普通护甲', 'Body armor') : t('动力装甲', 'Power armor');
  const weaponName = (i) => t('武器 ', 'Weapon ') + (Number(i) + 1);
  const slotName = (key) => key[0] === 'W' ? weaponName(key[1])
    : armorName(key[0]) + ' · ' + (parts()[+key[1]] || t('头盔', 'Helmet'));
  const packName = (id) => ({
    '': t('无改件', 'No mod'), chemist: t('药店', "Chemist’s"),
    grocer: t('食品店', "Grocer’s"), capacity: t('高容量', 'High capacity'),
  })[id];
  const modSlots = {
    unique: ['具名词条', 'Unique effect'],
    size: ['规格', 'Size'], material: ['材质', 'Material'], lining: ['内衬与配件', 'Lining & misc'],
    system: ['部件改装', 'Modification'], lamp: ['头灯', 'Headlamp'],
    receiver: ['机匣', 'Receiver'], barrel: ['枪管', 'Barrel'], stock: ['枪托 / 握把', 'Stock / grip'],
    mag: ['弹匣', 'Magazine'], muzzle: ['枪口', 'Muzzle'], sight: ['瞄具', 'Sight'],
    bolt: ['枪机', 'Bolt'], ammo: ['弹药', 'Ammo'], grip: ['握把', 'Grip'],
    blade: ['刀刃', 'Blade'], upgrade: ['升级', 'Upgrade'],
  };
  const modStats = {
    weight: ['重量', 'Weight'], apCost: ['单次 AP', 'AP cost'], mag: ['容量', 'Capacity'],
    consumption: ['耗弹', 'Ammo per shot'], shots: ['弹丸', 'Projectiles'], damageBonus: ['伤害加成', 'Damage bonus'],
    speed: ['攻速倍率', 'Speed ×'], crit: ['暴击倍率', 'Crit ×'], reload: ['装填倍率', 'Reload ×'],
    range: ['射程起点', 'Range start'], maxRange: ['射程终点', 'Range end'],
    reach: ['攻击距离', 'Reach'], delay: ['攻击间隔 (s)', 'Delay (s)'],
    ap: ['AP 上限', 'Max AP'], hp: ['HP 上限', 'Max HP'], carry: ['负重上限', 'Carry capacity'],
    regen: ['AP 恢复', 'AP regen'], blast: ['爆炸伤害', 'Blast damage taken'],
    unarmed: ['徒手伤害', 'Unarmed damage'], reflect: ['反弹近战伤害', 'Melee reflect'],
    chems: ['药效时间', 'Chem duration'], sprint: ['冲刺速度', 'Sprint speed'],
    powerCost: ['强力攻击消耗', 'Power attack cost'], scorched: ['对辐尸人伤害', 'Scorched damage'],
    sneak: ['暗处潜行', 'Shadow stealth'],
    penetration: ['穿甲', 'Armor penetration'], block: ['格挡', 'Block'],
    limb: ['肢体伤害', 'Limb damage'], limbResist: ['肢体抗性', 'Limb resist'],
    sprintCost: ['冲刺 AP 消耗', 'Sprint AP cost'], sprintDrain: ['冲刺消耗', 'Sprint drain'],
    sneakDmg: ['潜行伤害', 'Sneak damage'], thrown: ['投掷伤害', 'Thrown damage'],
    fall: ['坠落伤害', 'Fall damage'], meleePen: ['近战穿甲', 'Melee penetration'],
    brawl: ['徒手加成', 'Unarmed bonus'], fistEnergy: ['徒手能量伤害', 'Unarmed energy damage'],
    stability: ['稳定性', 'Stability'], jump: ['跳跃高度', 'Jump height'],
    scope: ['开镜稳定性', 'Scoped stability'], hip: ['腰射稳定性', 'Hip-fire stability'],
    quiet: ['消音', 'Noise reduction'], coreRate: ['核心消耗', 'Core drain'],
    addiction: ['成瘾几率', 'Addiction chance'], emergency: ['低血量时所受伤害', 'Damage taken at low HP'],
  };
  const statName = (k) => modStats[k] ? t(...modStats[k]) : k;
  const weightNames = () => t(['食物饮料', '药品', '武器', '实弹', '能量弹药'],
    ['Food & drink', 'Chems', 'Weapons', 'Ballistic', 'Energy ammo']);
  function pieceStats(piece, values = P.itemStats(piece)) {
    const item = P.items.get(piece.item);
    if (!item) return '';
    const base = (k) => P.atLevel(item.base[k] ?? 0, piece.level);
    const typed = resistNames().map((_, j) => values['r' + j] || 0);
    const lines = [];
    if (typed.some(Boolean)) lines.push((item.part ? t('抗性', 'Resist') : t('伤害', 'Damage')) +
      ' · ' + typed.map((n, j) => n ? resistNames()[j] + ' ' + num(n) : '').filter(Boolean).join(' / '));
    const installed = Object.keys(item.slots).map((slot) => P.attachments[piece.attachments[slot]]);
    const changed = new Set([...installed, ...piece.stars.map((id) => P.mods.get(id))]
      .flatMap((mod) => (mod?.fx || []).map(([k]) => k)));
    if (values.damageBonus) changed.add('damageBonus');
    for (const key of new Set(['apCost', 'mag', 'weight', ...changed])) {
      if (/^r\d$/.test(key) || key === 'weightMult' || !(key in values)) continue;
      const n = values[key];
      if (!n && !base(key)) continue;
      const fraction = ['chems', 'powerCost', 'damageBonus', 'sneak', 'block', 'fall', 'sprintCost',
        'meleePen', 'brawl', 'stability', 'jump', 'scope', 'hip', 'quiet', 'coreRate'].includes(key);
      let display = key in item.base ? num(n) : signed(n * (fraction ? 100 : 1));
      if (fraction || ['blast', 'sprint', 'reflect', 'scorched', 'penetration', 'limb', 'limbResist',
        'sprintDrain', 'sneakDmg', 'thrown', 'addiction', 'emergency'].includes(key)) display += '%';
      if (['range', 'maxRange'].includes(key) && base(key))
        display = signed((n / base(key) - 1) * 100) + '%';
      lines.push(statName(key) + ' ' + display);
    }
    return lines.join(' · ');
  }
  function equipmentSummary(p, m) {
    const g = m.equipment;
    const linked = p.form === 1 ? mealMods(m) : '';
    const main = p.gear[0];
    const additions = [
      special(g.stats),
      g.emergency ? t('紧急模式 · 所受伤害 −50%，移动速度 +25%', 'Emergency Protocols · Damage taken −50%, move speed +25%') : '',
    ].filter(Boolean).join(' · ');
    const values = [
      [t('负重加成', 'Carry bonus'), signed(g.carry)],
      [t('AP 加成', 'AP bonus'), signed(g.ap)],
      [t('HP 加成', 'HP bonus'), signed(g.hp)],
      [statName('regen'), signed(g.regen)],
    ];
    return `<div class="gear-totals">
      <div class="totals-title"><b>${armorName(p.armor)} · ${weaponName(p.primary)}</b>
        <span>${t('装备加成', 'Gear bonuses')}</span></div>
      ${values.map(([k, x]) => `<div><small>${k}</small><strong>${x}</strong></div>`).join('')}
      <div class="armor-res"><small>${t('护甲与内衬抗性', 'Armor & lining')}</small><b>${resist(g.res) || '0'}</b></div>
      ${main.item ? `<div class="weight-strip"><b>${gearName(main)}</b><span>${pieceStats(main, g.weapon)}</span></div>` : ''}
      ${linked ? `<div class="weight-strip"><b>${t('饮食词条', 'Meter effects')}</b>${linked}</div>` : ''}
      ${additions ? `<div class="weight-strip"><b>${t('生效改件', 'Active mods')}</b>${additions}</div>` : ''}
      <div class="weight-strip"><b>${t('随身减重', 'Weight reduction')}</b>
      ${weightNames().map((k, i) => `<span>${k} <b>${g.weights[i]}%</b></span>`).join('')}</div>
    </div>`;
  }
  const gearName = (piece) => text(P.attachments[piece.attachments.unique] || P.items.get(piece.item));
  const namedOptions = (item) => item.slots.unique || P.items.get(P.variants[item.id])?.slots.unique || [];
  function baseLabel(item) {
    const names = namedOptions(item).map((id) => text(P.attachments[id]));
    return names.length ? text(item) + ' · ' + names.join(' / ') : text(item);
  }
  function uniqueFor(key, piece, item) {
    const ids = namedOptions(item);
    if (!ids.length) return '';
    const current = piece.attachments.unique;
    const mod = P.attachments[current];
    const choices = ids.map((id) => [id, text(P.attachments[id])]);
    return `<div class="unique-effect">
      ${select('attachment:' + key + ':unique', [['', t('无', 'None')], ...choices], current || '', t(...modSlots.unique))}
      ${mod ? `<small><b>${alt(mod)}</b> · ${esc(mod.d[zh ? 1 : 0])}</small>` : ''}
    </div>`;
  }
  function attachmentsFor(key, piece, item) {
    const slots = Object.entries(modSlots).filter(([slot]) => slot !== 'unique' && item.slots[slot]);
    const controls = slots.map(([slot, labels]) => {
      const list = item.slots[slot].map((id) => [id, text(P.attachments[id])]);
      const id = piece.attachments[slot];
      const mod = P.attachments[id];
      const desc = mod?.fx.some(([k]) => k === 'emergency')
        ? t('生命不高于 20% 时，受到伤害 −50%，移动速度 +25%。', 'At 20% HP or less, damage taken drops 50% and move speed rises 25%.')
        : mod?.d?.[zh ? 1 : 0];
      return `<div>${select('attachment:' + key + ':' + slot,
        [['', t('未改装', 'Unmodified')], ...list], id || '', t(...labels))}
        ${desc ? `<small>${esc(desc)}</small>` : ''}</div>`;
    });
    if (!controls.length) return `<small>${t('此装备暂无可选改件。', 'No mods listed for this item.')}</small>`;
    const installed = slots.filter(([slot]) => piece.attachments[slot])
      .map(([slot]) => text(P.attachments[piece.attachments[slot]]));
    return `<details class="gear-mods" data-expand="${key}"><summary>${t('改件', 'Mods')} · ${installed.length}/${controls.length}
      <span>${installed.join(' / ') || t('选择改件', 'Select mods')}</span></summary>
      <div class="mod-fields">${controls.join('')}</div></details>`;
  }
  function gearPiece(p, key, v, weaponStats) {
    const { piece, kind, part, active } = P.slotFor(p, key);
    const item = P.items.get(piece.item);
    const label = slotName(key);
    const baseId = piece.attachments.unique ? P.baseType(piece.item) : piece.item;
    const choices = D.items.filter((x) => x.k === kind && x.part === part && (P.baseType(x.id) === x.id || x.id === baseId))
      .sort((a, b) => a.n[zh ? 1 : 0].localeCompare(b.n[zh ? 1 : 0], zh ? 'zh' : 'en'));
    const base = select('item:' + key, [['', t('选择装备', 'Select item')], ...choices.map((x) => [x.id, x.id === baseId ? text(x) : baseLabel(x)])],
      baseId, part ? parts()[part] || t('头盔', 'Helmet') : t('基础武器种类', 'Base weapon type'));
    const level = item ? select('levelOf:' + key, item.levels.map((n) => [n, n]), piece.level, t('等级', 'Level')) : '';
    const type = !part ? select('type:' + key, [['R', t('远程', 'Ranged')], ['M', t('近战', 'Melee')]], kind, t('类型', 'Type')) : '';
    const stars = piece.stars.map((id, i) => {
      const x = P.mods.get(id);
      return button('slot:' + key + ':' + i,
        `<small>${'★'.repeat(i + 1)}</small><b>${x ? text(x) : t('＋ 选择', '＋ Add')}</b>`,
        'slot ' + (x ? 'set' : ''), '', label + ' ' + (i + 1) + '★ ' + (x ? x.n[zh ? 1 : 0] + ' · ' + x.d[zh ? 1 : 0] : t('选择', 'Add')));
    });
    const details = piece.stars.filter(Boolean).map((id) => `<div>${modLabel(id, active ? v : null)}</div>`);
    return `<div class="piece" data-piece="${key}">
      <div class="gear-fields">${type}${base}${level}
      <input data-field="piece:${key}" value="${esc(piece.name)}" maxlength="80" aria-label="${label} ${t('自定义名', 'Nickname')}" placeholder="${t('自定义名', 'Nickname')}"></div>
      ${part === 6 ? '' : `<div class="stars">${stars.join('')}</div>`}
      ${item ? uniqueFor(key, piece, item) : ''}
      ${details.length ? `<details class="effect-list" data-expand="stars${key}"><summary>${t('词条效果', 'Effect details')}</summary>${details.join('')}</details>` : ''}
      ${item ? attachmentsFor(key, piece, item) + `<p class="piece-stats">${pieceStats(piece, weaponStats)}</p>` : ''}
    </div>`;
  }
  function gearPage(p, m, v) {
    const column = (key) => {
      const armor = typeof key === 'string', field = armor ? 'armor' : 'primary';
      const active = p[field] === key;
      const title = armor ? armorName(key) : weaponName(key);
      const caption = armor ? t('默认护甲', 'Default armor') : t('主武器', 'Primary');
      const radio = `<label class="gear-radio"><input name="${field}" type="radio" data-field="${field}" value="${key}" ${active ? 'checked' : ''}>${caption}</label>`;
      const pieces = armor ? [1, 2, 3, 4, 5].map((n) => gearPiece(p, key + n, v)).join('') :
        gearPiece(p, 'W' + key, v, active ? m.equipment.weapon : undefined);
      const extra = key === 'P' ? gearPiece(p, 'P6', v) : key === 'A'
        ? `<div class="piece pack">${select('backpack', P.packChoices.map((id, i) => [id, packName(id) + ['', t(' · 食物饮料 −90%', ' · Food & drink −90%'), t(' · 药品 −90%', ' · Chems −90%'), t(' · 负重 +60', ' · Capacity +60')][i]]), p.backpack, t('背包改件', 'Backpack mod'))}</div>` : '';
      return `<section class="gear-col ${active ? 'equipped' : ''}">
        <div class="gear-head"><h3>${title}</h3>${radio}</div>${pieces}${extra}
        ${armor ? `<div class="actions">${button('copyarmor:' + key, t('复制躯干传奇词条到四肢', 'Copy legendary chest effects to limbs'), 'mini', 'copy')}${button('cleararmor:' + key, t('清空本套词条', 'Clear set effects'), 'link')}</div>` : ''}
      </section>`;
    };
    return section(t('装备与词条', 'Gear & effects'),
      `<div class="gear-pad">${equipmentSummary(p, m)}
      <p class="hint">${t('两套护甲共用两把武器。只计算默认护甲和主武器。基础装备后列出可选的具名版本。具名词条独立于四个传奇星位。', 'Both armor sets share two weapons. Only the default armor and primary weapon count. Each base item lists its named variants. A unique effect leaves all four legendary slots free.')}</p>
      <div class="gear-columns">${column(0)}${column(1)}</div>
      <div class="gear-columns">${column('A')}${column('P')}</div>
      <p class="fine">${t('单件预览按装备等级、改件和具名词条的直接属性估算。主武器计入「贪食帮的」加成。触发和随机效果仅作说明。伤害未计入其他战斗加成、敌人抗性或特殊弹丸。穿动力装甲时，背包和内衣加成暂停。', "Item estimates use item level, mods and direct stat changes from unique effects. Triggered and random effects appear in descriptions only. Primary weapon damage includes Gourmand's and excludes other combat bonuses, enemy defenses and special projectiles. Power armor disables the backpack and underarmor.")}</p></div>`,
      button('cleargear', t('清空全部词条', 'Clear all effects'), 'mini')) + underarmor(p, m) + summary(p, m);
  }
  function summary(p, m) {
    return `<div class="summary">${[
      [t('不屈不挠', 'Unyielding'), m.uny + ' × ' + (m.uny ? num(m.gain / m.uny) : 0)],
      [t('幸运一击', 'Lucky Hit'), m.lucky ? '✓' : '–'],
      [t('超越极限', 'Limit-Breaking'), m.lb + ' / 5'],
      [t('暴击领悟', 'Critical Savvy'), m.rank + ' / 3'],
    ]
      .map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`)
      .join('')}${quick(m)}</div>`;
  }
  const mutationHelp = {
    'Adrenal Reaction': ['连杀时增加伤害，降低生命上限', 'More damage on a kill streak, lower max HP'],
    'Bird Bones': ['敏捷 +4，力量 −4，坠落更慢', 'AGI +4, STR −4, slower falls'],
    Carnivore: ['肉类食物增益翻倍', 'Double meat bonuses'],
    Herbivore: ['植物食物增益翻倍', 'Double plant bonuses'],
    Chameleon: ['无甲静止时可隐身', 'Invisibility while still and unarmored'],
    'Eagle Eyes': ['感知 +4，力量 −4，增加暴击伤害', 'PER +4, STR −4, higher critical damage'],
    'Egg Head': ['智力 +6，力量与耐力 −3', 'INT +6, STR and END −3'],
    'Electrically Charged': ['遭近战攻击时有几率放电', 'Chance to shock melee attackers'],
    Empath: ['降低队友所受伤害，自身承伤增加', 'Less damage to teammates, more to you'],
    Grounded: ['能量抗性提升，能量伤害降低', 'Energy resistance up, energy damage down'],
    'Healing Factor': ['脱战回血加快，药物效果减弱', 'Faster healing out of combat, weaker chems'],
    'Herd Mentality': ['组队全属性 +2，独行 −2', 'All stats +2 on a team, −2 solo'],
    Marsupial: ['跳得更高，负重 +20，智力 −4', 'Higher jumps, carry +20, INT −4'],
    'Plague Walker': ['疾病使周围敌人中毒', 'Diseases create a poison aura'],
    'Scaly Skin': ['增强防护，降低行动点上限', 'More protection, lower max AP'],
    'Speed Demon': ['提高移动与换弹速度', 'Faster movement and reloads'],
    Talons: ['空手攻击增强，敏捷 −4', 'Stronger unarmed attacks, AGI −4'],
    'Twisted Muscles': ['提高近战伤害，降低射击精度', 'Higher melee damage, lower accuracy'],
    'Unstable Isotope': ['遭近战攻击时可能释放辐射', 'May irradiate melee attackers'],
  };
  const fxName = (k) =>
    letters.includes(k)
      ? attribute(letters.indexOf(k))
      : {
          hp: t('生命', 'HP'),
          ap: t('行动点', 'AP'),
          regen: t('行动点恢复', 'AP regen'),
          carry: t('负重', 'Carry'),
          crit: t('暴击伤害', 'Crit damage'),
          xp: t('经验', 'XP'),
          rad: t('辐射抗性', 'Rad resist'),
          dr: t('伤害抗性', 'Damage resist'),
          energy: t('能量抗性', 'Energy resist'),
          poison: t('毒抗', 'Poison resist'),
          disease: t('疾病抗性', 'Disease resist'),
        }[k];
  const benefit = (k, v) =>
    fxName(k) + ' +' + num(v) + (['crit', 'xp', 'disease', 'regen'].includes(k) ? '%' : '');
  function foodList(p, m) {
    const { scale } = P.diet(p);
    const items = D.food
      .filter((x) => matches(x, foodQ) && (!foodType || foodType in x.fx))
      .sort(
        (a, b) =>
          Number(p.food.includes(b.id)) - Number(p.food.includes(a.id)) || a.n[0].localeCompare(b.n[0]),
      );
    return (
      items
        .map((f) => {
          const checked = p.food.includes(f.id);
          const factor = scale(f.k);
          return `<button data-act="food:${f.id}" class="option ${checked ? 'checked' : ''}"><b>${checked ? '✓ ' : '＋ '}${text(f)}</b><small>${alt(f)}</small>
    <span>${Object.entries(f.fx)
      .map(
        ([k, [v, d]]) =>
          `<span class="${checked && m.benefits[k]?.id !== f.id ? 'strike' : ''}">${benefit(k, v * factor)} · ${d}${t('分钟', 'm')}</span>`,
      )
      .join(' / ')}</span></button>`;
        })
        .join('') || t('无匹配项', 'No matches')
    );
  }
  const teamField = (p) =>
    select(
      'team',
      [
        [0, t('独行', 'Solo')],
        [1, t('已组队', 'On a team')],
        [2, t('有变异队友', 'With mutated teammate')],
      ],
      p.team,
      t('队伍', 'Team'),
    );
  function mealMods(m) {
    const g = m.equipment;
    return [
      g.overeaters && t('暴食者的', "Overeater's") + ' × ' + g.overeaters + ' · HP +' + num(g.overeaterHP),
      g.rejuvenators && t('返老还童', "Rejuvenator's") + ' × ' + g.rejuvenators + ' · +' + g.hpPerSecond + ' HP/s · +' + g.apPerSecond + ' AP/s',
      m.weaponMods[0] === "Gourmand's" && t('贪食帮的 · 伤害 +', "Gourmand's · Damage +") + g.gourmand + '%',
      g.drainReduction && t('暴食 · 饥饿与口渴增长速度 −', 'Glutton · Hunger and thirst drain −') + g.drainReduction + '%',
    ].filter(Boolean).join(' / ');
  }
  function mealDetails(p, m, v) {
    const s = m.meals;
    const vaccinated = m.vitals.rows.find((row) => row.key === 'Vaccinated');
    const lines = [
      diseaseText(m),
      vaccinated && t('接种疫苗 · 耐力 ', 'Vaccinated · END ') + num(m.total[2]) +
        t(' → 疾病抗性 +', ' → Disease resist +') + num(vaccinated.disease) + '%',
      s.rank && t('精神百倍', 'Rejuvenated') + ' ' + s.rank + '★ · ' + v.rejuvenated(s),
      mealMods(m),
      m.weaponMods[3] === 'Satiated' && t('饱足的 · ', 'Satiated · ') + v.mod(P.mods.get(p.gear[0].stars[3])),
      m.ranks['Slow Metabolizer'] && t('慢速代谢剂 · 进食补充量 +', 'Slow Metabolizer · Food restoration +') + m.ranks['Slow Metabolizer'] * 50 + '%',
      m.ranks.Dromedary && t('单峰骆驼 · 饮水补充量 +', 'Dromedary · Drink restoration +') + m.ranks.Dromedary * 50 + '%',
      m.ranks['Happy Camper'] && t('快乐露营者 · 营地内饥饿与口渴增长速度 −', 'Happy Camper · Hunger and thirst drain at camp −') + m.ranks['Happy Camper'] * 40 + '%',
    ];
    return lines.filter(Boolean).map((line) => `<div>${esc(line)}</div>`).join('');
  }
  function mealPanel(p, m, v) {
    if (p.form === 2) return `<p class="meal-ghoul">${t('尸鬼免疫疾病，没有饱食度和饮水度。切回人类会恢复原设置。', 'Ghouls are immune to disease and have no hunger or thirst meters. Switch back to human to restore your settings.')}</p>`;
    const meter = (key, label) => {
      const on = p.conditions[key + 'On'];
      return `<div class="meal-meter">
        <div class="meal-controls">
          <label><input type="checkbox" data-field="case:${key}On" ${on ? 'checked' : ''}>${label}</label>
          <label><input type="number" inputmode="numeric" min="0" max="100" step="1" aria-label="${label} %"
            data-field="case:${key}" value="${p.conditions[key]}" ${on ? '' : 'disabled'}>%</label>
        </div>
        <div class="meal-track"><i id="${key}-bar" style="width:${m.meals[key].value}%"></i></div>
        <b id="${key}-effect">${on ? v.meterText(m.meals, key) : t('已关闭', 'Off')}</b>
      </div>`;
    };
    return `<div class="meal-panel">
      <div class="meal-grid">${meter('fed', t('饱食度', 'Food'))}${meter('hydrated', t('饮水度', 'Water'))}</div>
      <div id="meal-details" aria-live="polite">${mealDetails(p, m, v)}</div>
      <p class="fine">${t('分别设置两项当前百分比。超过 80% 时获得全满加成。下方食物的持续效果另算。', 'Set each meter independently. Full bonuses apply above 80%. Timed food effects below stack separately.')}</p>
    </div>`;
  }
  function boosts(p, m, v) {
    const team = teamField(p);
    const muts = D.mutations
      .map((a) =>
        button(
          'mutation:' + a.id,
          `<b>${p.mutations.includes(a.id) ? '✓ ' : '＋ '}${text(a)}</b><small>${alt(a)}</small><span>${t(...mutationHelp[a.n[0]])}</span>`,
          'option ' + (p.mutations.includes(a.id) ? 'checked' : ''),
        ),
      )
      .join('');
    const activeFood = p.food
      .map((id) => button('food:' + id, text(P.foods.get(id)) + ' ×', 'chip'))
      .join('');
    const benefits = Object.entries(m.benefits)
      .map(([k, v]) => benefit(k, v.amount))
      .join(' · ');
    return `<div class="pair">${section(
      t('变异', 'Mutations') + ' <small>' + p.mutations.length + '</small>',
      `<div class="pad">
 <p class="hint">${t('说明列出基础效果。属性表会计入「经典怪人」「多多益善」和组队状态。', 'Base effects below. The stat table includes Class Freak, Strange in Numbers and team status.')}</p>
 <div class="choices">${muts}</div></div>`,
      team,
    )}
 ${section(
   t('食物和饮料', 'Food & drinks') + ' <small>' + p.food.length + '</small>',
   `<div class="pad">${mealPanel(p, m, v)}<p class="hint">${t('同类持续效果取最后选中的一项，划线表示未计入。特殊叠加和杂志加成可在属性页手动修正。', 'Last selected bonus per effect wins. Crossed-out values are excluded. Adjust for magazines or exceptions on the stats tab.')}</p>
 <div class="chips">${activeFood}</div><b class="buffs">${benefits}</b>
 <div class="filters"><input id="foodQ" type="search" placeholder="${t('中英文搜索食物', 'Search food')}" value="${esc(foodQ)}" aria-label="${t('搜索食物', 'Find food')}">
 ${select('foodType', [['', t('所有效果', 'All effects')], ...[...letters, 'xp', 'crit', 'hp', 'ap', 'regen', 'carry', 'rad', 'dr', 'energy', 'disease', 'poison'].map((k) => [k, fxName(k)])], foodType, '')}</div>
 <div class="choices" id="foodList">${foodList(p, m)}</div></div>`,
   button('clearfood', t('清空已选食物', 'Clear selected food'), 'link'),
 )}</div>`;
  }
  const sourceByName = new Map([...D.cards, ...D.mutations].map((entry) => [entry.n[0], entry]));
  function diseaseText(m) {
    const s = m.vitals;
    const env = m.equipment.environmentalDisease;
    return [
      t('疾病抗性 ', 'Disease resist ') + num(s.disease) + '%' + (s.rawDisease > 100
        ? t('（封顶前 ', ' (before cap ') + num(s.rawDisease) + '%' + t('）', ')') : ''),
      env && t('抗菌剂 · 仅环境疾病抗性 +', 'Antiseptic · Environmental disease resist only +') + env + '%',
    ].filter(Boolean).join(' · ');
  }
  function overview(p, m) {
    const s = m.vitals;
    return `<div class="vital-bar">
      <div class="hp-preview">
        <small>${t('HP 当前 / 上限', 'HP current / max')}</small>
        <strong>${num(s.current)} <span>/ ${num(s.hp)}</span></strong>
        <div class="hp-track"><i style="width:${p.hp}%"></i></div>
      </div>
      <div><small>${t('AP 上限', 'Max AP')}</small><strong>${num(s.ap)}</strong></div>
      <div><small>${t('辐射', 'Radiation')} · ${100 - p.hp}%</small><strong>${m.rads} <span>RAD</span></strong></div>
      <div class="resist-strip">${resistNames().map((label, i) =>
        `<div><small>${label}${t('抗性', ' RES')}</small><strong>${num(s.res[i])}</strong></div>`).join('')}
        <div><small>${t('疾病抗性', 'Disease RES')}</small><strong>${p.form === 2 ? t('免疫', 'Immune') : num(s.disease) + '%'}</strong></div>
      </div>
    </div>`;
  }
  function statBreakdown(p, m) {
    const names = { base: t('基础与总属性', 'Base & SPECIAL'), equipment: t('装备与内衬', 'Gear & lining'),
      fed: t('饱食度', 'Food meter'), hydrated: t('饮水度', 'Water meter'), ghoul: t('尸鬼', 'Ghoul'),
      food: t('食物和饮料', 'Food & drink') };
    const cells = (row) => [row.hp, row.ap, row.carry, ...row.res, row.disease];
    const cellText = (row, total = false) => cells(row).map((n, i) =>
      `<td>${!total && !n ? '·' : (total ? num(n) : signed(n)) + (i === 3 + row.res.length ? '%' : '')}</td>`).join('');
    const rows = m.vitals.rows.filter((row) => cells(row).some(Boolean));
    return section(t('生命、行动点与抗性', 'Health, AP & resistances'),
      `<div class="pad"><div class="scroll"><table class="vital-table">
        <thead><tr><th>${t('来源', 'Source')}</th><th>HP</th><th>AP</th><th>${t('额外负重', 'Extra carry')}</th>
        ${resistNames().map((label) => `<th>${label}</th>`).join('')}<th>${t('疾病抗性', 'Disease RES')}</th></tr></thead>
        <tbody>${rows.map((row) => `<tr><th>${names[row.key] || text(sourceByName.get(row.key))}</th>
          ${cellText(row)}</tr>`).join('')}
          <tr class="sum"><th>${t('合计', 'Total')}</th>${cellText(m.vitals, true)}</tr></tbody>
      </table></div>
      <p class="hint">${t('基础 HP = 245 + 耐力 × 5，基础 AP = 60 + 敏捷 × 10。两项都使用总属性。当前生命按上限的 ', 'Base HP = 245 + END × 5 and base AP = 60 + AGI × 10. Both use total SPECIAL. Current HP is ')}${p.hp}%${t(' 计算。', ' of maximum HP.')}</p>
      ${p.form === 1 ? `<p class="hint">${t('饮水度 · AP 恢复速度 +', 'Water meter · AP regen +')}${m.meals.hydrated.bonus}% · ${diseaseText(m)}<br>
        ${t('疾病抗性上限为 100%。耐力还会单独调整基础患病几率，当前倍率为 ', 'Disease resistance caps at 100%. END also scales base disease chance by ')}×${num(m.vitals.diseaseScale)}${t('。', '.')}</p>` : ''}
      <p class="fine">${t('铁甲衣只放大护甲本身和改件的抗性。额外负重不含基础负重、力量和背包本体。表中不含限时药物和套装特效。', 'Ironclad scales armor pieces and fitted mods. Extra carry excludes base capacity, STR and the backpack itself. Estimates exclude chems and set bonuses.')}</p></div>`);
  }
  function criticalPanel(p, m) {
    const weapon = p.gear[0], item = P.items.get(weapon.item);
    const title = [weaponName(p.primary), item && gearName(weapon), esc(weapon.name)].filter(Boolean).join(' · ');
    const third = P.mods.get(weapon.stars[2]);
    const demo = previewLucky && !m.lucky;
    const result = demo ? P.critical(true, m.rank, m.lb, m.total[6]) : m;
    const target = result.need == null ? t('暂无实测值', 'No data') : result.short
      ? t('还差 ', 'Need ') + num(result.short) + t(' 点运气', ' more Luck')
      : t('达到门槛', 'Target reached');
    const control = select('savvy', [0, 1, 2, 3].map((x) => [x, x ? x + '★' : t('未装备', 'Off')]),
      m.rank, t('暴击领悟', 'Critical Savvy'));
    const table = P.matrix[Number(m.lucky || demo)].map((row, rank) =>
      `<tr><th>${rank}</th>${row.map((v, j) => `<td class="${rank === m.rank && j === m.lb ? 'now' : v != null && v <= m.total[6] ? 'hit' : ''}">${v ?? '·'}</td>`).join('')}</tr>`
    ).join('');
    const status = m.lucky ? t('已计入主武器的幸运一击', 'Lucky Hit included from primary')
      : demo ? t('演示中 · 假设加幸运一击', 'Preview · With Lucky Hit')
      : t('主武器未装备幸运一击', 'No Lucky Hit on primary');
    return section(t('两枪一暴 · 所需运气', 'Luck for every other hit'),
      `<div class="pad critical-panel">
        <b>${t('主武器', 'Primary')} · ${title}</b>
        <div class="crit-source"><span>★★★ ${third ? text(third) : t('未选择', 'Empty')}</span>
          <b class="${demo ? 'demo' : ''}">${status}</b></div>
        <div class="actions">${control}</div>
        <div class="result${demo ? ' demo' : ''}"><strong>${num(m.total[6])} / ${result.need ?? '?'}</strong>${target}</div>
        ${demo ? `<p class="hint">${t('实际所需运气', 'Actual Luck target')} ${m.need ?? '?'} · ${t('演示只切换此表，不会替换三星词条。', 'Preview affects only this table. Your third star stays equipped.')}</p>` : ''}
        <p class="hint">${t('行是暴击领悟等级，列是超越极限件数。点号表示缺少实测值。', 'Rows show Critical Savvy ranks. Columns show Limit-Breaking pieces. Dots indicate missing data.')}</p>
        <div class="scroll"><table><thead><tr><th>★</th>${[0, 1, 2, 3, 4, 5].map((v) => `<th>${v}</th>`).join('')}</tr></thead><tbody>${table}</tbody></table></div>
        <p class="hint">${t('按连续命中计算。黄色为当前组合，绿色为已达到的门槛。', 'Assumes consecutive hits. Gold marks your combination and green marks reachable targets.')} <a href="${source}" target="_blank" rel="noreferrer">${t('社区实测表', 'Community tests')} ↗</a></p></div>`,
      m.lucky ? '' : button('previewlucky', demo ? t('结束演示', 'End preview') : t('假设加幸运一击', 'Preview Lucky Hit'), 'mini'));
  }
  function analysis(p, m) {
    const lines = [
      [t('基础点数', 'Base'), m.base],
      [t('传奇卡', 'Legendary'), m.legendary],
      [t('传奇词条', 'Legendary effects'), m.gear],
      [t('装备改件', 'Fitted mods'), m.equipment.stats],
      [t('内衣风格', 'Underarmor'), m.under],
      ...m.specialPerks.map(({ key, row }) => [text(sourceByName.get(key)), row]),
      [t('变异', 'Mutations'), m.mutation],
      [t('饱食与饮水', 'Food & water meters'), m.meals.special],
      [t('饮食', 'Food'), m.food],
    ];
    const body = lines
      .map(
        ([label, row], r) =>
          `<tr><th>${label}</th>${row.map((x) => `<td>${x ? (r ? signed(x) : x) : '·'}</td>`).join('')}</tr>`,
      )
      .join('');
    const grid = `<div class="pad"><div class="scroll"><table><thead><tr><th>SPECIAL</th>${letters.map((l, i) => `<th title="${attribute(i)}">${l}</th>`).join('')}</tr></thead><tbody>
 ${body}<tr><th>${t('其他修正', 'Other')}</th>${p.extra.map((v, i) => `<td>${input('extra:' + i, v, -99, 199, '<span class="sr">' + attribute(i) + '</span>')}</td>`).join('')}</tr>
 <tr class="sum"><th>${t('总属性', 'Total')}</th>${m.total.map((v) => `<td>${num(v)}</td>`).join('')}</tr></tbody></table></div>
 <p class="hint">${t('不屈不挠提升耐力以外的属性。仅基础点数与传奇属性卡提供卡槽点数，每项上限 15。其他修正可填营地、药物等尚未计入的净加成。', 'Unyielding affects all stats except END. Only base and legendary SPECIAL grant perk capacity, up to 15. Use Other for bonuses such as camp buffs and chems that are missing from this table.')}</p>
 <p class="hint">${t('这里估算七项属性和暴击门槛。特殊装备、服务器取整、非属性效果请以游戏为准。', 'Estimates cover SPECIAL and critical thresholds. Check item exceptions, rounding and other effects in game.')}</p></div>`;
    return summary(p, m) +
      `<div class="pair stats">${section(t('属性明细', 'SPECIAL breakdown'), grid)}${criticalPanel(p, m)}</div>` +
      statBreakdown(p, m) + equipmentSummary(p, m);
  }
  function comparison(p, m, v) {
    if (plans.length === 1)
      return (
        cardEffects(p, m) +
        section(
          t('方案对比', 'Compare builds'),
          `<div class="empty"><p>${t('复制当前方案再改卡，或读取另一份本地文件。', 'Duplicate this build to try changes or open another file.')}</p>${button('clone', t('复制当前方案', 'Duplicate this build'), 'primary', 'copy')}</div>`,
        )
      );
    if (compare === active || !plans[compare]) compare = active === 0 ? 1 : 0;
    const b = plans[compare],
      n = P.compute(b);
    const views = [v, effects(b, n)];
    const choices = plans.map((x, i) => [i, name(x, i)]).filter(([i]) => i !== active);
    const rows = [
      [t('等级', 'Level'), p.level, b.level],
      [t('角色', 'Form'), ...[p, b].map((x) => (x.form === 1 ? t('人类', 'Human') : t('尸鬼', 'Ghoul')))],
      [t('剩余点数', 'Remaining'), m.left, n.left],
      [t('传奇卡槽', 'Legendary slots'), m.slots, n.slots],
      [t('卡片币', 'Perk coins'), m.coins, n.coins],
      [t('生命 %', 'HP %'), p.hp, b.hp],
      [t('辐射', 'Radiation'), m.rads + ' RAD', n.rads + ' RAD'],
      [t('饱食度 / 饮水度', 'Food / water'), ...[m, n].map((x) => x.meals.fed.value + '% / ' + x.meals.hydrated.value + '%')],
      [t('饮水 · AP 恢复速度', 'Water · AP regen'), ...[m, n].map((x) => signed(x.meals.hydrated.bonus) + '%')],
      [t('疾病抗性', 'Disease resist'), ...[m, n].map((x) => num(x.vitals.disease) + '%')],
      [t('环境疾病抗性加成', 'Environmental disease bonus'), ...[m, n].map((x) => signed(x.equipment.environmentalDisease) + '%')],
      [t('当前 HP', 'Current HP'), ...[m, n].map((x) => num(x.vitals.current))],
      [t('HP 上限', 'Max HP'), ...[m, n].map((x) => num(x.vitals.hp))],
      [t('AP 上限', 'Max AP'), ...[m, n].map((x) => num(x.vitals.ap))],
      [t('额外负重', 'Extra carry'), ...[m, n].map((x) => signed(x.vitals.carry))],
      ...resistNames().map((key, i) => [key + t('抗性', ' resist'), ...[m, n].map((x) => num(x.vitals.res[i]))]),
      [
        t('防具', 'Armor'),
        ...[m, n].map((v, i) =>
          [p, b][i].armor === 'P'
            ? t('动力装甲', 'Power armor')
            : v.bare
              ? t('无甲', 'Unarmored')
              : t('普通护甲', 'Body armor'),
        ),
      ],
      [
        t('内衣风格', 'Underarmor'),
        ...[m, n].map((x) =>
          x.style ? text(x.style) + ' · ' + (special(x.under) || t('未生效', 'Inactive')) : '–',
        ),
      ],
      [
        t('内衬', 'Lining'),
        ...[m, n].map((x) =>
          x.style ? text(x.lining) + ' · ' + (resist(x.resist) || t('未生效', 'Inactive')) : '–',
        ),
      ],
      [
        t('猛攻', 'Onslaught'),
        ...views.map((v) => v.count + '/' + v.maxStacks + (v.reverse ? t(' 反向', ' reverse') : '')),
      ],
      [t('主武器', 'Primary'), ...[p, b].map((x) => weaponName(x.primary) + ' · ' + (x.gear[0].item ? gearName(x.gear[0]) : esc(x.gear[0].name)))],
      [t('装备抗性', 'Gear resistances'), ...[m, n].map((x) => resist(x.equipment.res) || '0')],
      ...['carry', 'ap', 'hp', 'regen'].map((k) => [t('装备 · ', 'Gear · ') + statName(k), ...[m, n].map((x) => signed(x.equipment[k]))]),
      ...weightNames().map((k, j) => [k + t('减重', ' weight reduction'), ...[m, n].map((x) => x.equipment.weights[j] + '%')]),
      [t('致残部位', 'Crippled limbs'), p.conditions.limbs, b.conditions.limbs],
      [t('负面效果', 'Impairments'), v.impaired, views[1].impaired],
      [t('主武器幸运一击', 'Lucky Hit on primary'), ...[m, n].map((x) => x.lucky ? '✓' : '–')],
      [t('暴击所需运气', 'Luck target'), m.need, n.need],
      [t('缺少运气', 'Luck shortfall'), m.short, n.short],
      ...letters.map((l, i) => [attribute(i), num(m.total[i]), num(n.total[i])]),
    ];
    const changes = [];

    for (const [k, db] of [
      ['mutations', P.mutations],
      ['food', P.foods],
    ])
      for (const id of new Set([...p[k], ...b[k]]))
        changes.push([text(db.get(id)), p[k].includes(id) ? '✓' : '–', b[k].includes(id) ? '✓' : '–']);
    changes.push([t('背包改件', 'Backpack mod'), packName(p.backpack), packName(b.backpack)]);
    for (const key of P.slotKeys) {
      const pair = [P.slotFor(p, key), P.slotFor(b, key)];
      const cells = pair.map(({piece}) => piece);
      const title = slotName(key);
      changes.push([title, ...pair.map(({kind, piece}) => [
        key[0] === 'W' ? (kind === 'R' ? t('远程', 'Ranged') : t('近战', 'Melee')) : '',
        piece.item ? text(P.items.get(piece.item)) + ' · Lv.' + piece.level : '',
        esc(piece.name),
      ].filter(Boolean).join(' / '))]);
      for (const [slot, labels] of Object.entries(modSlots)) {
        const ids = cells.map((piece) => piece.attachments[slot]);
        if (ids[0] !== ids[1])
          changes.push([title + ' · ' + t(...labels), ...ids.map((id) => id ? text(P.attachments[id]) : '–')]);
      }
      changes.push([title + t('预览', ' stats'), ...cells.map((piece, i) =>
        pieceStats(piece, pair[i].active && !pair[i].part ? [m, n][i].equipment.weapon : undefined))]);
      cells[0].stars.forEach((id, k) => changes.push([
        title + ' ' + (k + 1) + '★',
        ...[id, cells[1].stars[k]].map((x, i) => x ? modLabel(x, pair[i].active ? views[i] : null) : '–'),
      ]));
    }
    const table = (list) =>
      `<div class="scroll"><table><thead><tr><th></th><th>${name(p, active)}</th><th>${name(b, compare)}</th></tr></thead><tbody>${list.map(([l, x, y]) => `<tr><th>${l}</th><td>${x ?? '–'}</td><td class="${x !== y ? 'hit' : ''}">${y ?? '–'}</td></tr>`).join('')}</tbody></table></div>`;
    const diff = changes.filter(([, x, y]) => x !== y);
    return `<div class="pair compare">${section(t('属性对比', 'Build stats'), table(rows), select('compare', choices, compare, t('对比', 'Compare with')))}
 ${section(t('装备、变异和饮食差异', 'Gear, mutation & food changes'), diff.length ? table(diff) : `<p class="pad">${t('装备、变异和饮食相同。', 'Same gear, mutations and food.')}</p>`)}</div>${cardEffects(p, m, b, n)}`;
  }
  function ammoPage() {
    const choices = D.ammo.map((a) => [a.id, text(a)]);
    const rankSelect = (key, max, label) => select('ammo:' + key,
      Array.from({ length: max + 1 }, (_, i) => [i, i ? i + '★' : t('0 · 未装备', '0 · Off')]), ammo[key], label);
    const prices = Object.entries(D.materials).map(([key, m]) =>
      input('price:' + key, ammo.weights[key] ?? 1, 0, 9999, text(m), true)).join('');
    return section(t('弹药转换计算器', 'Ammo conversion calculator'),
      `<div class="pad">
        <div class="ammo-fields">
          ${select('ammo:source', [['auto', t('自动选择成本最低的弹药', 'Lowest material cost')], ...choices], ammo.source, t('卖给终端', 'Sell to converter'))}
          ${select('ammo:target', choices, ammo.target, t('目标弹药', 'Target ammo'))}
          ${input('ammo:amount', ammo.amount, 1, 1000000, t('目标数量', 'Quantity needed'), true)}
          ${rankSelect('smith', 2, t('弹药匠', 'Ammosmith'))}
          ${rankSelect('duper', 3, t('超级幸运儿', 'Super Duper'))}
          ${rankSelect('factory', 4, t('弹药工厂', 'Ammo Factory'))}
        </div>
        <div class="ammo-options">
          <label><input type="checkbox" data-field="ammo:whole" ${ammo.whole ? 'checked' : ''}>${t('制作次数向上取整', 'Round up workbench batches')}</label>
          <details${Object.values(ammo.weights).some((w) => w !== 1) ? ' open' : ''}>
            <summary>${t('材料相对价值', 'Material values')}</summary>
            <p class="hint">${t('每份材料默认计 1。把富余的材料设为 0，比较时就只计其他材料的成本。', 'Each unit counts as 1 by default. Set a plentiful material to 0 to exclude it from the cost comparison.')}</p>
            <div class="ammo-prices">${prices}</div>
          </details>
        </div>
      </div>`,
      `<small>${t('计算器独立于角色方案，设置不写入存档。', 'Calculator settings stay separate from saved builds.')}</small>`) +
      `<div id="ammo-results" aria-live="polite">${ammoResults()}</div>`;
  }
  function ammoResults() {
    const fmt = (n) => n.toLocaleString(zh ? 'zh-CN' : 'en-US', { maximumFractionDigits: 2 });
    const ranks = [0, 1, 2, 3, 4].map((factory) => P.ammoPlan({ ...ammo, factory }));
    const { direct, trade, spent, bought } = ranks[ammo.factory];
    const from = trade.item, to = direct.item;
    const balance = trade.earned - spent;
    const points = t(' 分', ' pts');
    const step = (label, value, note) => `<div><small>${label}</small><strong>${value}</strong><span>${note}</span></div>`;
    const flow = `<div class="ammo-flow">
      ${step(t('卖出', 'Sell') + ' · ' + text(from), fmt(trade.count), from.lot + ' → ' + from.sell + points)}
      ${step(t('获得积分', 'Points earned'), fmt(trade.earned), t('花费 ', 'Spend ') + fmt(spent) + points + t('，剩余 ', ', keep ') + fmt(balance))}
      ${step(t('买入', 'Buy') + ' · ' + text(to), fmt(bought), to.buy + points + ' → ' + to.lot)}
    </div>`;
    const craft = (plan, label) => `<div><h3>${label} · ${text(plan.item)}</h3>
      <strong>${fmt(plan.batches)} ${t('批', plan.batches === 1 ? 'batch' : 'batches')}</strong>
      <small>${t('平均每批产量', 'Average yield per batch')} · ${fmt(plan.yield)}</small>
      <div class="ammo-needs">${Object.entries(plan.item.materials).map(([k, n]) =>
        `<span>${text(D.materials[k])} × ${n}</span>`).join('')}</div></div>`;
    const recipe = `<div class="ammo-recipes">${craft(direct, t('直接制作', 'Craft directly'))}${craft(trade, t('先制作再兑换', 'Craft to sell'))}</div>`;
    const note = t('从零积分起算，终端按整组买卖。', 'The converter starts at zero points and trades whole lots.');
    const duper = ammo.duper ? t(`超级幸运儿按基础产量的 ${ammo.duper * 10}% 计入平均值，实际产量会波动。`,
      `Super Duper adds ${ammo.duper * 10}% of the base yield on average. Actual yields vary.`) : '';
    const quantities = ammo.whole ? t('按整批备料。', 'Materials cover whole batches.') :
      t('材料按平均产量折算，制作次数可以有小数。', 'Material estimates use average yields and allow fractional batches.');
    const keys = new Set([...Object.keys(direct.materials), ...Object.keys(trade.materials)]);
    const delta = (a, b) => {
      const diff = num(b - a);
      return `<td class="${diff < 0 ? 'ammo-save' : diff > 0 ? 'ammo-more' : ''}">${diff > 0 ? '+' : ''}${fmt(diff)}</td>`;
    };
    const costRow = (label, a, b, selected = false) =>
      `<tr${selected ? ' class="ammo-current" aria-current="true"' : ''}><th scope="row">${label}</th><td>${fmt(a)}</td><td>${fmt(b)}</td>${delta(a, b)}</tr>`;
    const heads = `<th>${t('直接制作', 'Direct')}</th><th>${t('终端兑换', 'Convert')}</th><th>${t('兑换多用 (+) / 节省 (−)', 'Extra (+) / saved (−)')}</th>`;
    const weighted = Object.values(ammo.weights).some((w) => w !== 1);
    const total = weighted ? t('相对成本', 'Weighted cost') : t('材料合计', 'Total units');
    const materials = section(ammo.whole ? t('整批备料', 'Whole-batch materials') : t('平均材料消耗', 'Average material use'),
      `<div class="scroll"><table><thead><tr><th>${t('材料', 'Material')}</th>${heads}</tr></thead>
      <tbody>${Array.from(keys, (k) => costRow(text(D.materials[k]), direct.materials[k] || 0, trade.materials[k] || 0)).join('')}</tbody>
      <tfoot>${costRow(total, direct.cost, trade.cost)}</tfoot></table></div>`);
    const comparison = section(t('弹药工厂 · ', 'Ammo Factory · ') + total,
      `<div class="scroll"><table><thead><tr><th>${t('等级', 'Rank')}</th>${heads}</tr></thead>
      <tbody>${ranks.map((r, i) => costRow(i + '★' + (ammo.source === 'auto' ? ' · ' + text(r.trade.item) : ''),
        r.direct.cost, r.trade.cost, i === ammo.factory)).join('')}</tbody></table></div>`);
    const savings = D.ammo.filter((a) => a.id !== ammo.source)
      .map((a) => P.ammoPlan({ ...ammo, target: a.id }))
      .filter((r) => r.trade.cost < r.direct.cost)
      .sort((a, b) => a.trade.cost / a.direct.cost - b.trade.cost / b.direct.cost);
    const alternatives = savings.length ? `<details class="ammo-deals box pad"${$('ammo-deals')?.open ? ' open' : ''} id="ammo-deals">
      <summary>${t('同样数量下，兑换更省的目标弹药', 'Cheaper to convert at this quantity')} (${savings.length})</summary>
      <div class="ammo-needs">${savings.map((r) => {
        const percent = fmt(100 * (1 - r.trade.cost / r.direct.cost));
        return `<span>${ammo.source === 'auto' ? text(r.trade.item) + ' → ' : ''}${text(r.direct.item)} <b>−${percent}%</b></span>`;
      }).join('')}</div></details>` : '';
    return flow + `<div class="pair ammo-tables">${materials}${comparison}</div>` + alternatives +
      section(t('工作台每批用料', 'Materials per workbench batch'), recipe + `<p class="pad ammo-note">${quantities} ${duper} ${note}</p>`);
  }
  function render(hpOnly = false) {
    const pages = [normal, gearPage, boosts, analysis, comparison, ammoPage, mechanics];
    const nav = `<nav>${tabs().map((x, i) => button('tab:' + i, x, i === tab ? 'current' : '')).join('')}</nav>`;
    const hash = tabHashes[tab] || '';
    if (location.protocol !== 'file:' && location.hash !== hash && (linkedTab() || !location.hash))
      history.replaceState(null, '', location.pathname + location.search + hash);
    if (tab === ammoTab) {
      header();
      previewLucky = false;
      $('app').innerHTML = `<div class="wrap ammo-page">${nav}${pages[tab]()}</div>`;
      return;
    }
    const p = val(),
      m = P.compute(p);
    const old = ['library', 'foodList'].map((id) => $(id)?.scrollTop || 0);
    const expanded = Array.from(document.querySelectorAll('[data-expand][open]'), (x) => x.dataset.expand);
    const wasOpen = $('conditions')?.open || false;
    if (tab !== 3 || m.lucky) previewLucky = false;
    if (hpOnly) $('dashboard').innerHTML = dashboard(p, m);
    else {
      header();
      $('app').innerHTML = `<div class="wrap">${toolbar(p, m)}<div id="stage"></div></div>`;
    }
    const v = effects(p, m);

    $('stage').innerHTML = `${warnings(p, m)}${health(p, m, v)}
 ${nav}
 ${tab === 2 ? '' : conditions(p, m, v)}
 ${pages[tab](p, m, v)}
 <div class="endline"><span>${t('保存文件包含当前全部 ', 'Save file includes all ')}${plans.length}${t(' 套方案。刷新前请先保存。', ' builds. Save before refreshing.')}</span>
 ${button('saveone', t('仅保存本方案', 'Save current only'), 'link', 'save')}</div>`;
    if ($('conditions')) $('conditions').open = wasOpen;
    for (const x of document.querySelectorAll('[data-expand]')) x.open = expanded.includes(x.dataset.expand);
    if (tab === 0) listCards(p, m);
    ['library', 'foodList'].forEach((id, i) => {
      if ($(id)) $(id).scrollTop = old[i];
    });
  }
  function popup(title, content) {
    const dialog = $('picker');
    dialog.innerHTML = `<div class="boxhead"><h2>${title}</h2>${button('cancel', '', 'mini', 'close', t('关闭', 'Close'))}</div>${content}`;
    dialog.showModal();
  }
  function inspect(id) {
    const c = P.cards.get(id);
    const preview = (r) => {
      const p = val(),
        candidate = { ...p, perks: { ...p.perks, [id]: r } };
      return resultLine(effects(candidate).perk(c, r));
    };
    const spec = PerkEffects.scaled[c.n[0]];
    const points = spec ? deckData.curves[spec[1]] : null;
    popup(
      text(c),
      `<div class="pad"><p>${alt(c)}　·　${attribute(c.a)}　·　${c.g ? t('传奇卡', 'Legendary') : 'Lv. ' + c.l}</p>
 ${c.d.map((pair, r) => button('rank:' + id + ':' + (r + 1), `<b>${'★'.repeat(r + 1)}　${c.g ? [0, 50, 150, 300][r] + t(' 卡片币', ' coins') : c.c[r] + t(' 点', ' pt')}</b><span>${esc(pair[zh ? 1 : 0])}</span>${preview(r + 1)}<small>${esc(pair[zh ? 0 : 1])}</small>`, 'option ' + (val().perks[id] === r + 1 ? 'checked' : ''))).join('')}
 ${points ? `<p class="fine">${estimate()}</p><div class="scroll"><table class="knots"><tbody><tr><th>${attribute(spec[0])}</th>${points.map(([x]) => `<td>${x}</td>`).join('')}</tr><tr><th>${t('基础效果', 'Base effect')}</th>${points.map(([x]) => `<td>${num(P.scaleValue(c.n[0], x))}${PerkEffects.scaleUnit(c.n[0], t)}</td>`).join('')}</tr></tbody></table></div>` : ''}</div>`,
    );
  }
  function pick(j, k) {
    const { piece, kind } = P.slotFor(val(), j);
    popup(
      slotName(j) + ' · ' + '★'.repeat(+k + 1),
      `<div class="pad"><div class="filters"><input type="search" autofocus id="modQ" placeholder="${t('中英文搜索词条', 'Search effects')}" aria-label="${t('搜索词条', 'Find effect')}">${button('choose:' + j + ':' + k + ':', t('清除', 'Clear'), 'mini')}</div><div class="choices" id="effects"></div></div>`,
    );
    const items = D.mods
      .filter((x) => x.k.includes(kind) && x.t === +k + 1)
      .sort((a, b) => a.n[0].localeCompare(b.n[0]));
    const refresh = () => {
      $('effects').innerHTML =
        items
          .filter((x) => matches(x, $('modQ').value))
          .map((x) =>
            button(
              'choose:' + j + ':' + k + ':' + x.id,
              `<b>${text(x)}</b><small>${alt(x)}</small><span>${esc(x.d[zh ? 1 : 0])}</span>`,
              'option ' + (x.id === piece.stars[k] ? 'checked' : ''),
            ),
          )
          .join('') || t('无匹配项', 'No matches');
    };
    $('modQ').oninput = refresh;
    refresh();
  }
  function download(single) {
    const p = val();
    const blob = new Blob([P.encode(single ? [p] : plans, single ? 0 : defaultBuild ? plans.indexOf(defaultBuild) : active)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const stem = single || plans.length === 1 ? p.name.trim() || 'build' : 'builds';
    a.download = 'fallout76-' + stem.replace(/[^\p{L}\p{N}_-]/gu, '_') + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 15000);
    if (!single || plans.length === 1) dirty = false;
    msg(t('已请求下载，请在浏览器中确认文件。', 'Download requested. Check your browser for the file.'));
  }
  async function load() {
    const files = Array.from($('files').files);
    $('files').value = '';
    if (!files.length) return;
    try {
      if (files.length > 50 || files.some((f) => f.size > 3000000)) throw Error();
      const batch = [];
      let idx = 0,
        other = false;
      for (const file of files) {
        const data = P.decode(await file.text());
        if (!batch.length) idx = data.active;
        other ||= data.game !== D.version;
        batch.push(...data.plans);
        if (batch.length > 50) throw Error();
      }
      const fresh = plans.length === 1 && JSON.stringify(plans[0]) === JSON.stringify(P.empty());
      if (batch.length + (fresh ? 0 : plans.length) > 50)
        return msg(t('最多同时打开 50 套方案。', 'Open up to 50 builds at once.'));
      if (fresh) plans = [];
      active = plans.length + idx;
      plans.push(...batch);
      if (fresh && batch.length > 1) defaultBuild = plans[active];
      compare = 0;
      dirty ||= files.length > 1;
      search = '';
      mode = 'normal';
      filter = '*';
      tab = 0;
      only = false;
      render();
      msg(
        other
          ? t('版本不同，请核对卡片效果。', 'Game versions differ. Check perk effects.')
          : t('已读取 ', 'Loaded ') + batch.length + t(' 套方案', ' builds'),
      );
    } catch {
      msg(
        t(
          '无法读取。请选择兼容的方案 JSON 文件，原方案保持不变。',
          'Could not load this build JSON. Your builds are unchanged.',
        ),
      );
    }
  }
  function rank(id, r) {
    const p = val(),
      c = P.cards.get(id);
    if (r <= 0) {
      delete p.perks[id];
      return true;
    }
    if (r > c.c.length) return false;
    if (!P.available(p, c)) {
      msg(t('这张卡仅适用于另一种角色。', 'This perk requires the other character type.'));
      return false;
    }
    if (c.g && !p.perks[id] && P.compute(p).slots >= 6) {
      msg(t('最多装备六张传奇卡。', 'Up to six legendary perks.'));
      return false;
    }
    p.perks[id] = r;
    return true;
  }
  function ask(cn, en) {
    return window.confirm(t(cn, en));
  }
  document.addEventListener('click', (event) => {
    const el = event.target.closest('button[data-act]');
    if (!el) return;
    const [act, k, b, v] = el.dataset.act.split(':'),
      p = val();
    const editing = () => {
      dirty = true;
      render();
    };
    if (act === 'scale' || act === 'scalestat') {
      if (act === 'scale') scaleKey = k;
      else if (P.specialScales[scaleKey][0] !== +k) {
        const keys = Object.keys(P.specialScales).filter((key) => P.specialScales[key][0] === +k);
        scaleKey = +k === 2 ? 'LifeGiver' : keys.find((key) => p.perks[scaleCard(key)?.id]) || keys[0];
      }
      render();
      document.querySelector(`[data-act="${el.dataset.act}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (act === 'previewlucky') {
      previewLucky = !previewLucky;
      render();
      document.querySelector('[data-act="previewlucky"]')?.focus({ preventScroll: true });
      return;
    }
    if (['new', 'clone', 'remove'].includes(act)) previewLucky = false;
    if (act === 'save' || act === 'saveone') return download(act === 'saveone');
    if (act === 'open') return $('files').click();
    if (act === 'cancel') return $('picker').close();
    if (act === 'slot') return pick(k, b);
    if (act === 'inspect') return inspect(k);
    if (act === 'language') {
      zh = !zh;
      if (langQuery && location.protocol !== 'file:') {
        const u = new URL(location.href);
        u.searchParams.set('lang', zh ? 'zh' : 'en');
        history.replaceState(null, '', u);
      }
      try {
        localStorage.setItem('fo76-language', zh ? 'zh' : 'en');
      } catch {}
    } else if (act === 'tab') tab = +k;
    else if (['jump', 'filter', 'mode'].includes(act)) {
      if (act === 'mode') {
        mode = k;
        filter = '*';
      } else {
        filter = act === 'jump' ? letters[k] : k;
        mode = 'normal';
      }
      tab = 0;
      search = '';
      if ($('library')) $('library').scrollTop = 0;
    } else {
      if (['new', 'clone'].includes(act)) {
        if (plans.length >= 50) return msg(t('最多 50 套方案', 'Up to 50 builds'));
        const q = act === 'new' ? P.empty() : structuredClone(p);
        if (act === 'clone')
          q.name = (p.name.trim() || t('方案 ', 'Build ') + (active + 1)).slice(0, 60) + t(' 副本', ' copy');
        else tab = 0;
        compare = active;
        active = plans.push(q) - 1;
        search = '';
        filter = '*';
        mode = 'normal';
        only = false;
      } else if (act === 'remove') {
        if (!ask('删除当前方案？', 'Delete this build?')) return;
        if (defaultBuild === p) defaultBuild = null;
        plans.splice(active, 1);
        if (!plans.length) plans.push(P.empty());
        active = Math.max(0, active - 1);
      } else if (act === 'plus' || act === 'minus') {
        const m = P.compute(p);
        if (act === 'minus' && p.auto && m.spent[k] - m.legendary[k] >= m.base[k])
          return msg(
            t('先降低卡片等级，或关闭按卡自动加点。', 'Reduce a perk rank or turn off auto-allocation.'),
          );
        p.base[k] = Math.max(1, Math.min(15, m.base[k] + (act === 'plus' ? 1 : -1)));
      } else if (['drop', 'rank', 'higher', 'lower'].includes(act)) {
        const cur = p.perks[k] || 0;
        const r =
          act === 'drop' ? 0 : act === 'higher' ? cur + 1 : act === 'lower' ? cur - 1 : cur === +b ? 0 : +b;
        if (!rank(k, r)) return;
        $('picker').close();
      } else if (act === 'choose') {
        P.slotFor(p, k).piece.stars[b] = v;
        $('picker').close();
      } else if (act === 'copyarmor' || act === 'cleararmor') {
        const set = [1, 2, 3, 4, 5].map((j) => P.slotFor(p, k + j).piece);
        if (act === 'cleararmor') {
          if (!ask('清空这套护甲的词条？', 'Clear effects for this armor set?')) return;
          if (k === 'P') set.push(p.helmet);
          set.forEach(P.clearEffects);
        } else {
          if (set.slice(1).some((x) => x.stars.some(Boolean)) &&
              !ask('覆盖四肢的传奇词条？', 'Replace all legendary effects on limbs?')) return;
          for (const piece of set.slice(1)) piece.stars = [...set[0].stars];
        }
      } else if (act === 'cleargear') {
        if (!ask('清空所有传奇和具名词条？还原基础武器时会移除不兼容的改件。', 'Clear all legendary and unique effects? Reverting to a base weapon removes incompatible mods.')) return;
        [...p.gear, ...p.reserve, p.helmet].forEach(P.clearEffects);
      } else if (act === 'clear') {
        if (!ask('移除所有普通卡和传奇卡？', 'Remove all normal and legendary perks?')) return;
        p.perks = {};
      } else if (act === 'mutation' || act === 'food') {
        const list = act === 'food' ? p.food : p.mutations;
        if (list.includes(k)) list.splice(list.indexOf(k), 1);
        else {
          list.push(k);
          if (P.conflicts(p)) {
            list.pop();
            return msg(t('食草动物与食肉动物只能选择一种。', 'Choose either Herbivore or Carnivore.'));
          }
        }
      } else if (act === 'clearfood') p.food = [];
      else return;
      editing();
      if (['new', 'clone'].includes(act)) document.querySelector('.title').select();
      else if (el.isConnected === false && !$('picker').open)
        document.querySelector('[data-act="' + el.dataset.act + '"]')?.focus({ preventScroll: true });
      return;
    }
    render();
  });
  document.addEventListener('input', (e) => {
    const x = e.target,
      p = val();
    if (x.closest('.ammo-page') && x.dataset.field) {
      const [group, key] = x.dataset.field.split(':');
      const invalid = document.querySelector('.ammo-page input[type=number]:invalid');
      if (x.validity.valid) {
        if (group === 'price') ammo.weights[key] = x.valueAsNumber;
        else if (key === 'whole') ammo.whole = x.checked;
        else if (key === 'source' || key === 'target') {
          const other = key === 'source' ? 'target' : 'source';
          if (x.value === ammo[other]) {
            ammo[other] = ammo[key];
            document.querySelector('[data-field="ammo:' + other + '"]').value = ammo[other];
          }
          ammo[key] = x.value;
        } else ammo[key] = Number(x.value);
      }
      $('ammo-results').innerHTML = invalid
        ? `<p class="alert" role="alert">${esc(invalid.labels[0].textContent)} · ${t('请输入范围内的整数', 'Enter a whole number in range')} (${invalid.min}–${invalid.max})</p>`
        : ammoResults();
      return;
    }
    if (x.dataset.field === 'hp' && x.validity.valid && x.value !== '') {
      p.hp = Number(x.value);
      dirty = true;
      render(true);
      return;
    }
    if (x.matches('.meal-meter input[type="number"]') && x.validity.valid && x.value !== '') {
      const key = x.dataset.field.split(':')[1];
      p.conditions[key] = x.valueAsNumber;
      dirty = true;
      const m = P.compute(p), v = effects(p, m);
      $('dashboard').innerHTML = dashboard(p, m);
      $(key + '-bar').style.width = m.meals[key].value + '%';
      $(key + '-effect').textContent = v.meterText(m.meals, key);
      $('meal-details').innerHTML = mealDetails(p, m, v);
      return;
    }
    if (x.id === 'search') {
      search = x.value;
      listCards(p);
      $('library').scrollTop = 0;
    }
    if (x.id === 'foodQ') {
      foodQ = x.value;
      $('foodList').innerHTML = foodList(p, P.compute(p));
      $('foodList').scrollTop = 0;
    }
    if (!x.dataset.field) return;
    const [k, j] = x.dataset.field.split(':');
    if (k === 'name' || k === 'notes') {
      p[k] = x.value;
      dirty = true;
      if (k === 'name' && tab === 4)
        document
          .querySelectorAll('.compare thead th:nth-child(2)')
          .forEach((th) => (th.textContent = p.name.trim() || t('方案 ', 'Build ') + (active + 1)));
    }
    if (k === 'piece') {
      P.slotFor(p, j).piece.name = x.value;
      dirty = true;
    }
  });
  document.addEventListener('change', (e) => {
    const x = e.target,
      p = val();
    if (x.id === 'files') return void load();
    if (!x.dataset.field || x.closest('.ammo-page')) return;
    const [k, j] = x.dataset.field.split(':');
    if (['name', 'piece', 'notes'].includes(k)) {
      if (k === 'piece' && p.conditions.unarmored) render();
      if (k === 'name' && plans.length > 1) {
        const s = document.querySelector('[data-field=plan]');
        s.options[active].text = p.name.trim() || t('方案 ', 'Build ') + (active + 1);
      }
      return;
    }
    const number =
      x.type === 'number'
        ? Math.min(+x.max, Math.max(+x.min, Math.trunc(Number(x.value) || 0)))
        : Number(x.value);
    if (k === 'hp' && number === p.hp) {
      x.value = p.hp;
      return;
    }
    if (k === 'case' && x.type === 'number' && x.closest('.meal-meter') && number === p.conditions[j]) {
      x.value = number;
      return;
    }
    if (k === 'plan') {
      previewLucky = false;
      compare = active;
      active = number;
    } else if (k === 'compare') compare = number;
    else if (k === 'only') only = x.checked;
    else if (k === 'foodType') foodType = x.value;
    else {
      if (k === 'savvy') rank(P.savvy, number);
      else if (k === 'case') {
        p.conditions[j] = x.type === 'checkbox' ? Number(x.checked) : number;
        if (j === 'unarmored' && x.checked) p.conditions.matched = 0;
        if (j === 'teammates' && number === 0) {
          p.conditions.ghoul = 0;
          if (p.team === 2) p.team = 1;
        }
        if (j === 'ghoul' && x.checked && !p.conditions.teammates) p.conditions.teammates = 1;
      } else if (k === 'team') {
        p.team = number;
        if (number === 2 && !p.conditions.teammates) p.conditions.teammates = 1;
      } else if (k === 'startup') defaultBuild = plans[number] || null;
      else if (['style', 'lining', 'backpack'].includes(k)) p[k] = x.value;
      else if (k === 'armor' || k === 'primary') P.equip(p, k, k === 'armor' ? x.value : number);
      else if (['item', 'type', 'levelOf', 'attachment'].includes(k)) {
        const { piece, active: equipped, kind } = P.slotFor(p, j);
        if (k === 'levelOf') piece.level = number;
        else if (k === 'attachment') {
          const slot = x.dataset.field.split(':')[2];
          if (slot === 'unique') {
            const next = P.withUnique(piece, x.value);
            if (Object.keys(piece.attachments).some((s) => s !== 'unique' && !next.attachments[s]) &&
                !ask('切换具名版本会移除不兼容的改件。继续？', 'Switch variants and remove incompatible mods?')) {
              x.value = piece.attachments.unique || '';
              return;
            }
            Object.assign(piece, next);
          } else if (x.value) piece.attachments[slot] = x.value;
          else delete piece.attachments[slot];
        } else {
          const switching = k === 'type';
          const incompatible = (id) => switching && id && !P.mods.get(id).k.includes(x.value);
          if ((Object.keys(piece.attachments).length || switching && (piece.item || piece.stars.some(incompatible))) &&
              !ask('切换会清除此部位的改件、具名词条和不兼容的传奇词条。继续？', 'Switch and clear this item’s mods, unique effect and incompatible legendary effects?')) {
            x.value = switching ? kind : piece.attachments.unique ? P.baseType(piece.item) : piece.item;
            return;
          }
          if (switching) {
            piece.stars = piece.stars.map((id) => incompatible(id) ? '' : id);
            p[equipped ? 'weapon' : 'secondary'] = x.value;
          }
          P.setItem(piece, switching ? '' : x.value);
        }
      } else if (k === 'extra') p.extra[j] = number;
      else if (k === 'auto') {
        if (!x.checked) p.base = P.compute(p).base;
        p.auto = x.checked;
      } else p[k] = number;
      dirty = true;
    }
    render();
    if (k === 'item' && x.value) {
      const details = document.querySelector('[data-expand="' + j + '"]');
      if (details) details.open = true;
    }
    if (x.tagName === 'SELECT' || x.type === 'radio') {
      const controls = document.querySelectorAll('[data-field="' + x.dataset.field + '"]');
      for (const el of controls) if (el.value === x.value) el.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', () => {
    if (!linkedTab() && !tabHashes[tab]) return;
    tab = linkedTab();
    render();
  });
  window.addEventListener('beforeunload', (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  render();
})();
