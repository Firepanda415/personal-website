globalThis.PerkEffects = (() => {
  'use strict';
  // X and Y come from Startup.ba2 CurveTables. Clamp to the end points and interpolate before display rounding.
  function curve(key, x) {
    return Planner.interpolate(deckData.curves[key], x);
  }
  const n = (x) => Number(x.toFixed(2));
  const attributes = ['STR', 'PER', 'END', 'CHA', 'INT', 'AGI', 'LCK'];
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
    'Spiritual Healer': [3, 'spiritualhealerselfbonus', '生命恢复速率', 'HP regen'],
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
  const onslaught = {
    'Gunslinger Expert': 3,
    'Gunslinger Master': 10,
    'Guerrilla Expert': 3,
    'Guerrilla Master': 5,
  };
  function view(p, m, t) {
    const c = {
        ...p.conditions,
        apCost: p.conditions.apCost || n(m.equipment.weapon.apCost || 0),
        projectiles: p.conditions.projectiles || m.equipment.weapon.shots || 1,
        dr: p.conditions.dr || n(m.equipment.res[0]),
      },
      pa = p.armor === 'P',
      ranged = p.weapon === 'R',
      weapon = m.weaponMods;
    const maxStacks =
      (weapon.includes('Furious') ? 9 : 0) +
      (weapon.includes("Pounder's") ? 10 : 0) +
      (ranged
        ? Object.entries(onslaught).reduce((sum, [key, value]) => sum + (m.ranks[key] ? value : 0), 0)
        : 0);
    const count = Math.min(maxStacks, c.stacks),
      reverse = !!(ranged && m.ranks['Gunslinger Master']);
    const maxStorm = m.ranks['Bullet Storm'] && ranged ? (m.ranks['Bringing the Big Guns'] ? 20 : 10) : 0;
    const storm = Math.min(c.storm, maxStorm);
    const impaired = Number(!!c.limbs) + c.fire + c.bleed + c.poison + c.frost;
    const stack = (v, cap) => t('层数 ', 'Stacks ') + v + '/' + cap;
    const stacks = stack(count, maxStacks),
      ammo = stack(storm, maxStorm);
    const damage = (x) => t('伤害 +', 'Damage +') + n(x) + '%';
    const off = (x) => t('未生效 · ', 'Inactive · ') + x;
    const needPA = t('需要动力装甲', 'Requires power armor'),
      noPA = t('穿着动力装甲', 'In power armor');
    const team = t('需要组队', 'Requires a team'),
      melee = t('需要近战武器', 'Requires melee'),
      range = t('需要远程武器', 'Requires ranged');
    const healthy = t('患病中', 'Diseased'),
      over = t('已超重', 'Overencumbered'),
      noLimb = t('目标未致残', 'No crippled limb');
    const limbText = t('致残部位 ', 'Crippled limbs ') + c.limbs;
    const hp = t('生命 ', 'HP ') + p.hp + '%';
    const stat = (i) =>
      t(['力量', '感知', '耐力', '魅力', '智力', '敏捷', '运气'][i], attributes[i]) + ' ' + n(m.total[i]);
    const calc = (key, i) => curve(key, m.total[i]);
    const perk = (card, r) => {
      const key = card.n[0];
      if (
        pa &&
        ['Serendipity', 'Evasive', 'Hyper Reflexes', 'Thick Skin', 'Moving Target', 'Marathoner'].includes(
          key,
        )
      )
        return off(noPA);
      if (
        !pa &&
        ['Power Sprinter', 'Power Armor Reboot', 'Electric Absorption', 'Pain Train', 'Full Charge'].includes(
          key,
        )
      )
        return off(needPA);
      if (
        !p.team &&
        [
          'Spiritual Healer',
          'Inspirational',
          'Bodyguards',
          'Magnetic Personality',
          'Taking One For The Team',
          'Team Medic',
          'Friendly Fire',
          'Anti-Epidemic',
          'Philanthropist',
        ].includes(key)
      )
        return off(team);
      if (key === 'Serendipity' && p.hp >= 30) return off(hp + t('，需低于 30%', ', requires <30%'));
      if (c.encumbered && ['Serendipity', 'Evasive', "Packin' Light"].includes(key)) return off(over);
      if (c.diseased && ['Thirst Quencher', 'Iron Stomach', 'Natural Resistance'].includes(key))
        return off(healthy);
      if (c.encumbered && key === 'Moving Target') return off(over);
      if (key === 'Lucky Break' && (pa || m.bare)) return off(t('需要普通护甲', 'Requires body armor'));
      if (key === 'Feral Presence' || key === 'Feral Rage')
        return c.feral ? t('狂尸化中', 'Feral') : off(t('需要狂尸化', 'Requires feral state'));
      if (
        ['Glowing One', 'Brick Wall', 'Glowing Criticals', 'Hyper Reflexes', 'Jaguar Speed'].includes(key) &&
        !c.highGlow
      )
        return off(t('需要高荧光值', 'Requires high Glow'));
      if (scaled[key]) {
        const [i, source, zh, en, unit = '', mult = 1] = scaled[key];
        let v = calc(source, i) * mult,
          from = stat(i);
        if (key === 'Barbarian' && m.bare) {
          v *= 2;
          from += t(' · 无甲 ×2', ' · Unarmored ×2');
        }
        if (key === 'Bodyguards') {
          v *= m.teammates;
          from += t(' · 队友 ×', ' · Teammates ×') + m.teammates;
        }
        if (key === 'Lead Belly') v = Math.min(v, 100);
        if (key === 'Serendipity') from = hp + ' · ' + from;
        const value = unit === '×' ? ' ×' + n(v) : (key === 'Four Leaf Clover' ? ' ' : ' +') + n(v) + unit;
        return from + ' → ' + t(zh, en) + value;
      }
      if (onslaught[key]) {
        if (!ranged) return off(range);
        const cap = maxStacks + (m.ranks[key] ? 0 : onslaught[key]),
          s = Math.min(cap, c.stacks);
        const prefix = stack(s, cap) + ' · ';
        if (key === 'Guerrilla Master')
          return prefix + (c.close ? damage(5 * s) : off(t('需要近距离', 'Requires close range')));
        if (key === 'Guerrilla Expert') return prefix + t('换弹速度 +', 'Reload speed +') + s + '%';
        if (key === 'Gunslinger Expert') return prefix + t('弱点伤害 +', 'Weak point damage +') + s + '%';
        return prefix + t('反向猛攻', 'Reverse Onslaught');
      }
      if (
        !ranged &&
        [
          'Easy Target',
          'Shotgun Champ',
          'Guerrilla',
          'Gunslinger',
          'Bullet Storm',
          'Lock and Load',
          'Bear Arms',
          'Bringing the Big Guns',
          'Love the Spread',
          'Skeet Shooter',
          'Crack Shot',
          'Enforcer',
          'Modern Renegade',
          'Ground Pounder',
          'One Gun Army',
          'Stabilized',
          'Bullet Shield',
          'Bow Before Me',
        ].includes(key)
      )
        return off(range);
      if (ranged && ['Slugger', 'Natural Stance', 'Bone shatterer', 'Knee-Capper'].includes(key))
        return off(melee);
      if (c.gun !== 0) {
        if (
          c.gun !== 1 &&
          ['Enforcer', 'Modern Renegade', 'Skeet Shooter', 'Crack Shot', 'Ground Pounder'].includes(key)
        )
          return off(t('需要小型枪械', 'Requires small guns'));
        if (c.gun !== 2 && ['One Gun Army', 'Stabilized', 'Bullet Shield'].includes(key))
          return off(t('需要重型枪械', 'Requires a heavy gun'));
        if (c.gun !== 3 && key === 'Bow Before Me') return off(t('需要弓或弩', 'Requires a bow or crossbow'));
      }
      switch (key) {
        case 'Junk Shield':
          return (
            stat(6) +
            t(' · 垃圾 ', ' · Junk ') +
            c.junk +
            ' → ' +
            t('伤害和能量抗性各 +', 'DR & ER +') +
            n(c.junk ? curve('junkshielddrbonus', c.junk) * calc('junkshieldscalebonus', 6) : 0)
          );
        case 'Lone Wanderer':
          return p.team
            ? off(t('已组队', 'On a team'))
            : stat(3) +
                ' → ' +
                t('减伤 ', 'Damage reduction ') +
                n((1 - calc('lonewandererdrbonus', 3)) * 100) +
                '% · ' +
                t('行动点恢复 +', 'AP regen +') +
                n(calc('lonewandererapregenbonus', 3)) +
                '%';
        case 'Iron Fist':
          return (
            t('输入的伤害抗性 ', 'Entered DR ') +
            c.dr +
            ' → ' +
            t('徒手伤害 +', 'Unarmed damage +') +
            n(curve('ironfistbonus', c.dr)) +
            '%'
          );
        case 'Nerd Rage!':
          return (
            hp +
            ' → ' +
            damage(curve('nerdragedamagebonus', p.hp / 100)) +
            ' · ' +
            t('行动点恢复 +', 'AP regen +') +
            n(curve('nerdrageapbonus', p.hp / 100)) +
            '%'
          );
        case 'Born Survivor':
          return p.hp < 10 * (r + 1)
            ? hp + t(' · 符合用针条件', ' · In Stimpak range')
            : off(hp + ' ≥ ' + (r + 1) * 10 + '%');
        case 'Dead Man Sprinting':
          return p.hp < 30 + 10 * r
            ? hp + t(' · 冲刺消耗 +', ' · Sprint cost +') + r * 12 + '%'
            : off(hp + ' ≥ ' + (30 + 10 * r) + '%');
        case 'Magnetic Personality':
          return t('队友 ', 'Teammates ') + m.teammates + ' → ' + t('魅力 +', 'CHA +') + m.teammates * r;
        case 'United Ordeal':
          return c.ghoul && m.teammates ? 'SPECIAL +' + r : off(t('需要尸鬼队友', 'Needs another ghoul'));
        case 'Happy-Go-Lucky':
          return c.alcohol ? t('运气 +', 'LCK +') + (r + 1) : off(t('未饮酒', 'No alcohol'));
        case 'Night Person':
          return c.night ? t('感知、智力各 +5', 'PER & INT +5') : off(t('白天', 'Daytime'));
        case 'Solar Powered':
          return c.night ? off(t('夜间', 'Nighttime')) : t('力量、耐力各 +5', 'STR & END +5');
        case 'Radicool':
          return c.rads + ' RAD → ' + t('力量 +', 'STR +') + m.radStrength;
        case 'Strange In Numbers':
          return p.team === 2
            ? t('正面变异效果 ×1.25', 'Positive mutations ×1.25')
            : off(t('需要有变异的队友', 'Requires mutated teammate'));
        case 'Ironclad':
          return m.bare
            ? off(t('无甲', 'Unarmored'))
            : t('护甲防护 +', 'Armor protection +') + (10 + r * 5) * (c.matched ? 2 : 1) + '%';
        case 'Stabilized':
          return t('重型枪械精准度 +', 'Heavy gun accuracy +') + (pa ? 60 : 30) + '%';
        case 'Number Cruncher':
          return c.apCost
            ? c.apCost + ' AP → ' + damage(2 * c.apCost)
            : t('请在战斗条件中填写每次攻击的 AP 消耗', 'Enter AP cost in Combat conditions');
        case 'Adrenaline':
          return stack(c.kills, 10) + ' · ' + damage(curve('adrenalinebonus', c.kills));
        case 'Tenderizer':
          return (
            t('已命中 ', 'Previous hits ') +
            c.hits +
            ' → ' +
            t('目标受到的伤害 +', 'Target takes +') +
            n(c.hits / 10) +
            '%'
          );
        case 'Bullet Storm': {
          const cap = m.ranks['Bringing the Big Guns'] ? 20 : 10;
          const used = Math.min(cap, c.storm);
          return stack(used, cap) + ' · ' + damage(used * r * 3);
        }
        case 'Bear Arms':
          return maxStorm
            ? ammo + ' · ' + t('枪托伤害 +', 'Bash damage +') + 5 * storm + '%'
            : off(t('需要子弹风暴', 'Requires Bullet Storm'));
        case 'Lock and Load':
          return maxStorm
            ? ammo + ' · ' + t('换弹速度 +', 'Reload speed +') + storm + '%'
            : off(t('需要子弹风暴', 'Requires Bullet Storm'));
        case 'Bringing the Big Guns':
          return maxStorm
            ? t('上限 20 层', 'Cap 20 stacks')
            : off(t('需要子弹风暴', 'Requires Bullet Storm'));
        case 'Deal Sealer':
          return t('负面效果 ', 'Impairments ') + impaired + ' → ' + damage(10 * impaired);
        case 'Tormentor':
          return limbText + ' → ' + damage(20 * c.limbs);
        case 'Shotgun Champ':
          return c.limbs
            ? t('弹丸 ', 'Projectiles ') + c.projectiles + ' → ' + damage(c.projectiles * 10)
            : off(noLimb);
        case 'Easy Target':
          return c.limbs ? damage(25 * r) : off(noLimb);
        case 'Slugger':
          return c.limbs ? damage(10 * r) : off(noLimb);
        case 'Guerrilla':
          return c.close ? damage(5 + r * 5) : off(t('需要近距离', 'Requires close range'));
        case 'Love the Spread':
          return c.projectiles >= 3
            ? t('射程 +30%', 'Range +30%')
            : off(t('弹丸少于 3 枚', 'Fewer than 3 projectiles'));
        case 'Wound Salter':
          return c.bleed ? damage(10 * r) : off(t('目标未流血', 'Target is not bleeding'));
        case 'Funky Duds':
        case 'Sizzling Style':
          return c.matched && !m.bare
            ? (key === 'Funky Duds' ? t('毒素抗性 +', 'Poison resist +') : t('火焰抗性 +', 'Fire resist +')) +
                50 * r
            : off(t('需要同套护甲', 'Requires matching armor'));
        case 'Blood Sacrifice!':
          return c.apCost
            ? c.apCost + ' AP → ' + n(c.apCost * [0, 2.5, 2.25, 2, 1.5][r]) + ' HP'
            : t('请在战斗条件中填写每次攻击的 AP 消耗', 'Enter AP cost in Combat conditions');
        case 'Mysterious Stranger':
          return (
            t('非自动 ', 'Non-automatic ') +
            (1 + 3 * r) +
            t('% · 自动 ', '% · Automatic ') +
            (1 + 2 * r) +
            '%'
          );
        case 'Lucky Break':
          return (
            t('每次受击约 0.3% 几率恢复本次耐久损失的 ', 'About 0.3% on hit to restore lost condition ×') +
            r * 30 +
            t(' 倍', '')
          );
        case 'Luck of the Draw':
          return (
            t('触发时恢复本次耐久损失的 ', 'On trigger, restore lost condition ×') +
            r * 25 +
            t(' 倍，几率随武器类型变化', ' · Chance varies by weapon')
          );
        case 'Storm Chaser':
          return (
            t('户外下雨或辐射风暴时生命恢复速率 +', 'HP regen in outdoor rain or rad storms +') + 0.5 * r
          );
        case 'Glowing One':
          return c.ghoul && m.teammates
            ? t('附近尸鬼队友每秒荧光值 +', 'Glow per second for nearby ghoul teammates +') + r * 4
            : off(t('需要尸鬼队友', 'Requires a ghoul teammate'));
        case 'Rad-Reaver':
          return ranged ? off(melee) : t('近战命中荧光值 +15', 'Glow on melee hit +15');
        case 'Rad Specialist':
          return m.bare
            ? off(t('无甲', 'Unarmored'))
            : t('环境荧光摄入 +', 'Environmental Glow intake +') + r * 10 * (c.matched ? 2 : 1) + '%';
        case 'Mad Scientist':
        case 'Radiation Power':
        case 'Bomb Scientist':
        case 'Radioactive Strength': {
          const bulk = key === 'Bomb Scientist' || key === 'Radioactive Strength';
          const rank = c.feral ? m.ranks['Feral Rage'] || 0 : 0;
          return t('每次消耗荧光值 ', 'Glow cost ') + [5, 4, 3.5, 3, 2.5][rank] * (bulk ? 10 : 1);
        }
        case 'Armorer':
        case 'Power Smith':
          return t('制作材料消耗 −50% · 耐久 +25', 'Crafting cost −50% · Durability +25');
        case 'Mysterious Savior':
          return t('倒地时出现几率 ', 'Chance when downed ') + (10 + 10 * r) + '%';
        case 'Pain Train':
          return t('冲撞基础伤害 ', 'Base ram damage ') + [0, 15, 30, 50][r];
        case "Packin' Light":
          return t('行动点恢复 +25%', 'AP regen +25%');
        case 'Friendly Fire':
          return t('治疗强度 ', 'Healing strength ') + (3 + r * 3) + t(' · 持续 3 秒', ' · 3 s');
        case 'Homebody':
          return t(
            '营地或工坊内生命恢复速率 +2，肢体恢复速率 +200',
            'At camp or a workshop, HP regen +2 and limb regen +200',
          );
        case 'Ghoulish':
          return t('每受到 1 点辐射恢复生命值 ', 'HP per rad taken ') + r * 0.5;
        default:
          return '';
      }
    };
    const mod = (x) => {
      const key = x.n[0],
        armor = ['A', 'P'].includes(x.k);
      switch (key) {
        case 'Unyielding':
          return hp + ' → ' + t('本件除耐力外各 +', 'Per stat except END +') + m.step;
        case 'Bolstering':
          return (
            hp +
            ' → ' +
            t('本件减伤 ', 'Reduction per piece ') +
            n(curve('armor_bolstering_desc', p.hp / 100)) +
            '%'
          );
        case 'Bloodied':
          return hp + ' → ' + damage(curve('weapon_damageinversehealth', p.hp / 100));
        case 'Auto Stim':
          return p.hp <= 25 ? t('已进入触发区间', 'In trigger range') : off(hp + ' > 25%');
        case 'Furious':
          return stacks + ' · ' + damage(count * 5);
        case "Pounder's":
          return stacks + ' · ' + damage(count * 10);
        case "Bully's":
          return limbText + ' → ' + damage(c.limbs * 25);
        case 'Severing':
          return c.bleed ? damage(50) : off(t('未流血', 'No bleed'));
        case "Viper's":
          return c.poison ? damage(50) : off(t('未中毒', 'No poison'));
        case "Icemen's":
          return c.frost ? damage(50) : off(t('未冰冻', 'No freeze'));
        case "Pyromaniac's":
          return c.fire ? damage(50) : off(t('未燃烧', 'No burn'));
        case 'Barbarian':
          return t('力量 +', 'STR +') + c.kills;
        case 'Adrenal':
          return armor ? t('伤害和能量抗性各 +', 'DR & ER +') + 10 * c.kills : damage(10 * c.kills);
        case "Mutant's":
          return armor ? '' : damage(Math.min(50, p.mutations.length * 5));
        case "Thrill-Seeker's":
          return t('换弹与近战攻速 +', 'Reload & melee speed +') + c.kills * 3 + '%';
        case 'Nocturnal':
          return !c.cloaked ? off(t('未隐形', 'Not cloaked')) : t('已隐形', 'Cloaked');
        default:
          return '';
      }
    };
    return { perk, mod, count, maxStacks, reverse, storm, maxStorm, impaired };
  }
  return { view, curve, scaled };
})();
