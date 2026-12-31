// 第二部・世界壁壘：守界刀（共用流程在 msgear.js）。三千年的老兵把刀交給你：它會自己替你擋下一擊，再還對方一刀。
(() => {
  const MG = window.MsGear, BB = window.BiBoss3D, M = window.MS3D, K = window.Entities3D && window.Entities3D._kit; if (!MG) return;
  const PI = Math.PI, ok = Boolean(M && M.arms && BB && K), sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const CD = 8, UP = 6, BACK = 16, st = { cd: 0, up: 0, hold: 0, t: 9, a: 0 }; let DEF = null;
  // 前方一條線上的敵人
  const strip = (C, x, z, a, L, w) => C.near(L + 30, 99, x, z).filter((T) => { const dx = T.pos.x - x, dz = T.pos.z - z, f = dx * Math.sin(a) + dz * Math.cos(a), s = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)), r = Math.min(16, T.radius || 1); return f > -4 - r && f < L + r && s < w + r; });
  // 擋下一擊：回傳 0＝完全沒事。小傷（最大血量 4% 以下）不會浪費它
  const parry = (d, C) => {
    if (st.cd > 0 || d < C.H.stats().maxHp * 0.04) return d; const T = C.near(150, 1)[0], a = T ? Math.atan2(T.pos.x - C.x, T.pos.z - C.z) : C.a; Object.assign(st, { cd: CD, up: UP, hold: 0.5, t: 0, a });
    C.fx('biWard', C.x + Math.sin(a) * 2.8, C.y + 2.8, C.z + Math.cos(a) * 2.8, 0.8, { R: 4.4, rotY: a + PI }); C.H.text(C.V(C.x, C.y + 6.4, C.z), '守界！擋下了', '#8dffe0', 34); C.snd('bellToll'); C.shake(1.6);
    C.at(0.36, () => { // 還一刀：砍向那時候離你最近的敵人
      const p = C.H.player.pos; if (C.H.player.dead) return; const q = C.near(150, 1)[0], b = q ? Math.atan2(q.pos.x - p.x, q.pos.z - p.z) : st.a, L = q ? Math.min(170, Math.max(56, q.d + (q.radius || 1) * 2 + 26)) : 70; st.a = b;
      C.fx('biCut_jie', p.x + Math.sin(b) * 2, p.y + 0.3, p.z + Math.cos(b) * 2, 1.05, { L, w: 5, H: 24, rotY: b }); C.fx('msSlash_jie', p.x, p.y + 3.4, p.z, 0.75, { R: 22, rotY: b, tilt: 0.9, dir: 1 }); C.fx('msRing_jie', p.x, p.y, p.z, 0.8, { R: 26 }); C.shake(3.2); C.snd('bossHeavySlam'); strip(C, p.x, p.z, b, L, 6).forEach((o) => C.hurt(o, C.atk * BACK, 1));
    }); return 0;
  };
  // 守界人的影子：擋的那一下從你背後站起來，跟你一起揮出那一刀
  const shade = (dt, H) => {
    if (st.t > 1.5) return; st.t += dt; const g = MG.ghost && MG.ghost(DEF); if (!g) return; const t = st.t, p = H.player.pos, v = sm(t / 0.09) * (1 - sm((t - 0.85) / 0.55)); g.root.position.set(p.x - Math.sin(st.a) * 4.6, p.y, p.z - Math.cos(st.a) * 4.6); g.root.rotation.y = st.a; g.root.scale.setScalar(0.38);
    g.pose({ p: t < 0.26 ? 'parry' : t < 0.38 ? 'high' : 'chop', v: t < 0.26 ? 40 : t < 0.38 ? 26 : 38, t, dt }); g.sync(); g.o(H.cine.active || t > 1.45 ? 0 : v * 0.85);
  };
  const SP = {
    n: '守界', R: 40, d: `每 ${CD} 秒一次，守界人的影子會自動替你擋下一次重擊：完全不扣血，也不會被打飛；接著替你還對方一刀（${BACK} 倍基傷）。擋下之後 ${UP} 秒內，攻擊 +30%。小傷不會浪費它！`,
    guard: parry, get steady() { return st.hold > 0; }, atk: () => (st.up > 0 ? 1.3 : 1), tick(dt, H) { st.cd = Math.max(0, st.cd - dt); st.up = Math.max(0, st.up - dt); st.hold = Math.max(0, st.hold - dt); shade(dt, H); }, off() { const g = MG.ghosts[DEF.id]; if (g) g.o(0); Object.assign(st, { cd: CD, up: 0, hold: 0, t: 9 }); },
    hud: () => (st.cd > 0 ? [`守界　${Math.ceil(st.cd)} 秒${st.up > 0 ? '　攻擊 +30%' : ''}`, 1 - st.cd / CD] : ['守界　下一擊替你擋下', 1])
  };
  DEF = MG.weapon({ id: 'jie_dao', sp: SP, name: '守界刀', bonus: 440, from: '守界人', el: 'jie', slash: [0x4fe6c4, 0xf2fffb], scale: 2.5, ghost: { mesh: 'BiJie', z: 1 }, desc: '刀身刻滿「正」字，一筆是他守過的一天。每揮一刀都會飛出一道界光，貫穿一路上所有敵人（0.65 倍基傷）；每第四刀「斷界」，一刀切到 90 公尺外（1.6 倍基傷），地上留下一道燒 2.5 秒的界痕（每半秒 0.25 倍）！',
    build: ok ? () => { const g = new THREE.Group(), o = M.arms('pjie', (b, m, q) => BB.jieBlade(b, m, q, { L: 1.24, W: 0.165, hl: 0.30 }), { metal: 0.9, rough: 0.22, ns: 9, bump: 0.004, vary: 0.24, env: 0.75, rim: 1.1, rimC: 0x90ffe8, emissive: 0x0c5a4c, ei: 0.45 }, 1, null); g.add(o); return g; } : () => new THREE.Group(),
    swing(C, n) {
      const p = C.fwd(3); C.shoot('MsWave_jie', { x: p.x, y: C.y + 1.8, z: p.z, a: C.a, roll: n % 2 ? 0.45 : -0.45, spd: 96, life: 0.85, R: 6, dmg: C.atk * 0.65, pierce: 1, scale: [7.5, 3, 7] }); C.snd('swordWave'); if (n % 4) return;
      const L = 90, a = C.a, x = C.x, z = C.z; C.fx('biCut_jie', x + Math.sin(a) * 2, C.y + 0.3, z + Math.cos(a) * 2, 1.0, { L, w: 4.6, H: 20, rotY: a }); C.shake(2); C.snd('bossHeavySlam'); strip(C, x, z, a, L, 6).forEach((T) => C.hurt(T, C.atk * 1.6, 1));
      let nx = 0.55, on = 0; C.shoot('BiRift', { x, y: C.y, z, a, life: 2.7, upd: (o, dt) => { if (!on) { on = 1; if (o.mesh.userData.set) o.mesh.userData.set(L, 1.7); } o.mesh.position.set(x, o.y, z); o.mesh.rotation.y = a; if (o.mesh.userData.anim) o.mesh.userData.anim(o.t, sm(o.t / 0.3) * sm((o.life - o.t) / 0.6)); if ((nx -= dt) <= 0) { nx = 0.5; strip(C, x, z, a, L, 2.4).forEach((T) => C.hurt(T, C.atk * 0.25, 1)); } return o.t < o.life; } });
    } });
})();
