/* 招式圖標：每招一張手繪 SVG（64×64），以 <img> data URI 輸出。新增招式時在 I 加一筆即可。 */
(function () {
  // 屬性配色：[底色亮, 底色暗, 主色亮, 主色, 點綴]
  const C = {
    steel: ['#4a5f86', '#121a2c', '#ffffff', '#9fb8dc', '#ffd76a'], gold: ['#9a6a14', '#2a1804', '#fff6c4', '#f0b429', '#ffffff'],
    jade: ['#1f7a58', '#06231a', '#e2fff0', '#4fe0a0', '#ffe28a'], water: ['#1668a8', '#04182f', '#eafbff', '#4fc0f5', '#ffffff'],
    ice: ['#4a90b8', '#0b2740', '#ffffff', '#a8e6ff', '#5ab8f0'], fire: ['#b0360e', '#2c0804', '#fff3a8', '#ff8a1e', '#ff3d12'],
    lava: ['#7a1c0a', '#180404', '#ffd86a', '#ff5a14', '#3a1410'], wood: ['#3f7a26', '#0e2208', '#eaffb8', '#8fd03e', '#a86f3a'],
    sand: ['#a8783a', '#2e1b08', '#fff0c8', '#e8bb6c', '#7a4a1c'], wind: ['#2f8f8a', '#08282c', '#ffffff', '#8ff0dc', '#ffe08a'],
    blood: ['#8a1226', '#22030a', '#ffd0d0', '#ff4058', '#ffffff'], dark: ['#4a2a68', '#100618', '#f0d8ff', '#b06aea', '#7dff8a'],
    light: ['#b89a3a', '#33260a', '#ffffff', '#fff0a0', '#ffc83a'], time: ['#3a3f8f', '#0b0c28', '#ffffff', '#a8b0ff', '#ffd76a'],
    violet: ['#5a2a9a', '#13062a', '#ffffff', '#c08aff', '#ff8ae0'], arcane: ['#1c3fae', '#040c2c', '#ffffff', '#6aa8ff', '#8af0ff']
  };
  const G = 'fill="url(#g)"', p = (d, a = G) => `<path d="${d}" ${a}/>`, c = (x, y, r, a = G) => `<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`, el = (x, y, rx, ry, a = G) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${a}/>`;
  const F = (col) => `fill="${col}"`, L = (col, w = 3, o = 1) => `fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"`, at = (x, y, r, s, inner) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  // 零件（原點置中）
  const sword = (x, y, r, s = 1, f = G, h = '#ffd76a') => at(x, y, r, s, p('M0-27 4.5-19 3.6 8H-3.6L-4.5-19Z', f) + p('M0-24V7', L('#ffffff', 1.1, 0.75)) + p('M-10 6Q0 12 10 6L9 11Q0 15-9 11Z', F(h)) + p('M-1.9 12H1.9V21H-1.9Z', F('#6a3a1c')) + c(0, 23, 2.8, F(h)));
  const flame = (x, y, s = 1, f = G, r = 0) => at(x, y, r, s, p('M0-22C3-13 14-7 13 5 12 15 6 20 0 20S-13 15-13 5C-13-1-9-4-8-10-4-8-3-5-3-2 1-7 2-13 0-22Z', f));
  const fire = (x, y, s = 1, r = 0) => flame(x, y, s, 'fill="#ff5a14"', r) + at(x, y, r, s, `<g transform="translate(0 6) scale(.6)">${p('M0-22C3-13 14-7 13 5 12 15 6 20 0 20S-13 15-13 5C-13-1-9-4-8-10-4-8-3-5-3-2 1-7 2-13 0-22Z', F('#ffc83a'))}</g><g transform="translate(0 11) scale(.3)">${p('M0-22C3-13 14-7 13 5 12 15 6 20 0 20S-13 15-13 5C-13-1-9-4-8-10-4-8-3-5-3-2 1-7 2-13 0-22Z', F('#fffbe0'))}</g>`);
  const drop = (x, y, s = 1, f = G) => at(x, y, 0, s, p('M0-15C6-6 10-1 10 5A10 10 0 0 1-10 5C-10-1-6-6 0-15Z', f));
  const rock = (x, y, s, f = '#a8482a', hot = '#ffe08a') => at(x, y, 0, s, p('M-11-8-3-13 8-10 13-1 9 10-2 13-12 7-14-1Z', F(f)) + p('M-9-4-2-1 2-9M-2-1-4 9M-2-1 9 4', L(hot, 2.2)));
  const tree = (x, y, s, f = G, t = '#8a5a2c') => at(x, y, 0, s, p('M-3 8H3V20H-3Z', F(t)) + p('M0-22 9-9H5L13 2H7L15 12H-15L-7 2H-13L-5-9H-9Z', f));
  const star = (x, y, r1, r2, n, f = G, rot = 0) => p(rep(n * 2, (i) => { const a = i * Math.PI / n - Math.PI / 2 + rot, r = i % 2 ? r2 : r1; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }) + 'Z', f);
  const spike = (x, y, w, h, f = G, r = 0) => at(x, y, r, 1, p(`M${-w} 0 0 ${-h} ${w} 0Z`, f) + p(`M0 ${-h} ${w} 0H0Z`, F('rgba(0,0,0,.28)')));
  const hand = (x, y, s, f = G, r = 0) => at(x, y, r, s, p('M-12 4V-10A3 3 0 0 1-6-10V-18A3 3 0 0 1 0-18V-20A3 3 0 0 1 6-20V-15A3 3 0 0 1 12-15V6C12 16 7 21 0 21-7 21-10 17-13 11L-18 3A3 3 0 0 1-13-1Z', f) + p('M-6-9V-1M0-17V-1M6-14V-1', L('rgba(0,0,0,.4)', 1.4)));
  const ring = (x, y, rx, ry, col, w = 3, o = 1) => el(x, y, rx, ry, L(col, w, o));
  const speed = (y, x0, x1, col, w = 2.4, o = 0.8) => p(`M${x0} ${y}H${x1}`, L(col, w, o));
  const gust = (y, col, w, k = 1) => p(`M8 ${y}H${40 * k + 2}C${54 * k + 2} ${y} ${54 * k + 2} ${y - 13} ${44 * k + 1} ${y - 12} ${38 * k + 1} ${y - 11} ${39 * k + 1} ${y - 5} ${44 * k + 1} ${y - 5}`, L(col, w));
  const DK = 'rgba(0,0,0,.35)';

  const I = {
    attack: ['steel', sword(32, 33, 45, 1.05) + p('M12 40C10 22 24 9 42 11', L('#ffffff', 3, 0.7))],
    dash: ['wind', p('M38 12A5 5 0 1 1 37.900 12M34 24 44 31 52 28M34 24 26 36 34 43 29 55M26 36 17 44 10 43', L('#ffffff', 5)) + speed(20, 6, 22, '#8ff0dc') + speed(29, 4, 18, '#8ff0dc') + speed(53, 6, 20, '#8ff0dc')],
    // 劍修
    sword_wave: ['gold', p('M20 8C50 12 56 44 34 58 44 40 40 20 20 8Z') + p('M10 18C28 22 34 40 22 52 26 38 22 26 10 18Z', F('rgba(255,240,170,.6)'))],
    qi_burst: ['steel', star(32, 32, 27, 13, 9, F('#ffd76a')) + star(32, 32, 17, 9, 9) + c(32, 32, 5, F('#fff'))],
    heal_breath: ['jade', p('M32 54C10 40 8 26 14 18 20 11 29 14 32 22 35 14 44 11 50 18 56 26 54 40 32 54Z') + p('M32 26V44M23 35H41', L('#0b5a3c', 5))],
    sword_flight: ['steel', sword(33, 40, 72, 1.05) + p('M31 7A4 4 0 1 1 30.900 7M31 17 28 27 33 36M28 27 20 23M29 25 40 22', L('#fff', 3.6)) + p('M4 56C12 50 18 58 26 53S42 58 58 52', L('#cfe2ff', 3, 0.8))],
    // 金
    metal_spikes: ['gold', rep(6, (i) => at(32, 32, i * 60 + 15, 1, p('M0-28 5-15 0-9-5-15Z') + p('M0-28 5-15 0-9Z', F(DK)))) + c(32, 32, 5, F('#fff6c4'))],
    metal_iron_prison: ['steel', p('M12 18Q32 6 52 18V24Q32 13 12 24Z', F('#8a94a8')) + rep(5, (i) => p(`M${13 + i * 9} 16H${17 + i * 9}V50L${15 + i * 9} 56 ${13 + i * 9} 50Z`)) + p('M11 42H53V47H11Z', F('#8a94a8')) + c(32, 33, 5.5, F('#ffd76a')) + p('M31 32H33V37H31Z', F('#2a1804'))],
    giant_gold_block: ['gold', p('M32 7 55 19 32 31 9 19Z', F('#fff6c4')) + p('M9 19 32 31V57L9 45Z', F('#f0b429')) + p('M55 19 32 31V57L55 45Z', F('#a86c10')) + p('M15 28 26 34V43L15 37Z', L('#fff0a8', 2.4))],
    buddha_palm: ['gold', rep(12, (i) => at(32, 32, i * 30, 1, p('M-2-30H2L1-24H-1Z', F('#ffd76a')))) + ring(32, 32, 22, 22, '#ffd76a', 2) + hand(33, 33, 0.95) + c(33, 41, 4, L('#a8620c', 2))],
    // 亡靈、毒、血
    summon_zombie: ['dark', p('M14 18H50V24H14Z', F('#2c3e6a')) + p('M20 18Q32 4 44 18Z', F('#3c5288')) + p('M18 24H46V38Q46 50 32 52 18 50 18 38Z', F('#9ec89a')) + c(25, 34, 3.6, F('#1c0a10')) + c(39, 34, 3.6, F('#1c0a10')) + p('M26 45H38M28 45V48M36 45V48', L('#24402a', 2)) + p('M28 16H36V34H28Z', F('#ffd65a')) + p('M32 19V31M30 23H34', L('#b02018', 2))],
    black_poison_powder: ['dark', p('M10 44C2 36 10 26 17 28 17 16 32 14 35 23 44 16 56 24 51 34 60 38 54 50 45 48 38 56 24 54 22 48 17 51 12 49 10 44Z', F('#2a1438')) + p('M22 33A10 10 0 1 1 42 33C42 38 39 39 38 40V45H26V40C25 39 22 38 22 33Z', F('#7dff8a')) + c(28, 33, 2.8, F('#1c0c24')) + c(36, 33, 2.8, F('#1c0c24')) + p('M30 45V41M34 45V41', L('#1c0c24', 1.6))],
    wolf_transform: ['blood', p('M10 8 22 20H42L54 8 53 32 43 44 36 56H28L21 44 11 32Z', F('#3a3f52')) + p('M10 8 22 20 14 28Z M54 8 42 20 50 28Z', F('#ff4058')) + p('M18 29 28 34 21 36ZM46 29 36 34 43 36Z', F('#ffd84a')) + p('M28 48H36L32 53Z', F('#fff'))],
    blood_qi_slash: ['blood', p('M8 50C24 40 40 26 56 6 48 30 32 46 8 50Z') + p('M8 34C22 28 30 20 40 6 36 24 26 34 8 34Z', F('#ff8a98')) + p('M24 58C38 52 50 42 58 26 56 44 44 56 24 58Z', F('#c01832')) + c(14, 14, 3, F('#ff4058')) + c(50, 52, 2.5, F('#ffd0d0'))],
    // 水
    giant_water_blade: ['water', p('M6 46C6 20 28 6 58 10 40 16 32 28 34 44 24 38 14 40 6 46Z') + p('M14 40C16 26 28 16 42 14', L('#ffffff', 3)) + p('M8 55Q16 49 24 55T40 55 56 55', L('#8fe0ff', 3.4))],
    water_beam: ['water', p('M4 60 30 28 38 36Z', F('#4fc0f5')) + p('M4 60 32 30 35 33Z', F('#fff')) + star(42, 22, 18, 8, 8, F('#8fe0ff')) + c(42, 22, 6, F('#fff')) + drop(56, 46, 0.5) + drop(16, 20, 0.5)],
    vast_ocean: ['water', rep(3, (i) => p(`M4 ${28 + i * 11}Q11 ${19 + i * 11} 18 ${28 + i * 11}T32 ${28 + i * 11} 46 ${28 + i * 11} 60 ${28 + i * 11}V60H4Z`, F(['#8fe0ff', '#3aa4e0', '#1468a8'][i]))) + c(32, 14, 7, F('#fff6c4')) + p('M10 34 14 34M38 45H44M20 56H28', L('#fff', 2))],
    // 開天、劍道
    one_sword_opens_heaven: ['jade', p('M30 4 34 4 60 60H4Z', F('rgba(160,255,215,.28)')) + sword(32, 30, 180, 1.1) + p('M32 46 22 54 26 60M32 46 43 53 40 60', L('#ffe28a', 3))],
    pangu_giant_axe: ['sand', p('M29 6H35V60H29Z', F('#7a4a1c')) + p('M35 10C52 8 60 20 58 40 50 32 42 31 35 34Z', F('#dfe6f2')) + p('M29 10C12 8 4 20 6 40 14 32 22 31 29 34Z', F('#9aa6ba')) + c(32, 22, 5, F('#ff7a2a'))],
    myriad_sword_array: ['gold', ring(32, 14, 25, 8, '#ffd76a', 3) + ring(32, 14, 15, 4.500, '#fff6c4', 2) + rep(5, (i) => sword(10 + i * 11, 40 + (i % 2) * 5, 180, 0.62))],
    // 木
    wood_prison: ['wood', rep(4, (i) => p(`M${8 + i * 13} ${12 + (i % 2) * 5}H${17 + i * 13}V56H${8 + i * 13}Z`, F(i % 2 ? '#8a5a2c' : '#a8703a')) + el(12.500 + i * 13, 12 + (i % 2) * 5, 4.500, 2.600, F('#e8c088'))) + p('M4 34Q18 26 32 34T60 32', L('#8fd03e', 4)) + p('M44 27 52 20 52 30Z', F('#d8ff8a'))],
    wood_spike: ['wood', spike(32, 58, 12, 52, F('#b07a40')) + spike(14, 58, 7, 28, F('#8a5a2c'), -10) + spike(50, 58, 7, 30, F('#8a5a2c'), 10) + p('M32 26C42 24 46 16 44 10 36 10 32 16 32 26ZM30 40C22 38 18 32 19 26 26 27 30 32 30 40Z')],
    divine_palm: ['gold', rep(12, (i) => at(32, 32, i * 30, 1, p('M-2.500-22 0-31 2.500-22Z', F('#ff8a20')))) + p('M20 34V19Q20 16 23 16T26 19V30H27V13Q27 10 30 10T33 13V29H34V12Q34 9 37 9T40 12V30H41V17Q41 14 44 14T47 17V38Q47 54 33 54 24 54 19 45L12 35Q11 31 15 31 18 32 20 34Z', F('#fff3c0')) + p('M52 8 45 20H50L44 30', L('#8af0ff', 3)) + p('M29 37H39M34 32V45M29 45H34M39 37V45', L('#c8480a', 2.800))],
    // 第二部・殘
    ms_duanjie: ['blood', p('M28 9A25 25 0 0 0 22 57L26 34Z', F('#6e2030')) + p('M41 9A25 25 0 0 1 38 58L35 34Z', F('#8a2a3a')) + p('M10 27 18 30 14 38M52 26 46 33 53 40', L('#2c060c', 2.200)) + p('M37 1C42 16 38 40 30 63 28 44 27 20 37 1Z', F('#ffffff')) + p('M37 1C36 20 34 42 30 63', L('#ff4058', 2.400)) + p('M3 14 22 20M61 50 43 43', L('#ffd0d0', 3, 0.85))],
    ms_lingdu: ['ice', ring(32, 32, 26, 26, '#a8e6ff', 3) + rep(6, (i) => at(32, 32, i * 60, 1, p('M0-6V-24M0-17-5.500-22M0-17 5.500-22M0-11-4-15M0-11 4-15', L('#ffffff', 3)))) + p('M32 21 41 32 32 43 23 32Z', F('#5ab8f0')) + p('M32 21 41 32 32 43Z', F('#e8fbff')) + rep(12, (i) => at(32, 32, i * 30 + 15, 1, p('M0-29V-25', L('#0b2740', 2.200))))],
    ms_fenxing: ['lava', p('M62 2 47 32 31 17Z', F('#ff8a1e')) + p('M57 7 44 28 35 20Z', F('#fff3a8')) + star(25, 38, 24, 17, 12, F('#ff5a14')) + c(25, 38, 16.500, F('#ffc83a')) + c(22, 35, 10, F('#fffbe0')) + p('M13 42Q20 36 26 43T38 42', L('#ff8a1e', 2.400)) + p('M4 60 13 54 20 60 30 53 40 60 50 55 60 60', L('#ffd86a', 3))],
    ms_guixu: ['arcane', rep(8, (i) => at(32, 32, i * 45 + 10, 1, sword(0, -24, 180, 0.44))) + ring(32, 32, 15, 15, '#8af0ff', 2.500) + p('M32 17A15 15 0 0 1 47 32C42 25 38 23 32 23Z', F('#ffffff')) + p('M32 47A15 15 0 0 1 17 32C22 39 26 41 32 41Z', F('#6aa8ff')) + c(32, 32, 9.500, F('#02040e'))],
    ms_bengshan: ['sand', p('M3 60 17 33 25 43 32 28 41 43 48 34 61 60Z', F('#7a5a34')) + p('M32 28 27 44 35 50 29 60M17 33 15 46 20 54M48 34 50 47 45 55', L('#ffd86a', 2.400)) + at(20, 17, 160, 0.72, hand(0, 0, 1)) + at(44, 17, 200, 0.72, hand(0, 0, 1)) + p('M6 60H58', L('#fff0c8', 3))],
    sky_palm: ['violet', rep(9, (i) => at(32, 2, 40 + i * 35 - 180, 1, p('M-2 6 0 62 2 6Z', F('#5a3f9a')))) + p('M19 9H45Q48 9 48 13V30L54 40Q55 44 51 45.500 48 46 46.500 43L42 36V48Q42 52 38.500 52T35 48V55Q35 59 31.500 59T28 55V52Q28 56 24.500 56T21 52V45Q21 48 18 48T15 44V14Q15 9 19 9Z', F('#a98af0')) + p('M21 45V36M28 52V37M35 48V37', L('#4a2f86', 1.800)) + p('M13.500 15H49.500', L('#ffcf5a', 4.500)) + c(31.500, 27, 8.500, F('#2a1650')) + p('M26.500 23.500H36.500M25.500 27.500H37.500M31.500 23.500V27.500L26.500 32.500M31.500 27.500L36.500 32.500', L('#ffe79a', 2)) + p('M2 11Q4 3 12 6 17-1 25 4 33-2 41 4 50 0 54 6 62 5 62 12Z', F('#e8dcff'))],
    world_domain: ['gold', c(32, 34, 21, F('#2f86c8')) + p('M15 24C22 16 32 20 34 26 30 34 22 32 20 40 14 38 11 30 15 24Z', F('#5fbf5a')) + p('M38 30C46 26 52 32 51 40 47 50 40 50 38 44 34 40 34 34 38 30Z', F('#5fbf5a')) + ring(32, 34, 28, 8, '#ffe89a', 3) + p('M32 2 36 11 32 9 28 11ZM14 6 21 13 17 13ZM50 6 47 13 43 13Z', F('#fff2b0'))],
    forest_domain: ['wood', ring(32, 47, 27, 10, '#eaffb8', 2.500) + tree(15, 34, 0.75, F('#4f9a2c')) + tree(49, 34, 0.75, F('#4f9a2c')) + tree(32, 30, 1.15)],
    thousand_hands_vine_prison: ['wood', hand(32, 27, 0.8) + hand(13, 34, 0.5, F('#6aa82e'), -28) + hand(51, 34, 0.5, F('#6aa82e'), 28) + p('M6 58C14 44 24 60 32 46S50 60 58 46', L('#a86f3a', 5))],
    // 火
    earthfire_meteor: ['fire', p('M58 4 40 40 22 24Z', F('#ff8a1e')) + p('M52 10 36 36 26 28Z', F('#fff3a8')) + rock(24, 40, 1.2)],
    fire_prison_domain: ['lava', fire(32, 28, 1.05) + ring(32, 48, 26, 9, '#ffb03a', 3) + p('M8 48 18 53 26 47 36 55 46 48 56 50', L('#ff5a14', 2.5)) + fire(9, 42, 0.42) + fire(55, 42, 0.42)],
    fire_breath_arrays: ['fire', rep(2, (i) => c(12, 18 + i * 28, 9, L('#ffd76a', 2.600)) + star(12, 18 + i * 28, 7, 3, 4, F('#fff3a8')) + fire(40, 18 + i * 28, 0.95, 90))],
    heavenly_fire: ['fire', p('M22 6H42L46 58H18Z', F('#ff8a1e')) + p('M27 6H37L39 58H25Z', F('#fff3a8')) + el(32, 9, 25, 6, F('#ffd0a0')) + el(20, 8, 10, 5, F('#fff')) + el(44, 8, 10, 5, F('#fff')) + el(32, 57, 24, 5, F('#ff3d12'))],
    meteor_fall: ['violet', rep(3, (i) => { const x = [18, 44, 32][i], y = [24, 20, 45][i], s = [0.62, 0.55, 0.95][i]; return p(`M${x + 20 * s} ${y - 34 * s}L${x + 12 * s} ${y + 6 * s} ${x - 10 * s} ${y - 10 * s}Z`, F('#c08aff')) + rock(x, y, s * 1.15, '#7a3ac8', '#ffc0f0'); })],
    fire_pillars_sky: ['fire', rep(5, (i) => { const x = 8 + i * 12, h = [30, 16, 6, 16, 30][i]; return p(`M${x - 4} ${h}H${x + 4}V56H${x - 4}Z`, F('#ff5a14')) + p(`M${x - 1.800} ${h}H${x + 1.800}V56H${x - 1.800}Z`, F('#fff3a8')); }) + p('M3 57H61', L('#ffc83a', 4))],
    lava_meteors: ['lava', rep(5, (i) => { const x = [14, 32, 50, 22, 42][i], y = [16, 12, 18, 34, 36][i]; return rock(x, y, 0.62, '#c8501e', '#ffe08a'); }) + p('M4 60 14 48 24 56 32 44 42 56 52 48 60 60Z', F('#ff5a14')) + p('M14 60 24 58 32 51 40 58 50 60Z', F('#ffd86a'))],
    // 劍獄
    sword_prison_domain: ['steel', ring(32, 47, 27, 10, '#9fb8dc', 3) + sword(32, 28, 180, 0.95) + sword(12, 36, 180, 0.62) + sword(52, 36, 180, 0.62) + p('M18 50 46 44', L('#fff', 2))],
    // 沙
    sand_tornado: ['sand', rep(6, (i) => ring(32 + [0, 3, -2, 2, -1, 0][i], 10 + i * 9, 26 - i * 4.300, 5.500 - i * 0.6, i % 2 ? '#fff0c8' : '#e8bb6c', 4)) + c(8, 38, 2.5, F('#fff0c8')) + c(55, 44, 3, F('#fff0c8'))],
    sand_burrow: ['sand', el(32, 44, 27, 13, F('#e8bb6c')) + el(32, 44, 19, 8, F('#1c0e04')) + p('M32 6V32M22 23 32 34 42 23', L('#ffffff', 5))],
    sand_blade_basic: ['sand', p('M6 40C16 18 38 10 58 14 42 22 34 34 32 52 26 42 16 38 6 40Z') + p('M14 36C24 24 36 18 48 17', L('#fff', 2.5))],
    sand_blade_barrage: ['sand', rep(4, (i) => at(14 + i * 12, 46 - (i % 2) * 6, 25, 1, p('M0-30C8-18 8 0 0 12-4 0-5-16 0-30Z', i % 2 ? F('#e8bb6c') : G))) + p('M4 57Q18 50 32 57T60 57', L('#7a4a1c', 5))],
    summon_sandworm: ['sand', p('M18 60C16 40 14 28 20 18 26 8 40 8 46 18 52 30 48 42 48 60Z', F('#b0743a')) + rep(3, (i) => p(`M17 ${38 + i * 8}Q33 ${46 + i * 8} 49 ${38 + i * 8}`, L('#6a3c14', 2.400))) + el(33, 22, 13, 11, F('#4a0c10')) + rep(10, (i) => at(33, 22, i * 36, 1, p('M-2.600-11 0-4 2.600-11Z', F('#fff')))) + p('M4 60Q14 50 24 60ZM42 60Q52 48 62 60Z', F('#fff0c8'))],
    // 冰
    summon_ice_dragon: ['ice', p('M8 52C4 34 16 26 30 28 24 20 24 14 30 6 32 16 38 18 46 20L60 32 56 38 42 37C46 42 44 46 38 46 30 40 20 42 8 52Z') + p('M36 18 46 6 44 20Z', F('#5ab8f0')) + c(43, 27, 2.800, F('#0b2740')) + p('M46 38 48 43 51 38ZM52 38 54 42 56 37Z', F('#fff'))],
    ice_hand: ['ice', p('M22 44H44L42 60H24Z', F('#5ab8f0')) + hand(33, 29, 1) + p('M20 14 26 22M48 20 42 26', L('#fff', 2)) + star(12, 14, 7, 2, 3, F('#fff')) + star(54, 46, 6, 2, 3, F('#fff'))],
    ice_force_field: ['ice', ring(32, 34, 26, 15, '#a8e6ff', 2.500) + rep(3, (i) => { const x = [32, 11, 53][i], y = [22, 40, 40][i], s = [1, 0.7, 0.7][i]; return at(x, y, 0, s, p('M0-18 9-6 6 14-6 14-9-6Z') + p('M0-18 9-6 6 14 1 14 2-5Z', F('rgba(30,100,160,.45)'))); })],
    // 時空、風
    time_slow: ['time', p('M14 7H50V13H14ZM14 51H50V57H14Z', F('#ffd76a')) + p('M18 13H46C46 24 36 28 35 32 36 36 46 40 46 51H18C18 40 28 36 29 32 28 28 18 24 18 13Z', F('rgba(230,235,255,.85)')) + p('M23 20H41Q36 27 32 30 28 27 23 20ZM21 51Q24 42 32 41 40 42 43 51Z', F('#e09a2a')) + p('M32 30V42', L('#e09a2a', 2))],
    roc_gale: ['gold', p('M32 40C24 22 14 14 3 12 5 24 10 31 17 35 12 35 9 34 6 33 11 43 21 47 32 46 43 47 53 43 58 33 55 34 52 35 47 35 54 31 59 24 61 12 50 14 40 22 32 40Z') + p('M28 34 32 26 36 34 32 42Z', F('#ff8a1e')) + p('M10 55H30Q38 55 36 50M34 58H54', L('#fff', 3))],
    wind_blast: ['wind', c(32, 32, 6, F('#fff')) + rep(4, (i) => at(32, 32, i * 90, 1, p('M4-10C14-14 16-22 9-28M9-28 3-23M9-28 15-23', L(i % 2 ? '#ffffff' : '#8ff0dc', 4.500))))],
    wind_pressure: ['wind', gust(17, '#ffffff', 4, 1) + p('M16 26V42M10 36 16 43 22 36M32 24V44M25 38 32 46 39 38M48 26V42M42 36 48 43 54 36', L('#8ff0dc', 4.500)) + p('M6 55H58', L('#ffe08a', 5))],
    // 光
    light_speed: ['light', p('M58 32 34 20 38 29H6V35H38L34 44Z') + p('M30 28C22 16 14 12 6 12 12 18 16 24 20 28ZM30 36C22 48 14 52 6 52 12 46 16 40 20 36Z', F('#ffc83a'))],
    light_jet: ['light', p('M16 32 62 14V50Z', F('#ffc83a')) + p('M16 32 62 23V41Z', F('#ffffff')) + ring(15, 32, 6, 17, '#fff0a0', 3) + c(15, 32, 6, F('#fff')) + p('M30 20Q38 32 30 44M46 15Q56 32 46 49', L('#fff0a0', 2.500))],
    illusion_sun_fall: ['fire', rep(14, (i) => at(32, 28, i * 360 / 14, 1, p('M-3.500-19 0-29 3.500-19Z', F('#ffc83a')))) + c(32, 28, 17) + p('M22 24A12 12 0 0 1 34 18', L('#fff', 3)) + p('M6 58Q32 48 58 58Z', F('#ff3d12'))],
    light_slash: ['light', p('M4 58 30 28 60 6 36 34Z', F('#ffffff')) + p('M4 58 28 24 60 6 22 34Z', F('rgba(255,200,58,.75)')) + star(33, 31, 13, 3, 4, F('#fff'))],
    light_kick: ['light', p('M12 8 26 6 32 26 50 40C58 43 60 49 58 53L48 55 20 37Z') + p('M46 53 58 52', L('#8a5a10', 4)) + p('M4 24 10 28M4 40 14 42M12 54 24 50', L('#ffc83a', 3.500)) + star(54, 24, 9, 3, 4, F('#ffc83a'))],
    // 誅仙四劍、天機
    zhuxian_zhu: ['blood', rep(3, (i) => sword(13 + i * 19, [36, 28, 36][i], 180, [0.75, 1.05, 0.75][i], G, '#ff4058')) + p('M4 57 16 52 24 58 34 53 44 59 60 53', L('#ff8a98', 3))],
    zhuxian_lu: ['violet', p('M10 8 56 54 50 58 6 12Z') + p('M54 8 8 54 14 58 58 12Z') + p('M32 4V60M4 32H60', L('#ff8ae0', 2.500)) + c(32, 32, 6, F('#fff'))],
    zhuxian_jue: ['arcane', p('M4 34 60 26 60 32 4 40Z', F('#02040c')) + p('M4 34 60 26M4 40 60 32', L('#8af0ff', 2.200)) + sword(40, 20, 82, 0.8, G, '#8af0ff') + p('M18 40 12 52M32 38 30 54M46 35 50 50', L('#8af0ff', 2.500))],
    zhuxian_xian: ['gold', el(32, 48, 28, 12, F('#6a3c0c')) + el(32, 49, 20, 7.500, F('#140802')) + sword(32, 28, 0, 0.95) + sword(17, 35, -18, 0.62) + sword(47, 35, 18, 0.62)],
    ultimate_cannon: ['arcane', c(32, 32, 22, F('#2a62e0')) + c(32, 32, 15) + c(28, 27, 5, F('#fff')) + ring(32, 32, 29, 9, '#8af0ff', 2.600) + at(32, 32, 62, 1, ring(0, 0, 29, 9, '#ffffff', 2, 0.8))],
    void_cannon: ['violet', rep(8, (i) => at(32, 32, i * 45, 1, p('M0-7C9-14 8-24 0-29-8-24-9-14 0-7Z', F(['#ff8ae0', '#8af0ff', '#ffe28a', '#c08aff'][i % 4])))) + c(32, 32, 9, F('#13062a')) + c(32, 32, 5, F('#fff'))]
  };
  const cache = {};
  function src(id) {
    if (cache[id]) return cache[id]; const d = I[id]; if (!d) return null; const k = C[d[0]];
    const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${k[0]}"/><stop offset="1" stop-color="${k[1]}"/></radialGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k[2]}"/><stop offset="1" stop-color="${k[3]}"/></linearGradient><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.500" stdDeviation="1.300" flood-color="#000" flood-opacity=".75"/></filter><clipPath id="c"><rect x="2" y="2" width="60" height="60" rx="12"/></clipPath></defs><rect x="1" y="1" width="62" height="62" rx="13" fill="url(#b)"/><g clip-path="url(#c)"><g filter="url(#s)" transform="translate(32 32) scale(.88) translate(-32 -32)">${d[1]}</g></g><rect x="1.500" y="1.500" width="61" height="61" rx="12.500" fill="none" stroke="${k[3]}" stroke-width="2" opacity=".85"/></svg>`;
    return (cache[id] = 'data:image/svg+xml,' + encodeURIComponent(s));
  }
  window.AbilityIcons = { ids: Object.keys(I), src, html: (id) => { const u = src(id); return u ? `<img class="abi" src="${u}" alt="" draggable="false">` : ''; } };
})();
