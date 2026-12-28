// The bouquet and the basket of chocolates: petals, wrapping paper, ribbon, woven willow and foil.
function Gifts(E) {
  const TAU = Math.PI*2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  let seed = 11; const rnd = () => (seed = seed*16807 % 2147483647)/2147483647;
  // surface f(u, v) -> [x, y, z, tu, tv]; optional matrix
  function surf(nu, nv, f, out, m) {
    const e = .01, sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], g = [];
    const at = (u, v) => { const p = f(u, v); return m ? [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14], p[3], p[4]] : p; };
    for (let i = 0; i <= nu; i++) { g.push([]); for (let j = 0; j <= nv; j++) {
      const u = i/nu, v = j/nv, p = at(u, v), a = sub(at(Math.min(1, u+e), v), at(Math.max(0, u-e), v)), b = sub(at(u, Math.min(1, v+e)), at(u, Math.max(0, v-e))), n = [b[1]*a[2]-b[2]*a[1], b[2]*a[0]-b[0]*a[2], b[0]*a[1]-b[1]*a[0]], l = Math.hypot(...n) || 1;
      g[i].push([p[0], p[1], p[2], n[0]/l, n[1]/l, n[2]/l, p[3] === undefined ? u : p[3], p[4] === undefined ? v : p[4]]);
    } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const q of [g[i][j], g[i+1][j], g[i+1][j+1], g[i][j], g[i+1][j+1], g[i][j+1]]) for (const k of q) out.push(k);
    return out;
  }
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return E.texture(c, true); };

  // ---- a rose: a tight spiral heart, then rings of petals that open and curl outwards ----
  function rose(out, m, r) {
    surf(14, 4, (u, v) => { const a = u*TAU*1.6, q = r*(.14 + .13*u)*(1 - .25*v); return [Math.cos(a)*q, r*(.62 - .5*v), Math.sin(a)*q, .1 + u*.1, .5 - v*.3]; }, out, m);
    [[3, .30, .62, .1], [5, .50, .55, .42], [6, .72, .42, .85], [7, .96, .2, 1.25]].forEach(([n, rad, top, open], ring) => {
      for (let i = 0; i < n; i++) { const a0 = i/n*TAU + ring*.7 + rnd()*.25, wide = TAU/n*.72, w = rnd()*.08;
        surf(6, 6, (u, v) => { const s = 1 - v, x = u*2 - 1, edge = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 2.6)*Math.pow(s, 1.5)*.55)), a = a0 + x*wide*(.45 + .55*Math.sqrt(s));
          const lift = s*edge, out2 = rad*(.35 + .65*Math.pow(lift, .8 + open*.2)) + Math.pow(lift, 5)*.16*open, y = (top + w)*lift - Math.pow(lift, 6)*.16*open; return [Math.cos(a)*out2*r, (y - .12*(1 - lift))*r, Math.sin(a)*out2*r, .1 + ring*.22, .05 + lift*.9]; }, out, m); }
    });
  }
  const leaf = (out, m, l) => surf(4, 7, (u, v) => { const x = u*2 - 1, w = Math.sin(Math.PI*Math.pow(v, .8))*l*.24; return [x*w, -Math.pow(v, 2)*l*.3 + Math.abs(x)*w*.45, v*l, u, v]; }, out, m);
  const HEADS = [[0, .262, 0, 0], [-.058, .243, .022, 1], [.056, .245, .026, 2], [.004, .232, .066, 0], [-.002, .24, -.060, 1], [-.046, .240, -.044, 2], [.050, .243, -.040, 0], [-.052, .212, .068, 2], [.054, .212, .070, 1], [-.092, .212, .0, 0], [.092, .214, -.004, 1], [.0, .196, .104, 1], [.088, .205, -.058, 2], [-.085, .204, -.056, 0]];
  const petals = [[], [], []], green = [], baby = [];
  for (const [x, y, z, c] of HEADS) rose(petals[c], M.chain(M.T(x, y, z), M.RZ(-x*6), M.RX(z*6), M.RY(rnd()*6)), .038 + rnd()*.004);
  for (let i = 0; i < 16; i++) { const a = i/16*TAU + rnd()*.3; leaf(green, M.chain(M.T(Math.sin(a)*.085, .175 + rnd()*.02, Math.cos(a)*.085), M.RY(a), M.RX(-.55 - rnd()*.3)), .075 + rnd()*.02); }
  for (let i = 0; i < 7; i++) { const a = i/7*TAU; surf(5, 6, (u, v) => [Math.cos(u*TAU)*.0032, (v - 1)*.15, Math.sin(u*TAU)*.0032], green, M.chain(M.T(Math.sin(a)*.012, .02, Math.cos(a)*.012), M.RZ(-Math.sin(a)*.12), M.RX(Math.cos(a)*.12))); }
  for (let i = 0; i < 60; i++) { const a = rnd()*TAU, r = .035 + rnd()*.09, y = .272 - r*r*4.6 + rnd()*.018, q = .0042 + rnd()*.002; surf(5, 4, (u, v) => [Math.sin(v*Math.PI)*Math.cos(-u*TAU)*q, Math.cos(v*Math.PI)*q, Math.sin(v*Math.PI)*Math.sin(-u*TAU)*q], baby, M.T(Math.sin(a)*r, y, Math.cos(a)*r)); }
  // two sheets of paper with a rippled edge, folded round the stems
  const sheet = (grow, lift, turn) => surf(72, 12, (u, v) => { const a = -u*TAU + turn, s = 1 - v, p = Math.cos(a*3)*.5 + .5, r = .013 + Math.pow(s, 1.15)*(.098 + grow) + Math.cos(a*9 + 1)*.006*s*s + Math.cos(a*21)*.0018*s; return [Math.cos(a)*r, -.03 + s*(.205 + lift + p*.028) + Math.cos(a*14)*.003*s, Math.sin(a)*r, u, v]; }, []);
  const paper1 = E.mesh(sheet(.014, .0, 0)), paper2 = E.mesh(sheet(.002, .016, .9)), tail = E.mesh(surf(20, 6, (u, v) => { const a = -u*TAU, r = .015 + v*v*.036 + Math.cos(a*7)*.004*v; return [Math.cos(a)*r, -.028 - v*.075, Math.sin(a)*r]; }, []));
  const satin = (() => { const o = [];
    for (const q of [-1, 1]) { surf(12, 5, (u, v) => { const a = u*TAU, x = (1 - Math.cos(a))*.5; return [q*x*.048, Math.sin(a)*.017*(.5 + x), (v - .5)*.018*(.55 + x*.6)]; }, o, M.chain(M.T(0, -.026, .021), M.RZ(q*.28), M.RX(Math.PI/2*0)));
      surf(3, 12, (u, v) => [q*(.006 + v*.03) + (u - .5)*.014*(1 + v*.4), -v*.115, .006*Math.sin(v*7 + q) + .004], o, M.T(0, -.03, .02)); }
    surf(12, 8, (u, v) => { const a = -u*TAU, b = v*Math.PI; return [Math.sin(b)*Math.cos(a)*.009, Math.cos(b)*.011, Math.sin(b)*Math.sin(a)*.008]; }, o, M.T(0, -.026, .024));
    surf(20, 2, (u, v) => [Math.cos(-u*TAU)*.0175, -.017 - v*.02, Math.sin(-u*TAU)*.0175], o); return E.mesh(o); })();
  const ramp = (a, b, c) => canvas(64, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(.45, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalAlpha = .12; g.strokeStyle = a; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i*4 + 2, 0); g.lineTo(i*4, h); g.stroke(); } });
  const roses = petals.map(E.mesh), leaves = E.mesh(green), stars = E.mesh(baby), hues = [ramp('#3c0010', '#a30d27', '#cf2440'), ramp('#a8385a', '#e98aa6', '#f9c6d3'), ramp('#c9a27a', '#f6e4d3', '#fff8f2')];
  const kraft = canvas(256, 256, (g, w, h) => { g.fillStyle = '#fbe6e2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.20)' : 'rgba(150,90,80,.08)'; g.fillRect(rnd()*w, rnd()*h, 1 + rnd()*14, 1); } g.fillStyle = '#d4a955'; g.fillRect(0, 0, w, 5); });
  const tissue = canvas(64, 64, (g, w, h) => { g.fillStyle = '#fffaf6'; g.fillRect(0, 0, w, h); });

  // ---- the basket: willow woven over and under, twisted rim and handle ----
  const HT = .105, wall = (u, v) => { const a = -u*TAU, y = -v*HT, r = .092 + (1 - v)*.030; return [a, y, r]; };
  const weave = E.mesh(surf(168, 40, (u, v) => { const [a, y, r] = wall(u, v), row = Math.floor(v*10), th = Math.sin((v*10 % 1)*Math.PI), over = Math.cos(a*14 + (row % 2)*Math.PI); return [Math.cos(a)*(r + th*.003 + over*.0042*th), y, Math.sin(a)*(r + th*.003 + over*.0042*th), u*12, v*2]; }, []));
  const rope = (path, r, n, twists, out) => surf(n, 10, (u, v) => { const p = path(u), q = path(Math.min(1, u + .01)), b = path(Math.max(0, u - .01)), t = [q[0]-b[0], q[1]-b[1], q[2]-b[2]], l = Math.hypot(...t) || 1, T = t.map(k => k/l), up = Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [T[1]*up[2]-T[2]*up[1], T[2]*up[0]-T[0]*up[2], T[0]*up[1]-T[1]*up[0]], sl = Math.hypot(...s), S = s.map(k => k/sl), N = [S[1]*T[2]-S[2]*T[1], S[2]*T[0]-S[0]*T[2], S[0]*T[1]-S[1]*T[0]], a = v*TAU, k = r*(1 + .22*Math.abs(Math.sin(a*1.5 + u*twists))); return [0, 1, 2].map(i => p[i] + (S[i]*Math.cos(a) + N[i]*Math.sin(a))*k).concat([u*30, v]); }, out);
  const frameMesh = (() => { const o = []; rope(u => [Math.cos(u*TAU)*.124, .001, Math.sin(u*TAU)*.124], .0075, 120, 90, o); rope(u => [Math.cos(u*TAU)*.094, -HT, Math.sin(u*TAU)*.094], .0065, 90, 70, o); rope(u => { const a = u*Math.PI; return [Math.cos(a)*.122, Math.sin(a)*.158, 0]; }, .0068, 80, 75, o); return E.mesh(o); })();
  const willow = canvas(256, 256, (g, w, h) => { g.fillStyle = '#a8743c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(70,38,12,.22)', 'rgba(226,176,104,.22)', 'rgba(120,74,30,.25)'][i % 3]; g.fillRect(rnd()*w, rnd()*h, 8 + rnd()*50, 1 + rnd()*2); } });
  const cloth = E.mesh(surf(96, 8, (u, v) => { const a = -u*TAU, s = 1 - v; const r = v < .5 ? .108 + v*.05 : .133 - (v - .5)*.006 + Math.cos(a*17)*.004*(v - .4); return [Math.cos(a)*r, v < .5 ? -.02 + v*.06 : .012 - (v - .5)*(.075 + Math.abs(Math.cos(a*8.5))*.016), Math.sin(a)*r, u*10, v]; }, []));
  const linen = canvas(128, 128, (g, w, h) => { g.fillStyle = '#fbf4ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62a44'; g.globalAlpha = .55; g.fillRect(0, 74, w, 5); g.fillRect(0, 84, w, 2); g.globalAlpha = .25; g.fillStyle = '#b9a58f'; for (let i = 0; i < 128; i += 4) { g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } });
  const shred = E.mesh((() => { const o = []; for (let i = 0; i < 90; i++) { const a = rnd()*TAU, r = Math.sqrt(rnd())*.1; surf(1, 4, (u, v) => [(u - .5)*.004, Math.sin(v*5 + i)*.008, (v - .5)*.05], o, M.chain(M.T(Math.cos(a)*r, -.03 + rnd()*.012, Math.sin(a)*r), M.RY(rnd()*6), M.RZ(rnd() - .5))); } return o; })());

  // ---- chocolates: wrapped bars with crimped ends, foil balls, an egg ----
  const barMesh = E.mesh(surf(28, 18, (u, v) => { const a = -u*TAU, c = Math.cos(a), s = Math.sin(a), sq = (x, p) => Math.sign(x)*Math.pow(Math.abs(x), p), end = Math.max(0, Math.abs(v - .5) - .41)/.09, flat = 1 - end; return [sq(c, .3)*.5*(1 + end*.06), .5 - v, sq(s, .3)*.5*Math.max(.05, flat) + Math.cos(c*30)*.05*end, s >= 0 ? .25 + c*.25*.98 : .75 - c*.25*.98, v]; }, []));
  const label = (base, band, text, ink, extra) => canvas(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const sh = g.createLinearGradient(0, 0, w/2, 0); sh.addColorStop(0, 'rgba(0,0,0,.18)'); sh.addColorStop(.3, 'rgba(255,255,255,.22)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.2)');
    for (const x of [0, 256]) { g.save(); g.translate(x, 0); if (band) { g.fillStyle = band; g.fillRect(0, 150, 256, 220); } if (extra) extra(g); g.save(); g.translate(128, 256); g.rotate(-Math.PI/2); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 92px system-ui,sans-serif'; g.fillText(text, 0, 0, 330); g.restore(); g.fillStyle = sh; g.fillRect(0, 0, 256, h); g.restore(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 44; i++) { g.fillRect(0, i*1.0, w, .4); } for (const y of [0, h - 44]) for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y, 3, 44); }
  });
  const foil = canvas(256, 256, (g, w, h) => { g.fillStyle = '#c9962f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const x = rnd()*w, y = rnd()*h; g.fillStyle = ['rgba(255,236,160,.35)', 'rgba(110,70,10,.3)', 'rgba(255,214,110,.3)'][i % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd()*30 - 15, y + rnd()*30 - 15); g.lineTo(x + rnd()*30 - 15, y + rnd()*30 - 15); g.fill(); } });
  const ballMesh = E.mesh(surf(24, 18, (u, v) => { const a = -u*TAU, b = v*Math.PI, k = 1 + .035*Math.sin(a*9 + v*8)*Math.sin(b*7) + .02*Math.sin(a*17); return [Math.sin(b)*Math.cos(a)*k, Math.cos(b)*k, Math.sin(b)*Math.sin(a)*k]; }, []));
  const cup = E.mesh(surf(48, 3, (u, v) => { const a = -u*TAU, r = (1.02 - v*.32)*(1 + (u*48 % 2 < 1 ? .05 : -.02)); return [Math.cos(a)*r, -.15 - v*.75, Math.sin(a)*r]; }, []));
  const egg = E.mesh(surf(22, 16, (u, v) => { const a = -u*TAU, b = v*Math.PI, y = Math.cos(b), r = Math.sin(b)*(y > 0 ? .74 - y*.08 : .74); return [Math.cos(a)*r, y, Math.sin(a)*r, u, v]; }, []));
  const eggTex = canvas(256, 256, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.fillStyle = '#ee6a1f'; g.fillRect(0, 118, w, 138); g.fillStyle = '#fff'; g.font = '800 40px system-ui,sans-serif'; g.textAlign = 'center'; for (const x of [64, 192]) g.fillText('Joy', x, 178); g.fillStyle = '#d63a2f'; for (const x of [64, 192]) g.fillText('Kinder', x, 92, 110); });
  const ITEMS = [ // [texture, x, y, z, tilt sideways, tilt back, turn, width, height, depth]
    [label('#c9151f', null, 'KitKat', '#ffffff'), -.062, .035, .034, .34, .10, .2, .046, .125, .015],
    [label('#fff6ea', '#f07a26', 'Kinder', '#d2202c'), -.012, .046, .052, .08, .16, 0, .044, .125, .014],
    [label('#f4efe8', '#2f6fb3', 'Bueno', '#ffffff'), .042, .038, .044, -.22, .14, -.15, .044, .125, .016],
    [label('#5b2482', null, 'Dairy Milk', '#f3dca0'), .070, .034, -.012, -.44, 0, -.6, .056, .125, .013],
    [label('#4a2412', '#ffffff', 'Snickers', '#1d4fa3'), -.036, .046, -.044, .20, -.18, .3, .042, .120, .020],
    [label('#1f1512', '#b98c3c', 'Dark 70%', '#1f1512'), .026, .048, -.050, -.12, -.2, -.2, .052, .125, .012]];
  const PBR = { petal: [0, .62, .12, 9], paper: [0, .7, .3, 5], satin: [0, .32, .05, 6], leaf: [0, .5, .25, 9], willow: [0, .66, .4, 6], wrap: [.0, .26, .06, 7], foil: [1, .24, .12, 14], linen: [0, .85, .2, 9] };
  const K = (pbr, tex) => ({ pbr, tex, keep: true });
  return function (b, k) {
    if (b) {
      roses.forEach((m, i) => E.draw(m, b, '#ffffff', K(PBR.petal, hues[i])));
      E.draw(leaves, b, '#476f34', K(PBR.leaf)); E.draw(stars, b, '#fffdf8', K(PBR.petal));
      E.draw(paper2, b, '#ffffff', K(PBR.paper, tissue)); E.draw(paper1, b, '#ffffff', K(PBR.paper, kraft)); E.draw(tail, b, '#ffffff', K(PBR.paper, kraft)); E.draw(satin, b, '#b3122f', K(PBR.satin));
    }
    if (k) {
      // the matrix is where the handle hangs; the basket sits below it
      const c = M.chain(k, M.T(0, -.158, 0)), at = (x, y, z, ...r) => M.chain(c, M.T(x, y, z), ...r);
      E.draw(weave, c, '#ffffff', K(PBR.willow, willow)); E.draw(frameMesh, c, '#ffffff', K(PBR.willow, willow)); E.draw(E.ball, M.chain(c, M.T(0, -HT, 0), M.S(.092, .006, .092)), '#8a5c2c', K(PBR.willow));
      E.draw(cloth, c, '#ffffff', K(PBR.linen, linen)); E.draw(shred, c, '#f0dcae', K(PBR.paper));
      for (const [t, x, y, z, rz, rx, ry, w, h, d] of ITEMS) E.draw(barMesh, at(x, y, z, M.RY(ry), M.RZ(rz), M.RX(rx), M.S(w, h, d)), '#ffffff', K(PBR.wrap, t));
      for (const [x, z, r] of [[.004, .0, .0205], [-.080, -.012, .020], [.046, .084, .0195], [-.046, .083, .0195], [.088, .034, .019]]) { const y = Math.hypot(x, z) > .07 ? .002 : .02; E.draw(ballMesh, at(x, y, z, M.RY(x*50), M.S(r, r, r)), '#ffffff', K(PBR.foil, foil)); E.draw(cup, at(x, y, z, M.S(r, r, r)), '#5a3019', K(PBR.paper)); }
      E.draw(egg, at(.0, .012, .094, M.RX(.35), M.S(.024, .030, .024)), '#ffffff', K(PBR.wrap, eggTex));
      E.draw(satin, at(.122, .02, 0, M.RY(Math.PI/2), M.T(0, .02, -.006), M.S(1.15, 1.15, 1.15)), '#b3122f', K(PBR.satin));
    }
  };
}
