// Anime-style characters: tall figure, shaped body, painted face, styled hair, cel shading.
function Avatar(E, gifts) {
  // surface of revolution through rings [y, rx, rz, zShift], listed top to bottom
  function lathe(rings, seg = 20) {
    const spline = (a, b, c, d, t) => .5*(2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t*t*t);
    const R = [], n = rings.length - 1;
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const p = [rings[Math.max(0, i-1)], rings[i], rings[i+1], rings[Math.min(n, i+2)]];
      R.push([0, 1, 2, 3].map(j => spline(...p.map(q => q[j] || 0), k/4)));
    }
    R.push([0, 1, 2, 3].map(j => rings[n][j] || 0));
    const y0 = R[0][0], y1 = R[R.length-1][0];
    const point = (i, a) => { const [y, rx, rz, z] = R[i]; return [Math.sin(a)*rx, y, Math.cos(a)*rz + z]; };
    const normal = (i, a) => {
      const u = R[Math.max(0, i-1)], v = R[Math.min(R.length-1, i+1)], r = R[i];
      const slope = (v[1] + v[2] - u[1] - u[2])/2 / Math.min(-1e-4, v[0] - u[0]);
      const x = Math.sin(a)/Math.max(r[1], .02), z = Math.cos(a)/Math.max(r[2], .02), len = Math.hypot(x, z), N = [x/len, -slope, z/len], m = Math.hypot(...N);
      return N.map(q => q/m);
    };
    const out = [], put = (i, j) => { const a = j/seg*Math.PI*2 - Math.PI; out.push(...point(i, a), ...normal(i, a), j/seg, (y0 - R[i][0])/(y0 - y1)); };
    for (let i = 0; i < R.length-1; i++) for (let j = 0; j < seg; j++) { put(i, j); put(i, j+1); put(i+1, j+1); put(i, j); put(i+1, j+1); put(i+1, j); }
    return E.mesh(out);
  }
  const limb = rings => lathe(rings, 18);
  // any surface f(u, v) -> [x, y, z, texU, texV], with u to the right and v downwards seen from outside
  function surf(nu, nv, f, out = []) {
    const e = .004, sub = (p, q) => [p[0]-q[0], p[1]-q[1], p[2]-q[2]];
    const vert = (u, v) => {
      const p = f(u, v), du = sub(f(Math.min(1, u+e), v), f(Math.max(0, u-e), v)), dv = sub(f(u, Math.min(1, v+e)), f(u, Math.max(0, v-e)));
      const n = [dv[1]*du[2] - dv[2]*du[1], dv[2]*du[0] - dv[0]*du[2], dv[0]*du[1] - dv[1]*du[0]], m = Math.hypot(...n);
      return [p[0], p[1], p[2], ...(m > 1e-12 ? n.map(q => q/m) : [0, 1, 0]), p[3] || 0, p[4] || 0];
    };
    const g = []; for (let i = 0; i <= nu; i++) { g.push([]); for (let j = 0; j <= nv; j++) g[i].push(vert(i/nu, j/nv)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const q of [g[i][j], g[i+1][j], g[i+1][j+1], g[i][j], g[i+1][j+1], g[i][j+1]]) for (const k of q) out.push(k);
    return out;
  }
  const TAU = Math.PI*2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a)/(b - a)); return t*t*(3 - 2*t); };
  const bell = (x, w) => Math.exp(-(x*x)/(w*w));

  // ---------- body parts ----------
  const JACKET = [[.56, .045, .045], [.535, .165, .086], [.505, .213, .103], [.46, .224, .113], [.38, .207, .122, .01], [.27, .174, .107, .002], [.17, .148, .094], [.07, .158, .104], [-.03, .188, .134], [-.1, .2, .15]];
  const HEAD = [[.178, .005, .005], [.165, .08, .09], [.115, .13, .145, -.008], [.04, .139, .148, -.006], [-.025, .128, .14], [-.075, .1, .122, .008], [-.112, .057, .092, .022], [-.133, .012, .03, .065]];
  const build = {
    female: {
      torso: lathe([[.55, .035, .035], [.515, .13, .07], [.47, .168, .082], [.40, .14, .093, .008], [.345, .128, .105, .016], [.28, .105, .085, .006], [.19, .083, .07], [.10, .103, .085], [.02, .146, .108, -.005], [-.06, .14, .102], [-.1, .06, .05]], 32),
      thigh: limb([[.02, .035, .035], [-.02, .064, .066], [-.2, .06, .062], [-.4, .044, .048], [-.49, .042, .044]]),
      shin: limb([[.02, .042, .045], [-.1, .052, .056, -.008], [-.24, .042, .044], [-.4, .025, .028], [-.46, .028, .03]]),
      upper: limb([[.035, .03, .03], [0, .055, .055], [-.09, .038, .038], [-.29, .029, .029]]),
      fore: limb([[.01, .029, .029], [-.08, .034, .032], [-.26, .019, .018]]),
      hip: .076, shoulder: .17
    },
    male: {
      torso: lathe(JACKET, 36),
      thigh: limb([[.04, .05, .05], [0, .074, .078], [-.1, .078, .08], [-.2, .073, .076], [-.4, .057, .06], [-.49, .055, .058]]),
      shin: limb([[.02, .056, .058], [-.12, .062, .064, -.006], [-.3, .05, .054], [-.4, .05, .058, .004], [-.452, .053, .064, .008]]),
      upper: limb([[.012, .012, .014], [.0, .036, .042], [-.035, .055, .063], [-.1, .055, .057], [-.29, .045, .046]]),
      fore: limb([[.01, .045, .046], [-.07, .046, .046], [-.225, .036, .035], [-.228, .03, .03]]),
      hip: .097, shoulder: .22
    }
  };
  const collar = lathe([[0, .058, .056], [-.035, .085, .08]], 16), neck = limb([[.1, .037, .037], [0, .042, .042], [-.04, .062, .05]]);

  const digit = lathe([[.0, .5, .5], [-.08, 1, 1], [-.75, .85, .85], [-.95, .6, .6], [-1.03, .05, .05]], 10);
  const palm = lathe([[.16, .5, .7], [.04, .66, 1], [-.18, .78, 1], [-.55, 1, 1], [-.9, .96, .8], [-1.04, .5, .3]], 14);

  // pleated skirt, with a slightly longer lace layer under it
  const skirtAt = (grow, drop) => E.mesh(surf(112, 14, (u, v) => {
    const a = u*TAU - Math.PI, k = v*v*(1.6 - .6*v), fold = Math.cos(a*14 + Math.sin(a*3)*.6)*.075*Math.pow(v, .8);
    const rx = (.09 + .185*Math.pow(v, .78))*(1 + fold) + grow, rz = (.077 + .178*Math.pow(v, .78))*(1 + fold) + grow;
    return [Math.sin(a)*rx, .16 - v*(.55 + drop) + Math.cos(a*14)*.006*k, Math.cos(a)*rz, u, v];
  }));
  const skirt = skirtAt(0, 0), petticoat = skirtAt(-.006, .022);
  // shoes: cross sections along the foot [z, half width, bottom, top]
  const shoeMesh = secs => E.mesh(surf(20, 24, (u, v) => {
    const q = v*(secs.length - 1), i = Math.min(secs.length - 2, q | 0), t = smooth(0, 1, q - i)*.5 + (q - i)*.5, [z, w, b, top] = secs[i].map((x, k) => x + (secs[i+1][k] - x)*t);
    const a = -u*TAU, c = Math.cos(a), n = Math.sin(a), sq = x => Math.sign(x)*Math.pow(Math.abs(x), .75);
    return [sq(c)*w, (b + top)/2 + sq(n)*(top - b)/2, z, u, v];
  }));
  const oxford = shoeMesh([[-.066, .008, -.485, -.44], [-.06, .037, -.498, -.415], [-.02, .043, -.498, -.4], [.03, .046, -.498, -.415], [.08, .051, -.498, -.443], [.13, .044, -.498, -.458], [.158, .026, -.497, -.47], [.166, .004, -.49, -.48]]);
  const sole = shoeMesh([[-.07, .01, -.508, -.494], [-.062, .041, -.508, -.49], [.0, .044, -.508, -.49], [.08, .056, -.508, -.49], [.135, .048, -.508, -.49], [.163, .029, -.508, -.49], [.172, .005, -.508, -.494]]);
  const pump = shoeMesh([[-.046, .006, -.46, -.42], [-.04, .025, -.472, -.41], [-.01, .029, -.476, -.438], [.03, .031, -.488, -.458], [.07, .035, -.5, -.468], [.105, .029, -.502, -.474], [.128, .012, -.502, -.484], [.134, .002, -.498, -.49]]);

  // ---------- sculpted head: nose, eye sockets, lips, chin ----------
  const rings = (() => {
    const sp = (a, b, c, d, t) => .5*(2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t*t*t), out = [], n = HEAD.length - 1;
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const p = [HEAD[Math.max(0, i-1)], HEAD[i], HEAD[i+1], HEAD[Math.min(n, i+2)]]; out.push([0, 1, 2, 3].map(j => sp(...p.map(q => q[j] || 0), k/8))); }
    out.push([0, 1, 2, 3].map(j => HEAD[n][j] || 0)); return out;
  })();
  const ringAt = y => { for (let i = 1; i < rings.length; i++) if (y >= rings[i][0]) { const a = rings[i-1], b = rings[i], t = (a[0] - y)/(a[0] - b[0] || 1); return [1, 2, 3].map(j => a[j] + (b[j] - a[j])*t); } return rings[rings.length-1].slice(1); };
  const headMesh = f => E.mesh(surf(72, 64, (u, v) => {
    // more rows over the face than over the scalp
    const a = (u - .5)*TAU, y = .178 - .311*(v < .2 ? v*2 : .4 + (v - .2)*.75), [rx, rz, z0] = ringAt(clamp(y, -.133, .178));
    const x = Math.sin(a)*rx; let z = Math.cos(a)*rz + z0;
    if (Math.cos(a) > 0) {
      const t = (.03 - y)/.068, nose = t < 0 ? 0 : t < 1 ? Math.pow(t, 1.7) : Math.max(0, 1 - (t - 1)*6);
      z += nose*(f ? .0165 : .021)*bell(x, .007 + .008*clamp(t));
      z -= .0055*bell(Math.abs(x) - .056, .034)*bell(y - .004, .03);
      z += .0035*bell(x, .024)*bell(y + .068, .011) - .002*bell(x, .02)*bell(y + .087, .008) + (f ? .002 : .006)*bell(x, .026)*bell(y + .115, .016);
    }
    return [x*(f ? 1 : 1 + .1*bell(y + .088, .035)), y, z, .5 + a/2.3, (.09 - y)/.215];
  }));
  const heads = { female: headMesh(true), male: headMesh(false) };
  const ear = E.mesh(surf(14, 10, (u, v) => { const a = u*TAU, b = v*Math.PI; return [Math.sin(b)*Math.sin(a), Math.cos(b), Math.sin(b)*Math.cos(a)*(1 - .35*bell(Math.cos(b) + .8, .6))]; }));

  // ---------- hair: strands lying on the head, then falling ----------
  function hairdo(R, turn) {
    const arc = turn*R[1], out = [];
    const pos = (a, s, lift) => {
      const th = Math.min(s/R[1], turn), h = Math.max(0, s - arc), k = 1 + lift/.17;
      return [Math.sin(th)*Math.sin(a)*R[0]*k, .045 + Math.cos(th)*R[1]*k - h, -.012 + Math.sin(th)*Math.cos(a)*R[2]*k, h];
    };
    return {
      pos, out,
      // the smooth cover, combed into strands
      cover(len, fall = p => p, ridge = .004) {
        surf(150, 44, (u, v) => {
          const a = u*TAU, L = len(a > Math.PI ? TAU - a : a, a), s = v*L;
          const p = pos(a, s, (Math.abs(Math.sin(a*13 + Math.sin(a*5))) + .5*Math.abs(Math.sin(a*29)))*ridge*clamp(s/.12));
          return [...fall(p, a, p[3]), u*4 % 1, s/.85];
        }, out);
      },
      // one pointed lock from (a0, s0) to (a1, s1)
      lock(a0, a1, s0, s1, w, lift = .008, flick = 0, fall = p => p) {
        const seed = Math.abs(Math.sin(a0*91 + a1*37 + s1*53))*.85;
        surf(8, 18, (u, v) => {
          const t = v, q = u*2 - 1, s = s0 + (s1 - s0)*t, a = a0 + (a1 - a0)*Math.pow(t, .85);
          const wide = .0016 + w*Math.min(1, .25 + 2.2*t)*Math.pow(1 - Math.pow(Math.min(t, .999), 2.4), .75), R0 = Math.max(.05, Math.sin(Math.min(s/R[1], turn))*R[0]);
          const p = pos(a + q*wide/R0, s, lift*Math.min(1, .3 + 3*t) + .011*(1 - q*q)*(1 - t*.6)*Math.min(1, .2 + 3*t) + .006*Math.sin(Math.PI*t) + flick*t*t);
          return [...fall(p, a, p[3]), seed*.75 + u*.24, s/.85];
        }, out);
      },
      done: () => E.mesh(out)
    };
  }
  // --- hers: long, side parted, softly waved
  const fallF = (p, a, h) => { const k = clamp(h/.5), side = Math.abs(Math.sin(a)); return [p[0]*(1 - .1*k) + Math.sin(k*7 + a*2)*.012*k, p[1], p[2] - .07*smooth(.08, .5, k)*side + .03*k*(1 - side) + Math.cos(k*6.5)*.008*k]; };
  const long = hairdo([.162, .163, .174], 1.65);
  long.cover(b => .2 + .06*smooth(.8, 1.05, b) + .04*smooth(1.08, 1.22, b) + .06*smooth(1.25, 1.6, b) + .26*smooth(1.6, 2, b) + .17*smooth(1.9, 2.7, b) - .03*Math.abs(Math.sin(b*9)), fallF);
  for (const [a0, a1, s0, s1, w] of [[.38, -.98, .06, .315, .036], [.36, -.7, .06, .283, .038], [.35, -.42, .07, .268, .036], [.36, -.14, .08, .254, .033], [.42, .12, .1, .238, .027], [.52, .72, .06, .27, .036], [.55, .98, .07, .312, .034]]) long.lock(a0, a1, s0, s1, w, .009);
  for (const q of [-1, 1]) long.lock(q*.86, q*1.14, .05, .33, .05, .003);
  for (let i = 0; i < 11; i++) { const a = 2 + i*(TAU - 4)/10; long.lock(a, a + Math.sin(i*2.1)*.12, .3, .8 - .05*Math.abs(Math.sin(i*1.7)) - .16*Math.pow(Math.abs(i - 5)/5, 2), .04, .005, .008, fallF); }
  const hairLong = long.done();
  const fallS = (p, a, h) => { const k = clamp(h/.28); return [p[0]*(1 - .13*Math.sin(k*2.4)), p[1], p[2] + .012*Math.sin(k*5)]; };
  const locks = hairdo([.162, .163, .174], 1.65);
  for (const q of [-1, 1]) { locks.lock(q*1.0, q*1.22, .13, .53, .03, .01, .004, fallS); locks.lock(q*.98, q*1.06, .16, .41, .014, .013, .006, fallS); locks.lock(q*1.3, q*1.42, .14, .58, .034, .006, .004, fallS); }
  const hairSides = locks.done();

  // --- his: short, layered, swept to the side
  const short = hairdo([.152, .158, .164], 2.25);
  short.cover(b => .175 + .065*smooth(.85, 1.15, b) + .15*smooth(1.6, 2.2, b) - .012*Math.abs(Math.sin(b*11)), p => p, .003);
  for (let i = 0; i < 11; i++) { const a = 1.62 + i*(TAU - 3.24)/10; short.lock(a, a + .1*Math.sin(i*2), .2, .4 - .06*Math.pow(Math.abs(i - 5)/5, 2), .042, .006, .01); }
  for (let i = 0; i < 11; i++) { const a = 1.15 + i*(TAU - 2.3)/10; short.lock(a - .1, a + .14*Math.sin(i*1.9 + 1), .1, .275, .044, .013, .017); }
  for (let i = 0; i < 9; i++) { const a = .9 + i*(TAU - 1.2)/9; short.lock(a, a + .25, .015, .18, .042, .016, .018); }
  for (const q of [-1, 1]) short.lock(q*.86, q*1.14, .05, .28, .046, .004);
  for (const q of [-1, 1]) short.lock(q*1.25, q*1.3, .17, .325, .022, .004, 0);
  for (const [a0, a1, s0, s1, w, fl] of [[.5, -.95, .05, .278, .036, .008], [.48, -.66, .05, .262, .038, .012], [.46, -.36, .05, .25, .038, .016], [.46, -.06, .06, .236, .036, .02], [.5, .24, .07, .222, .034, .022], [.56, .56, .05, .24, .036, .014], [.6, .9, .06, .268, .035, .008]]) short.lock(a0, a1, s0, s1, w, .014, fl);
  const hairShort = short.done();
  const onHair = (a, s, lift) => long.pos(a, s, lift);

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  // strands and the soft ring of light
  function paintHair(base, dark, light) {
    const [c, g] = canvas(1024, 512);
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, dark); gr.addColorStop(.12, base); gr.addColorStop(.55, base); gr.addColorStop(1, light);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    let n = 3; const rnd = () => (n = n*16807 % 2147483647)/2147483647;
    for (let i = 0; i < 420; i++) { const x = rnd()*1024, l = rnd() < .5; g.globalAlpha = .1 + rnd()*.24; g.strokeStyle = l ? light : dark; g.lineWidth = 1 + rnd()*3; g.beginPath(); g.moveTo(x, rnd()*200); g.lineTo(x + rnd()*8 - 4, 250 + rnd()*262); g.stroke(); }
    // the ring of light, broken up by strands
    for (let x = 0; x < 1024; x += 5) { const m = 88 + Math.sin(x*.06)*5 + rnd()*8, h = 9 + rnd()*15; const b = g.createLinearGradient(0, m - h, 0, m + h); b.addColorStop(0, light + '00'); b.addColorStop(.5, light); b.addColorStop(1, light + '00'); g.globalAlpha = .45 + rnd()*.5; g.fillStyle = b; g.fillRect(x, m - h, 6, h*2); }
    return E.texture(c, true);
  }
  const hairTex = { female: paintHair('#5b2a35', '#38161f', '#b06a62'), male: paintHair('#26232f', '#121017', '#5b5670') };

  // ---------- painted faces ----------
  function paintFace(female, closed, skin) {
    const [c, g] = canvas(1024, 1024); g.fillStyle = skin; g.fillRect(0, 0, 1024, 1024); g.scale(2, 2); g.lineCap = g.lineJoin = 'round';
    const line = (w, col) => { g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const soft = (x, y, r, col, sy = 1) => { g.save(); g.translate(x, y); g.scale(1, sy); const b = g.createRadialGradient(0, 0, 1, 0, 0, r); b.addColorStop(0, col + ')'); b.addColorStop(1, col.replace(/,[^,]*$/, ',0') + ')'); g.fillStyle = b; g.fillRect(-r, -r, 2*r, 2*r); g.restore(); };
    const LASH = female ? '#2b121b' : '#221a24', W = female ? 60 : 53, H = female ? 65 : 45;
    for (const s of [-1, 1]) {
      const cx = 256 + s*89, y = 226, X = d => cx + s*d;   // d grows towards the ear
      soft(256 + s*120, 306, female ? 50 : 44, female ? 'rgba(255,110,130,.42' : 'rgba(235,120,100,.2', .62);
      soft(X(4), y - 34, 56, female ? 'rgba(190,90,90,.24' : 'rgba(150,80,60,.2', .5);
      // brow: a tapered stroke
      const by = female ? 122 : 146, bt = female ? 8 : 14;
      g.fillStyle = female ? '#5a2d33' : '#2a2430'; g.beginPath(); g.moveTo(X(-44), by + 12); g.quadraticCurveTo(X(4), by - 16, X(54), by + 4); g.quadraticCurveTo(X(4), by - 16 + bt*1.5, X(-42), by + 12 + bt); g.closePath(); g.fill();
      if (closed) {
        g.beginPath(); g.moveTo(X(-W), y + 8); g.quadraticCurveTo(X(4), y + H*.72, X(W + 6), y + 2); line(female ? 9 : 8, LASH);
        for (let i = 0; i < (female ? 4 : 1); i++) { const d = W + 2 - i*15; g.beginPath(); g.moveTo(X(d), y + 6 + i*7); g.quadraticCurveTo(X(d + 8), y + 14 + i*7, X(d + 14 - i*2), y + 14 + i*9); line(4.5 - i*.5, LASH); }
        g.beginPath(); g.moveTo(X(-W + 12), y - 12); g.quadraticCurveTo(X(4), y - 4, X(W - 4), y - 16); line(2.5, 'rgba(150,75,70,.55)');
        continue;
      }
      const lid = () => { g.moveTo(X(-W), y + 14); g.bezierCurveTo(X(-W*.72), y - H*.95, X(W*.5), y - H*1.25, X(W + 4), y - 4); };
      g.save(); g.beginPath(); lid(); g.bezierCurveTo(X(W*.86), y + H*.8, X(-W*.3), y + H*1.08, X(-W), y + 14); g.clip();
      const white = g.createLinearGradient(0, y - H, 0, y + H); white.addColorStop(0, '#d5c6d4'); white.addColorStop(.45, '#fffdfc'); white.addColorStop(1, '#fff3f0'); g.fillStyle = white; g.fillRect(cx - 80, y - 80, 160, 160);
      // iris: dark rim, glow below, fine rays, pupil, two lights
      const ix = X(-1), iy = y - (female ? 1 : 3), rx = female ? 41 : 31, ry = female ? 53 : 39;
      const [edge, mid, low] = female ? ['#3a1414', '#8a4326', '#f2b062'] : ['#1d1a20', '#5a3d28', '#c99a5c'];
      oval(ix, iy, rx + 2, ry + 2, edge);
      const ir = g.createLinearGradient(0, iy - ry, 0, iy + ry); ir.addColorStop(0, edge); ir.addColorStop(.45, mid); ir.addColorStop(1, low); oval(ix, iy, rx - 2, ry - 2, ir);
      g.save(); g.beginPath(); g.ellipse(ix, iy, rx - 2, ry - 2, 0, 0, 7); g.clip(); g.globalAlpha = .35;
      for (let i = 0; i < 26; i++) { const an = i/26*Math.PI*2; g.beginPath(); g.moveTo(ix + Math.cos(an)*rx*.45, iy + Math.sin(an)*ry*.45); g.lineTo(ix + Math.cos(an)*rx, iy + Math.sin(an)*ry); line(1.6, i % 2 ? low : edge); }
      g.globalAlpha = 1; soft(ix, iy + ry*.62, rx*.95, 'rgba(255,225,160,.75', .6); g.restore();
      oval(ix, iy, rx*.42, ry*.44, '#150a10');
      g.fillStyle = 'rgba(50,15,35,.34)'; g.beginPath(); lid(); g.bezierCurveTo(X(W*.5), y - H*.62, X(-W*.72), y - H*.36, X(-W), y + 14); g.fill();
      oval(ix - 9, iy - ry*.42, rx*.32, ry*.27, '#fff'); oval(ix + 10, iy + ry*.36, rx*.16, ry*.13, 'rgba(255,255,255,.9)');
      g.restore();
      // upper lashes: thick in the middle, ending in a wing
      g.fillStyle = LASH; g.beginPath(); lid(); g.lineTo(X(W + (female ? 19 : 9)), y - (female ? 19 : 10));
      g.bezierCurveTo(X(W*.6), y - H*1.25 - (female ? 15 : 9), X(-W*.74), y - H*.95 - (female ? 9 : 6), X(-W), y + 14); g.fill();
      if (female) for (let i = 0; i < 3; i++) { const d = W - 4 - i*15, yy = y - 20 - i*13; g.beginPath(); g.moveTo(X(d), yy); g.quadraticCurveTo(X(d + 11), yy - 5, X(d + 15 - i*3), yy - 15); line(4 - i*.6, LASH); }
      g.beginPath(); g.moveTo(X(-W*.7), y - H*.92 - 6); g.quadraticCurveTo(X(4), y - H*1.5, X(W*.92), y - H*.82 - 8); line(2.4, 'rgba(140,65,65,.6)');
      g.beginPath(); g.moveTo(X(W - 2), y + 8); g.quadraticCurveTo(X(W*.55), y + H*.88, X(-W*.1), y + H*.93); line(female ? 3 : 2.4, 'rgba(120,55,55,.75)');
    }
    // nose: a touch of shadow under the tip, light on it
    g.beginPath(); g.moveTo(247, 305); g.quadraticCurveTo(256, 311, 266, 305); line(3, 'rgba(170,85,75,.65)');
    soft(256, 288, 9, 'rgba(255,255,255,.5');
    if (female) {
      soft(256, 398, 26, 'rgba(190,90,90,.3', .4);
      const lip = g.createLinearGradient(0, 364, 0, 394); lip.addColorStop(0, '#c23d5a'); lip.addColorStop(.45, '#d9546d'); lip.addColorStop(1, '#ee8294');
      g.fillStyle = lip; g.beginPath(); g.moveTo(224, 373); g.bezierCurveTo(238, 368, 247, 361, 256, 367); g.bezierCurveTo(265, 361, 274, 368, 288, 373); g.bezierCurveTo(276, 395, 236, 395, 224, 373); g.fill();
      g.beginPath(); g.moveTo(222, 372); g.quadraticCurveTo(240, 379, 256, 376); g.quadraticCurveTo(272, 379, 290, 372); line(2.8, '#8e2440');
      oval(262, 385, 11, 2.8, 'rgba(255,255,255,.6)');
    } else {
      soft(256, 392, 26, 'rgba(150,75,60,.32', .35);
      g.fillStyle = 'rgba(200,100,90,.5)'; g.beginPath(); g.moveTo(226, 374); g.quadraticCurveTo(256, 364, 286, 374); g.quadraticCurveTo(256, 392, 226, 374); g.fill();
      g.beginPath(); g.moveTo(220, 371); g.quadraticCurveTo(256, 384, 292, 370); line(4, '#7d3a3a');
    }
    return E.texture(c, true);
  }
  const SKIN = { female: '#ffdcc9', male: '#f3c7a6' };
  const faces = {};
  for (const sex of ['female', 'male']) faces[sex] = [paintFace(sex === 'female', false, SKIN[sex]), paintFace(sex === 'female', true, SKIN[sex])];

  const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i+2), 16)*k))).toString(16).padStart(2, '0')).join('');

  // ---------- clothes, painted once for each colour ----------
  const FEM = [[.55, .035], [.515, .13], [.47, .168], [.40, .14], [.345, .128], [.28, .105], [.19, .083], [.10, .103], [.02, .146], [-.06, .14], [-.1, .06]];
  // paints in metres on the front (or back) of a body
  const fine = rows => { const out = [], n = rows.length - 1, sp = (a, b, c, d, t) => .5*(2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t*t*t);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const p = [rows[Math.max(0, i-1)], rows[i], rows[i+1], rows[Math.min(n, i+2)]]; out.push([0, 1].map(j => sp(...p.map(q => q[j]), k/4))); }
    return [...out, rows[n]]; };
  function tailor(rows, top, bottom) {
    rows = fine(rows);
    const [c, g] = canvas(1024, 1024);
    const width = y => { for (let i = 1; i < rows.length; i++) if (y >= rows[i][0]) { const a = rows[i-1], b = rows[i]; return a[1] + (b[1] - a[1])*(a[0] - y)/(a[0] - b[0]); } return rows[rows.length-1][1]; };
    const pt = (x, y) => [512 + Math.asin(clamp(x/width(y), -1, 1))/TAU*1024, (top - y)/(top - bottom)*1024];
    const path = (pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => { const next = pts[i+1] || (close && pts[0]); g[i ? 'lineTo' : 'moveTo'](...pt(x, y)); if (next) for (let k = 1; k < 24; k++) g.lineTo(...pt(x + (next[0] - x)*k/24, y + (next[1] - y)*k/24)); }); if (close) g.closePath(); };
    return { c, g, pt, fill: (pts, col) => { path(pts, true); g.fillStyle = col; g.fill(); }, line: (pts, w, col) => { path(pts); g.lineWidth = w; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; g.stroke(); }, dot: (x, y, r, col) => { g.beginPath(); g.arc(...pt(x, y), r, 0, 7); g.fillStyle = col; g.fill(); } };
  }
  const cache = {};
  const once = (k, make) => cache[k] || (cache[k] = make());
  const isRed = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i+2), 16)); return r > g*1.5 && r > b*1.2; };
  const suit = col => once('suit' + col, () => {
    const p = tailor(JACKET, .56, -.1), g = p.g, dark = shade(col, .72), edge = shade(col, .5), tie = isRed(col) ? '#24345c' : '#8a2340';
    g.fillStyle = col; g.fillRect(0, 0, 1024, 1024);
    g.globalAlpha = .05; g.fillStyle = '#fff'; for (let x = 0; x < 1024; x += 16) g.fillRect(x, 0, 2, 1024); g.globalAlpha = 1;
    p.fill([[-.052, .555], [-.075, .53], [-.004, .235], [.004, .235], [.075, .53], [.052, .555]], '#f8f5ef');
    p.line([[-.03, .5], [-.02, .4]], 3, '#d9d2cc'); p.line([[.03, .5], [.02, .4]], 3, '#d9d2cc');
    p.fill([[-.014, .535], [.014, .535], [.01, .505], [-.01, .505]], shade(tie, .85));
    p.fill([[-.01, .505], [.01, .505], [.021, .3], [0, .25], [-.021, .3]], tie);
    for (let y = .48; y > .3; y -= .035) p.line([[-.013, y], [.013, y + .016]], 4, shade(tie, 1.5));
    for (const q of [-1, 1]) {
      p.fill([[q*.055, .555], [q*.105, .54], [q*.122, .455], [q*.092, .448], [q*.1, .425], [q*.004, .225], [q*.012, .28], [q*.074, .525]], dark);
      p.line([[q*.105, .54], [q*.122, .455], [q*.092, .448], [q*.1, .425], [q*.004, .225]], 4, edge); p.line([[q*.074, .525], [q*.004, .232]], 3, edge);
      p.line([[q*.045, .02], [q*.125, .03]], 9, dark); p.line([[q*.045, .012], [q*.125, .022]], 3, edge);
      p.line([[q*.09, .36], [q*.082, .2], [q*.09, .04]], 2.5, dark);
    }
    p.line([[.003, .225], [.004, .05], [-.018, -.1]], 4, edge);
    for (const y of [.205, .115]) { p.dot(-.012, y, 9, '#c9a045'); p.dot(-.013, y + .002, 4, '#f1d68c'); }
    p.fill([[.095, .375], [.145, .383], [.145, .39], [.13, .412], [.118, .394], [.106, .408], [.096, .383]], '#fbf8f2'); p.line([[.093, .373], [.147, .382]], 4, edge);
    g.fillStyle = edge; g.fillRect(0, 130, 2, 894); g.fillRect(1022, 130, 2, 894);
    return E.texture(p.c, true);
  });
  const bodice = col => once('dress' + col, () => {
    const p = tailor(FEM, .55, -.1), g = p.g, dark = shade(col, .74), light = shade(col, 1.25);
    g.fillStyle = SKIN.female; g.fillRect(0, 0, 1024, 1024);
    // rounded neckline in front, higher at the back
    const neck = u => { const a = Math.abs(u - .5)*TAU; return .455 + .05*smooth(.25, 1.1, a); }, Y = y => (.55 - y)/.65*1024;
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 1024); for (let i = 0; i <= 128; i++) g.lineTo(i*8, Y(neck(i/128))); g.lineTo(1024, 1024); g.fill();
    for (let i = 0; i < 64; i++) { const u = (i + .5)/64; g.beginPath(); g.arc(u*1024, Y(neck(u)) + 2, 10, 0, 7); g.fillStyle = '#fff6ee'; g.fill(); g.lineWidth = 2; g.strokeStyle = shade(col, .9); g.stroke(); }
    const chain = []; for (let i = -16; i <= 16; i++) { const x = i*.0075; chain.push([x, .478 + 5*x*x]); }
    p.line(chain, 4, '#d9a441'); p.line(chain, 1.6, '#fff0b8');
    p.fill([[0, .462], [.009, .4715], [.0065, .477], [0, .474], [-.0065, .477], [-.009, .4715]], '#e8405f');
    for (const q of [-1, 1]) { p.line([[q*.085, .44], [q*.062, .34], [q*.04, .2], [q*.05, .05]], 3.5, dark); p.line([[q*.081, .44], [q*.058, .34], [q*.036, .2]], 2, light); }
    for (let y = .42; y > .22; y -= .034) { p.dot(0, y, 7, '#fff8ee'); p.dot(-.0015, y + .0015, 3, '#ffffff'); }
    return E.texture(p.c, true);
  });
  const skirtCloth = col => once('skirt' + col, () => {
    const [c, g] = canvas(1024, 512), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, shade(col, .86)); gr.addColorStop(.35, col); gr.addColorStop(1, shade(col, 1.12)); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 14; i++) { const x = (i + .5)/14*1024, b = g.createLinearGradient(x - 18, 0, x + 18, 0); b.addColorStop(0, shade(col, .6) + '00'); b.addColorStop(.5, shade(col, .6) + 'aa'); b.addColorStop(1, shade(col, .6) + '00'); g.fillStyle = b; g.beginPath(); g.moveTo(x - 3, 20); g.lineTo(x + 3, 20); g.lineTo(x + 18, 512); g.lineTo(x - 18, 512); g.fill(); }
    g.fillStyle = '#f3d9a0'; g.fillRect(0, 462, 1024, 5); g.fillRect(0, 474, 1024, 2);
    return E.texture(c, true);
  });
  const lace = once('lace', () => { const [c, g] = canvas(1024, 512); g.fillStyle = '#fff6ee'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#e9cfc8'; for (let x = 0; x < 1024; x += 16) { g.beginPath(); g.arc(x + 8, 496, 4, 0, 7); g.fill(); } return E.texture(c, true); });

  // shoulder and elbow angles that bring the hand to a point (seen from the body: x to the side, y up, z forward)
  function armTo(B, sx, [x, y, z]) {
    const up = .29, low = .275, tx = x - sx*B.shoulder, ty = y - .47, down = Math.hypot(tx, ty), L = Math.min(up + low - .004, Math.hypot(down, z));
    const e = -Math.acos(Math.max(-1, Math.min(1, (L*L - up*up - low*low)/(2*up*low)))), vy = -up - low*Math.cos(e), vz = -low*Math.sin(e);
    return [Math.atan2(z, -down) - Math.atan2(vz, vy), sx*Math.atan2(tx, -ty), e];
  }
  // the gifts remember where they are, so they pass from hand to hand and swing a little instead of jumping
  const thing = { flowers: {}, basket: {} }, ease = t => { t = clamp(t); return t*t*(3 - 2*t); };
  function hold(a, now, fist, arm, k) {
    const has = q => a.carry === true || a.carry === q, side = [Math.cos(a.a)*k, 0, -Math.sin(a.a)*k], ahead = [Math.sin(a.a), 0, Math.cos(a.a)];
    const two = a.pose === 'smell' || (a.pose === 'give' && a.offer === 'flowers'), byHandle = a.pose === 'give' && a.offer === 'basket' && a.who === 'host', out = {};
    const want = { flowers: { p: fist, r: [a.pose === 'smell' ? -.05 : two ? .30 : .12, -k*(two ? .05 : .2)] }, basket: { p: byHandle ? fist : arm.map((v, i) => v + side[i]*.035 - (i === 1 ? .03 : 0)), r: [0, 0] } };
    for (const q of ['flowers', 'basket']) {
      if (!has(q)) continue;
      const g = thing[q], w = want[q];
      if (!g.p || now - g.at > 400 || Math.hypot(g.p[0] - w.p[0], g.p[2] - w.p[2]) > 2) Object.assign(g, { p: w.p, r: w.r, who: a.who, k: 1, sw: [0, 0], at: now, a: a.a });
      if (g.who !== a.who) Object.assign(g, { who: a.who, k: 0, from: g.p, r0: g.r, a0: g.a });
      const dt = Math.min(.05, (now - g.at)/1000), old = g.p; g.at = now; g.k = Math.min(1, g.k + dt/1.0);
      const c = ease(g.k), m = q === 'flowers' ? ease(g.k/.3) : c, turn = Math.atan2(Math.sin(a.a - (g.a0 || 0)), Math.cos(a.a - (g.a0 || 0)));
      if (g.k < 1) { g.p = w.p.map((v, i) => g.from[i] + (v - g.from[i])*m); g.a = g.a0 + turn*c; g.r = w.r.map((v, i) => g.r0[i] + (v - g.r0[i])*c); } else { g.p = w.p; g.r = w.r; g.a = a.a; }
      if (dt) { const mv = g.p.map((v, i) => (v - old[i])/dt), dot = d => mv[0]*d[0] + mv[2]*d[2]; [dot(ahead), dot(side)*k].forEach((v, i) => g.sw[i] += (Math.max(-.16, Math.min(.16, v*.1)) - g.sw[i])*Math.min(1, dt*5)); }
      const b = q === 'basket' ? 1 : .15;
      out[q] = M.chain(M.T(...g.p), M.RY(a.a), M.RX(g.sw[0]*b), M.RZ(-g.sw[1]*b), M.RY(g.a - a.a), M.RX(g.r[0]), M.RZ(g.r[1]));
    }
    gifts(out.flowers, out.basket);
  }

  // ---------- posing and drawing ----------
  return function draw(a, now, shadow) {
    const f = a.info.gender === 'female', B = build[f ? 'female' : 'male'];
    const top = a.info.color, sex = f ? 'female' : 'male', skin = SKIN[sex], hair = { tex: hairTex[sex], edge: f ? '#2b0f18' : '#0d0b16', line: .0042 }, legs = '#262c45', shoe = f ? shade(top, .8) : '#4d2b1e';
    const list = [];
    const P = (mesh, m, color, opt) => list.push([mesh, m, color, opt]);
    const at = (base, x, y, z, sx, sy = sx, sz = sx) => M.chain(base, M.T(x, y, z), M.S(sx, sy, sz));

    E.draw(E.quad, M.chain(M.T(a.x, .012, a.z), M.RX(-Math.PI/2), M.S(.95, .95, 1)), '#ffffff', { tex: shadow, blend: true, flat: true });
    const s = Math.sin(a.phase), w = a.speed;
    let legL = s*.55*w, legR = -s*.55*w, kneeL = Math.max(0, -Math.cos(a.phase))*w*.9, kneeR = Math.max(0, Math.cos(a.phase))*w*.9;
    let armL = -s*.45*w, armR = s*.45*w, outL = .1, outR = .1, elbL = -.25*w - .1, elbR = elbL;
    // holding hands: the inner arm reaches to the middle and stays still
    // (the angle is chosen so both hands meet half way between the two)
    const reach = f ? .215 : .14;
    if (a.hold > 0) { armR = -.03; outR = reach; elbR = -.03; }
    if (a.hold < 0) { armL = -.03; outL = reach; elbL = -.03; }
    // keep a free hand clear of the dress
    if (f && a.pose !== 'sit') { if (!(a.hold < 0)) outL = .21; if (!(a.hold > 0)) outR = .21; }
    let bob = Math.abs(Math.cos(a.phase))*.035*w + Math.sin(now/600)*.005, lean = 0, tilt = f ? .05 : 0, sway = 0, spin = 0, y = 0, curl = 0;
    if (a.pose === 'sit') { y = -.39; legL = legR = -1.5; kneeL = kneeR = 1.5; armL = armR = -.45; elbL = elbR = -.6; tilt = a.who === 'host' ? -.12 : .12; }
    // arms go around the other body: one partner holds high on the back, the other low at the waist
    if (a.pose === 'hug' || a.pose === 'kiss') {
      const k = Math.min(1, a.t*2), hugging = a.pose === 'hug', high = (a.who === 'host') === hugging;
      armL = armR = (high ? -1.48 : -1.0)*k; outL = outR = (f && !high ? .46 : .27)*k; elbL = elbR = -.2*k; curl = (f && !high ? .34 : .62)*k;
      lean = (hugging ? .04 : .07)*k; tilt = (hugging ? .22 : .07)*k; bob = 0;
    }
    if (a.pose === 'dance') { const b = a.t*5; sway = Math.sin(b)*.18; bob = Math.abs(Math.sin(b))*.09; armL = -1.4 + Math.sin(b)*.9; armR = -1.4 - Math.sin(b)*.9; outL = outR = .5; elbL = elbR = -.9; legL = Math.max(0, Math.sin(b))*-.4; legR = Math.max(0, -Math.sin(b))*-.4; kneeL = -legL*1.6; kneeR = -legR*1.6; spin = Math.sin(a.t*1.3)*.6; }
    if (a.pose === 'wave') { armR = -.2; outR = 2.5; elbR = Math.sin(a.t*12)*.45; tilt = .12; }

    // ballroom hold: the lead's hand on the follower's back, hers on his shoulder, the other two hands clasped
    let curlL = curl, curlR = curl;
    if (a.pose === 'waltz') {
      const k = Math.min(1, a.t*1.6), step = Math.sin(a.t*Math.PI*1.3)*.2*k;
      const [l, r] = a.lead ? [[-1.09, -.15, -.25, .41], [.13, .94, -2.22, .48]] : [[.22, 1.11, -2.09, .56], [-.72, .05, -1.91, .44]];
      [armL, outL, elbL, curlL] = l.map(v => v*k); [armR, outR, elbR, curlR] = r.map(v => v*k);
      legL = -step; legR = step; kneeL = Math.max(0, legL)*1.3; kneeR = Math.max(0, legR)*1.3;
      bob = Math.abs(step)*.16; tilt = a.lead ? .04 : .12; lean = 0; sway = 0;
    }

    // watching the sky: her head on his shoulder, an arm behind each other's back
    let roll = 0, sink = 0;
    if (a.pose === 'rest') {
      const k = Math.min(1, a.t*.8), e = k*k*(3 - 2*k), s = a.restSide;
      const inner = [.5, a.leaner ? .5 : .55, -.2, -.55].map(v => v*e);
      if (s < 0) [armL, outL, elbL, curlL] = inner; else [armR, outR, elbR, curlR] = inner;
      if (a.leaner) { roll = -s*.13*e; tilt = -s*.44*e; sink = .035*e; } else { tilt = -s*.1*e; }
      legL = legR = kneeL = kneeR = 0; bob = 0; sway = 0; lean = 0;
    }

    // she carries her gifts on the arm that is not in his hand; he holds them in the matching arm before that
    const cs = a.who === 'host' ? 1 : -1, dancing = a.pose === 'dance' || a.pose === 'waltz';
    const size = f ? .965 : 1.01, handing = a.pose === 'give' || a.pose === 'smell';
    let nodding = 0;
    if (a.carry && !dancing) {
      const [sw, o, e] = a.pose === 'hug' || a.pose === 'kiss' ? [-.45, .68, -.95] : [-.2, .34, -1.3];
      if (cs < 0) { armL = sw; outL = o; elbL = e; curlL = 0; } else { armR = sw; outR = o; elbR = e; curlR = 0; }
    }
    if (handing) {
      const giver = a.who === 'host', mid = (a.mate ? Math.hypot(a.mate.x - a.x, a.mate.z - a.z) : .74)/2/size, has = q => a.carry === true || a.carry === q;
      const H = y => y/size - .99, put = (sx, x, y, z) => { const [q, o, e] = armTo(B, sx, [x, H(y), z]); if (sx < 0) { armL = q; outL = o; elbL = e; curlL = 0; } else { armR = q; outR = o; elbR = e; curlR = 0; } };
      if (a.pose === 'smell') {
        const q = ease((a.t - .1)/.9)*(1 - ease((a.t - 2)/.6));
        put(cs, cs*.11, 1.13 + .24*q, .28 - .04*q); put(-cs, -cs*.02, 1.09 + .24*q, .28 - .04*q); nodding = .1 + .2*q;
      } else if (a.offer === 'flowers') {
        // the stems pass from his hands to hers in the space between them
        if (giver) { put(cs, cs*.12, 1.12, has('flowers') ? mid - .03 : mid - .12); nodding = .08; }
        else { const z = has('flowers') ? .27 : mid - .05; put(cs, cs*.12, 1.17, z); put(-cs, -cs*.01, 1.10, z); nodding = .18; }
      } else {
        const mine = has('basket');
        if (giver) { put(cs, cs*.13, 1.10, mine ? mid - .02 : mid - .14); nodding = .08; }
        else if (!mine) { put(cs, cs*.22, 1.16, .24); put(-cs, -cs*.02, 1.10, mid - .06); nodding = .2; }
        else nodding = .12;
      }
    }
    // hands glide between these poses instead of jumping
    const L = [armL, outL, elbL, armR, outR, elbR, nodding];
    if (handing) a.soft = now + 900;
    if (a.soft > now && a.arms) { const k = 1 - Math.exp(-Math.min(.05, Math.max(0, now - a.armsAt)/1000)*7); a.arms = L.map((v, i) => a.arms[i] + (v - a.arms[i])*k); [armL, outL, elbL, armR, outR, elbR, nodding] = a.arms; } else a.arms = L;
    a.armsAt = now;

    const root = M.chain(M.T(a.x, y + bob, a.z), M.RY(a.a + spin), M.RZ(sway*.5), M.S(size, size, size));
    for (const [sx, swing, knee] of [[-1, legL, kneeL], [1, legR, kneeR]]) {
      const thigh = M.chain(root, M.T(sx*B.hip, .99, 0), M.RX(swing));
      P(B.thigh, thigh, f ? skin : legs);
      const shin = M.chain(thigh, M.T(0, -.48, 0), M.RX(knee));
      P(E.ball, at(shin, 0, 0, 0, f ? .041 : .055), f ? skin : legs);
      P(B.shin, shin, f ? skin : legs);
      if (f) {
        P(pump, shin, shoe, { line: .004 });
        P(E.tube(.011, .0055), at(shin, 0, -.45, -.034, 1, .057, 1), shoe, { line: .004 });
        P(E.ball, at(shin, 0, -.462, .062, .009, .006, .009), '#f3d38a', { flat: true, ink: false });
      } else {
        P(oxford, shin, shoe, { line: .004 }); P(sole, shin, '#241712', { line: .004 });
        for (let i = 0; i < 3; i++) P(E.box, M.chain(shin, M.T(0, -.426 - i*.0125, .042 + i*.019), M.RX(.6), M.S(.034, .004, .005)), '#1f110b', { ink: false });
      }
    }
    const body = M.chain(root, M.T(0, .99 - sink, 0), M.RX(lean), M.RZ(roll - sway*.6));
    P(B.torso, body, '#ffffff', { tex: f ? bodice(top) : suit(top), edge: shade(top, .35) });
    if (f) {
      // the skirt follows the legs so they stay inside it
      const hem = M.chain(body, M.RX(a.pose === 'sit' ? -1.45 : (legL + legR)/2), a.pose === 'sit' ? M.S(.86, 1.08, .54) : M.S(1, 1, 1));
      P(petticoat, hem, '#ffffff', { tex: lace, edge: '#8a5a5a', line: .003 });
      P(skirt, hem, '#ffffff', { tex: skirtCloth(top), edge: shade(top, .35) });
      // satin sash with a bow at the back
      const satin = shade(top, .62);
      P(E.tube(1, 1), at(body, 0, .212, 0, .0905, .052, .077), satin);
      P(E.tube(1, 1), at(body, 0, .164, 0, .0925, .005, .079), '#f3d38a', { flat: true, ink: false });
      for (const q of [-1, 1]) {
        P(E.ball, M.chain(body, M.T(q*.042, .195, -.09), M.RZ(q*.25), M.S(.044, .026, .016)), satin);
        P(E.ball, M.chain(body, M.T(q*.026, .115, -.108), M.RZ(q*.2), M.RX(.28), M.S(.017, .075, .006)), satin);
      }
      P(E.ball, at(body, 0, .195, -.096, .014, .018, .013), shade(top, .8));
    } else {
      P(E.ball, at(body, 0, -.03, 0, .15, .13, .1), legs);
    }
    P(neck, at(body, 0, .55, 0, f ? .9 : 1.12, 1, f ? .9 : 1.12), skin);
    if (!f) {
      P(collar, at(body, 0, .583, -.002, 1, 1.15, 1), '#fbf8f2', { edge: '#8d8790', line: .003 });
      for (const q of [-1, 1]) P(E.ball, M.chain(body, M.T(q*.03, .54, .073), M.RZ(-q*.85), M.RX(-.5), M.S(.013, .032, .006)), '#ffffff', { edge: '#8d8790', line: .003 });
    }

    for (const [sx, swing, out, elb] of [[-1, armL, outL, elbL], [1, armR, outR, elbR]]) {
      const arm = M.chain(body, M.T(sx*B.shoulder, .47, 0), M.RZ(sx*out), M.RX(swing));
      if (f) {
        P(E.ball, at(arm, 0, -.018, 0, .064, .068, .063), top);
        P(E.tube(1, 1.03), at(arm, 0, -.07, 0, .046, .014, .046), '#fff6ee', { edge: '#8a5a5a', line: .003 });
      }
      P(B.upper, arm, f ? skin : top);
      const fore = M.chain(arm, M.T(0, -.29, 0), a.pose === 'wave' && sx > 0 ? M.RZ(elb) : M.chain(M.RZ(-sx*(sx < 0 ? curlL : curlR)), M.RX(elb)));
      if (a.carry && !dancing && sx === cs) {
        const h = M.chain(fore, M.T(0, -.30, 0)), m = M.chain(fore, M.T(0, -.13, 0));
        if (!E.mirror) hold(a, now, [h[12], h[13], h[14]], [m[12], m[13], m[14]], sx);
      }
      P(E.ball, at(fore, 0, 0, 0, f ? .028 : .04), f ? skin : top);
      P(B.fore, fore, f ? skin : top);
      if (!f) {
        P(E.tube(1, 1), at(fore, 0, -.222, 0, .0315, .026, .0305), '#fbf8f2', { edge: '#8d8790', line: .003 });
        P(E.ball, at(fore, sx*.036, -.205, 0, .005), '#e0bd63', { ink: false });
      }
      // hand: palm, four jointed fingers and a thumb
      const holding = a.hold*sx > 0, waving = a.pose === 'wave' && sx > 0, around = a.pose === 'hug' || a.pose === 'kiss' || a.pose === 'waltz';
      const turn = waving ? 0 : holding ? sx*1.15 : -sx*(around ? 1.5 : .6);
      const grip = a.carry && !dancing && (sx === cs || a.pose === 'smell'), bend = waving ? .04 : grip || holding ? .95 : around ? .28 : .22;
      const side = holding ? -sx : sx, k = f ? 1.04 : 1.22, fine = { line: .003 };
      const hand = M.chain(fore, M.T(0, -.254, 0), M.RY(turn), M.S(k, k, k));
      P(E.ball, at(fore, 0, -.257, 0, f ? .0195 : .025, .024, f ? .0185 : .023), skin, fine);
      P(palm, M.chain(hand, M.S(.027, .056, .0135)), skin, fine);
      for (let i = 0; i < 4; i++) {
        const q = 1.5 - i, len = [.046, .054, .058, .049][i], spread = waving ? .16 : .035;
        const base = M.chain(hand, M.T(side*q*.0128, -.05, 0), M.RZ(side*q*spread), M.RX(-bend*.7));
        P(digit, M.chain(base, M.S(.0068, len*.58, .0072)), skin, fine);
        P(digit, M.chain(base, M.T(0, -len*.54, 0), M.RX(-bend), M.S(.0062, len*.5, .0065)), skin, fine);
      }
      const thumb = M.chain(hand, M.T(side*.02, -.012, .004), M.RZ(side*(waving ? .8 : .48)), M.RX(-bend*.5));
      P(digit, M.chain(thumb, M.S(.0092, .033, .0095)), skin, fine);
      P(digit, M.chain(thumb, M.T(0, -.03, 0), M.RZ(-side*.22), M.RX(-bend*.5), M.S(.0076, .025, .008)), skin, fine);
    }

    // while dancing the gifts wait on the ground beside them
    if (a.carry && dancing && a.aside && !E.mirror) { thing.flowers.p = thing.basket.p = null; gifts(M.chain(M.T(a.aside[0] + .24, .11, a.aside[1]), M.RZ(-.3)), M.T(a.aside[0], .263, a.aside[1])); }

    // ---------- head ----------
    // for a kiss the taller one bends down and the other lifts their chin, so the lips really meet
    let nod = nodding, reachIn = 0;
    if (a.pose === 'kiss') {
      const k = Math.min(1, a.t*1.6), mixed = a.mate && (a.mate.info.gender === 'female') !== f;
      [nod, reachIn] = mixed ? (f ? [-.275, .016] : [.27, .04]) : [0, f ? .028 : .016];
      nod *= k; reachIn *= k; tilt = (a.who === 'host' ? .05 : -.05)*k;
    }
    const hd = M.chain(body, M.T(0, .76, reachIn), M.RX(nod), M.RZ(tilt), M.T(0, -.06, 0), M.S(f ? 1.07 : 1.08, 1.08, f ? 1.06 : 1.08), M.T(0, .07, 0));
    const blink = (now + (f ? 1700 : 0)) % 4200 < 140, closed = blink || a.pose === 'kiss' || a.pose === 'hug';
    P(heads[sex], hd, '#ffffff', { tex: faces[sex][closed ? 1 : 0], edge: '#8a4a42', line: .004 });
    for (const q of [-1, 1]) {
      const e = M.chain(hd, M.T(q*.136, -.012, -.012), M.RY(q*.35), M.RZ(-q*.12));
      P(ear, M.chain(e, M.S(.014, .036, .024)), skin, { line: .004 });
      P(ear, M.chain(e, M.T(q*.008, .002, .004), M.S(.009, .023, .014)), shade(skin, .82), { ink: false });
    }
    if (f) {
      P(hairLong, hd, '#ffffff', hair);
      P(hairSides, a.pose === 'kiss' ? M.chain(hd, M.T(0, 0, -.085)) : hd, '#ffffff', hair);
      for (const q of [-1, 1]) P(E.ball, at(hd, q*.141, -.062, .0, .0085, .012, .0085), '#fff6ea', { line: .002 });
      // blossoms pinned in her hair
      for (const [an, s0, k] of [[1.0, .172, 1], [1.17, .215, .72], [.86, .205, .6]]) {
        const p = onHair(an, s0, .024), m = M.chain(hd, M.T(p[0], p[1], p[2]), M.RY(an), M.RX(-.35), M.S(k, k, k));
        for (let i = 0; i < 5; i++) P(E.ball, M.chain(m, M.RZ(i*Math.PI*.4), M.T(0, .02, 0), M.RX(.35), M.S(.0145, .02, .006)), i % 2 ? '#ffd3e0' : '#ffc2d4', { edge: '#b8587a', line: .0022 });
        P(E.ball, at(m, 0, 0, .006, .0085), '#ffd56b', { ink: false });
      }
    } else P(hairShort, hd, '#ffffff', hair);

    // outline first, in a darker tone of each colour, then the cel-shaded colours
    for (const [mesh, m, color, o] of list) if (!o || o.ink !== false) E.draw(mesh, m, (o && o.edge) || (color === skin ? '#8a4a42' : shade(color, .38)), { ink: (o && o.line) || .005 });
    for (const [mesh, m, color, o] of list) E.draw(mesh, m, color, { toon: color === skin || mesh === heads[sex] ? 2 : 1, ...o });
  };
}
