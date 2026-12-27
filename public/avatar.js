// Anime-style characters: tall figure, shaped body, painted face, styled hair, cel shading.
function Avatar(E) {
  const INK = '#2a1620';
  // surface of revolution through rings [y, rx, rz, zShift], listed top to bottom
  function lathe(rings, seg = 20) {
    const spline = (a, b, c, d, t) => .5*(2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t*t*t);
    const R = [], n = rings.length - 1;
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const p = [rings[Math.max(0, i-1)], rings[i], rings[i+1], rings[Math.min(n, i+2)]];
      R.push([0, 1, 2, 3].map(j => spline(...p.map(q => q[j] || 0), k/4)));
    }
    R.push([0, 1, 2, 3].map(j => rings[n][j] || 0));
    const point = (i, a) => { const [y, rx, rz, z] = R[i]; return [Math.sin(a)*rx, y, Math.cos(a)*rz + z]; };
    const normal = (i, a) => {
      const u = R[Math.max(0, i-1)], v = R[Math.min(R.length-1, i+1)], r = R[i];
      const slope = (v[1] + v[2] - u[1] - u[2])/2 / Math.min(-1e-4, v[0] - u[0]);
      const x = Math.sin(a)/Math.max(r[1], .02), z = Math.cos(a)/Math.max(r[2], .02), len = Math.hypot(x, z), N = [x/len, -slope, z/len], m = Math.hypot(...N);
      return N.map(q => q/m);
    };
    const out = [], put = (i, j) => { const a = j/seg*Math.PI*2; out.push(...point(i, a), ...normal(i, a), j/seg, i/(R.length-1)); };
    for (let i = 0; i < R.length-1; i++) for (let j = 0; j < seg; j++) { put(i, j); put(i, j+1); put(i+1, j+1); put(i, j); put(i+1, j+1); put(i+1, j); }
    return E.mesh(out);
  }
  const limb = rings => lathe(rings, 14);

  // ---------- body parts ----------
  const HEAD = [[.178, .005, .005], [.165, .085, .09], [.115, .14, .145, -.008], [.04, .15, .148, -.006], [-.025, .137, .14], [-.075, .105, .122, .008], [-.112, .062, .092, .022], [-.133, .012, .03, .065]];
  const build = {
    female: {
      torso: lathe([[.55, .035, .035], [.515, .13, .07], [.47, .168, .082], [.40, .14, .093, .008], [.345, .128, .105, .016], [.28, .105, .085, .006], [.19, .083, .07], [.10, .103, .085], [.02, .146, .108, -.005], [-.06, .14, .102], [-.1, .06, .05]]),
      skirt: lathe([[.15, .092, .078], [.07, .128, .108], [-.05, .17, .15], [-.2, .215, .2], [-.34, .265, .245]], 28),
      thigh: limb([[.02, .035, .035], [-.02, .064, .066], [-.2, .06, .062], [-.4, .044, .048], [-.49, .042, .044]]),
      shin: limb([[.02, .042, .045], [-.1, .052, .056, -.008], [-.24, .042, .044], [-.4, .025, .028], [-.46, .028, .03]]),
      upper: limb([[.035, .03, .03], [0, .055, .055], [-.09, .038, .038], [-.29, .029, .029]]),
      fore: limb([[.01, .029, .029], [-.08, .034, .032], [-.26, .019, .018]]),
      hip: .076, shoulder: .17
    },
    male: {
      torso: lathe([[.56, .045, .045], [.53, .17, .09], [.47, .225, .11], [.38, .205, .122, .01], [.27, .165, .098], [.16, .13, .082], [.09, .134, .085], [.065, .1, .065]]),
      thigh: limb([[.04, .06, .06], [0, .09, .092], [-.2, .074, .076], [-.4, .057, .06], [-.49, .055, .058]]),
      shin: limb([[.02, .056, .058], [-.12, .062, .064, -.006], [-.3, .048, .05], [-.45, .042, .044]]),
      upper: limb([[.03, .03, .03], [0, .06, .062], [-.1, .052, .052], [-.29, .042, .042]]),
      fore: limb([[.01, .042, .042], [-.07, .046, .044], [-.26, .027, .025]]),
      hip: .097, shoulder: .22
    }
  };
  const head = lathe(HEAD, 28), spike = lathe([[0, .001, .001], [-.12, .72, .72], [-.35, 1, 1], [-.7, .6, .6], [-1, .01, .01]], 10);
  const lock = lathe([[0, .3, .3], [-.2, .9, .9], [-.55, 1, 1], [-.85, .7, .7], [-1, .02, .02]], 14);
  const collar = lathe([[0, .058, .056], [-.035, .085, .08]], 16), neck = limb([[.1, .037, .037], [0, .042, .042], [-.04, .062, .05]]);

  const digit = lathe([[.0, .5, .5], [-.08, 1, 1], [-.75, .85, .85], [-.95, .6, .6], [-1.03, .05, .05]], 10);
  const palm = lathe([[.16, .5, .7], [.04, .66, 1], [-.18, .78, 1], [-.55, 1, 1], [-.9, .96, .8], [-1.04, .5, .3]], 14);

  // ---------- painted faces ----------
  // a curved patch hugging the front of the head
  const face = (() => {
    const at = y => { for (let i = 1; i < HEAD.length; i++) if (y >= HEAD[i][0]) { const a = HEAD[i-1], b = HEAD[i], t = (a[0]-y)/(a[0]-b[0]); return [1, 2, 3].map(j => (a[j]||0) + ((b[j]||0) - (a[j]||0))*t); } return [.012, .03, .065]; };
    const out = [], put = (u, v) => { const a = (u - .5)*2.3, y = .09 - v*.215, [rx, rz, z] = at(y); out.push(Math.sin(a)*(rx + .0035), y, Math.cos(a)*(rz + .0035) + z, 0, 0, 1, u, v); };
    for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { const u0 = i/18, u1 = (i+1)/18, v0 = j/18, v1 = (j+1)/18; put(u0, v0); put(u1, v0); put(u1, v1); put(u0, v0); put(u1, v1); put(u0, v1); }
    return E.mesh(out);
  })();
  function paintFace(female, closed) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'), line = (w, col) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); };
    const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    for (const s of [-1, 1]) {
      const x = 256 + s*88, y = 222, w = female ? 52 : 46, h = female ? 58 : 40;
      // blush and brow
      const b = g.createRadialGradient(256 + s*128, 312, 2, 256 + s*128, 312, 42); b.addColorStop(0, female ? 'rgba(255,100,130,.55)' : 'rgba(240,110,110,.28)'); b.addColorStop(1, 'rgba(255,100,130,0)'); oval(256 + s*128, 312, 44, 26, b);
      g.beginPath(); g.moveTo(x - s*40, female ? 138 : 164); g.quadraticCurveTo(x, female ? 118 : 150, x + s*48, female ? 136 : 152); line(female ? 7 : 13, '#3b2226');
      if (closed) {
        g.beginPath(); g.moveTo(x - w, y + 4); g.quadraticCurveTo(x, y + h*.55, x + w, y + 4); line(11, INK);
        if (female) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + s*(w - 6 - i*14), y + 12 + i*7); g.lineTo(x + s*(w + 14 - i*12), y + 28 + i*8); line(5, INK); }
        continue;
      }
      g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.clip();
      g.fillStyle = '#fff'; g.fillRect(x - w, y - h, 2*w, 2*h);
      const iris = g.createLinearGradient(0, y - h, 0, y + h);
      iris.addColorStop(0, '#1c0d14'); iris.addColorStop(.5, female ? '#7a3b2b' : '#3f2a22'); iris.addColorStop(1, female ? '#f0a860' : '#b98a52');
      oval(x - s*4, y + 6, w*.72, h*.93, iris); oval(x - s*4, y + 4, w*.3, h*.42, '#140910');
      oval(x - 17, y - h*.36, 15, 17, '#fff'); oval(x + 15, y + h*.4, 8, 8, '#fff');
      g.fillStyle = 'rgba(60,20,40,.28)'; g.fillRect(x - w, y - h, 2*w, h*.38);
      g.restore();
      // lids and lashes
      g.beginPath(); g.moveTo(x - w - 2, y - h*.3); g.bezierCurveTo(x - w*.6, y - h*1.18, x + w*.6, y - h*1.18, x + w + 2, y - h*.3); line(female ? 16 : 13, INK);
      if (female) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + s*(w - 2 - i*9), y - h*(.42 + i*.2)); g.lineTo(x + s*(w + 24 - i*7), y - h*(.62 + i*.24)); line(8 - i, INK); }
      g.beginPath(); g.moveTo(x - w*.55, y + h*.98); g.quadraticCurveTo(x, y + h*1.1, x + w*.55, y + h*.98); line(5, '#6d3a3a');
    }
    g.beginPath(); g.moveTo(262, 300); g.lineTo(254, 318); line(6, '#c67d6c');
    if (female) {
      g.fillStyle = '#d9536a'; g.beginPath(); g.moveTo(226, 374); g.quadraticCurveTo(244, 362, 256, 371); g.quadraticCurveTo(268, 362, 286, 374); g.quadraticCurveTo(256, 402, 226, 374); g.fill();
      oval(266, 383, 9, 4, 'rgba(255,255,255,.6)');
    } else { g.beginPath(); g.moveTo(224, 374); g.quadraticCurveTo(256, 390, 288, 374); line(8, '#8c4446'); }
    return E.texture(c);
  }
  const faces = {};
  for (const sex of ['female', 'male']) faces[sex] = [paintFace(sex === 'female', false), paintFace(sex === 'female', true)];

  const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i+2), 16)*k))).toString(16).padStart(2, '0')).join('');

  // ---------- posing and drawing ----------
  return function draw(a, now, shadow) {
    const f = a.info.gender === 'female', B = build[f ? 'female' : 'male'];
    const top = a.info.color, skin = f ? '#ffd9c4' : '#f5c6a4', hair = f ? '#4a2230' : '#1d1a2b', shine = f ? '#8c4750' : '#453f66', legs = '#242a44', shoe = f ? shade(top, .75) : '#4a2c22';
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
      armL = armR = (high ? -1.48 : -1.0)*k; outL = outR = .27*k; elbL = elbR = -.2*k; curl = .62*k;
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
    if ((a.carry || a.pose === 'give') && !dancing) {
      const [sw, o, e] = a.pose === 'give' ? [-.35, .02, -1.1] : a.pose === 'hug' || a.pose === 'kiss' ? [-.45, .68, -.95] : [-.2, .22, -1.35];
      if (cs < 0) { armL = sw; outL = o; elbL = e; curlL = 0; } else { armR = sw; outR = o; elbR = e; curlR = 0; }
    }

    const size = f ? .965 : 1.01;
    const root = M.chain(M.T(a.x, y + bob, a.z), M.RY(a.a + spin), M.RZ(sway*.5), M.S(size, size, size));
    for (const [sx, swing, knee] of [[-1, legL, kneeL], [1, legR, kneeR]]) {
      const thigh = M.chain(root, M.T(sx*B.hip, .99, 0), M.RX(swing));
      P(B.thigh, thigh, f ? skin : legs);
      const shin = M.chain(thigh, M.T(0, -.48, 0), M.RX(knee));
      P(E.ball, at(shin, 0, 0, 0, f ? .041 : .055), f ? skin : legs);
      P(B.shin, shin, f ? skin : legs);
      if (f) {
        P(E.ball, at(shin, 0, -.466, .038, .045, .032, .1), shoe);
        P(E.box, at(shin, 0, -.482, -.038, .022, .05, .022), shoe);
        P(E.ball, at(shin, 0, -.435, .002, .034, .014, .036), shoe);
      } else {
        P(E.ball, at(shin, 0, -.45, .045, .067, .056, .13), shoe);
        P(E.ball, at(shin, 0, -.488, .048, .07, .02, .137), '#f2ead8');
      }
    }
    const body = M.chain(root, M.T(0, .99 - sink, 0), M.RX(lean), M.RZ(roll - sway*.6));
    P(B.torso, body, top);
    if (f) {
      // the skirt follows the legs so they stay inside it
      const hem = M.chain(body, M.RX(a.pose === 'sit' ? -1.2 : (legL + legR)/2));
      P(B.skirt, hem, top);
      P(E.tube(1, 1), at(body, 0, .2, 0, .09, .05, .076), '#f3d38a', { flat: true });
      P(E.ball, at(body, 0, .5, .072, .016), '#f3d38a', { flat: true });
    } else {
      P(E.ball, at(body, 0, -.005, 0, .148, .115, .098), legs);
      P(E.tube(1, 1), at(body, 0, .085, .001, .147, .06, .097), '#3a2620');
      P(E.box, at(body, 0, .058, .097, .045, .034, .012), '#d9b45a', { flat: true });
      // open shirt collar and buttons
      for (const q of [-1, 1]) P(E.ball, M.chain(body, M.T(q*.036, .525, .09), M.RZ(-q*.75), M.S(.014, .042, .012)), '#f4f1ea', { ink: false });
      for (let i = 0; i < 3; i++) P(E.ball, at(body, 0, .38 - i*.09, .128 - i*.016, .011), '#f4f1ea', { ink: false });
    }
    P(neck, at(body, 0, .55, 0, f ? .9 : 1.12, 1, f ? .9 : 1.12), skin);
    if (!f) P(collar, at(body, 0, .575, 0, 1), '#f4f1ea');

    for (const [sx, swing, out, elb] of [[-1, armL, outL, elbL], [1, armR, outR, elbR]]) {
      const arm = M.chain(body, M.T(sx*B.shoulder, .47, 0), M.RZ(sx*out), M.RX(swing));
      if (f) P(E.ball, at(arm, 0, -.015, 0, .062, .07, .062), top);
      P(B.upper, arm, f ? skin : top);
      const fore = M.chain(arm, M.T(0, -.29, 0), a.pose === 'wave' && sx > 0 ? M.RZ(elb) : M.chain(M.RZ(-sx*(sx < 0 ? curlL : curlR)), M.RX(elb)));
      if (a.carry && !dancing && sx === cs) {
        // bouquet upright in the hand, basket hanging from the forearm, both clear of the body
        const h = M.chain(fore, M.T(0, -.27, 0)), m = M.chain(fore, M.T(0, -.12, 0)), ox = Math.cos(a.a)*sx, oz = -Math.sin(a.a)*sx;
        bouquet(M.chain(M.T(h[12], h[13], h[14]), M.RY(a.a), M.RZ(-sx*.22), M.RX(.12)));
        basket(M.chain(M.T(m[12] + ox*.1, m[13], m[14] + oz*.1), M.RY(a.a)));
      }
      P(E.ball, at(fore, 0, 0, 0, f ? .028 : .04), f ? skin : top);
      P(B.fore, fore, f ? skin : top);
      if (!f) P(E.tube(1, 1), at(fore, 0, -.22, 0, .032, .035, .03), '#f4f1ea');
      // hand: palm, four jointed fingers and a thumb
      const holding = a.hold*sx > 0, waving = a.pose === 'wave' && sx > 0, around = a.pose === 'hug' || a.pose === 'kiss' || a.pose === 'waltz';
      const turn = waving ? 0 : holding ? sx*1.15 : -sx*(around ? 1.5 : .6);
      const bend = waving ? .04 : holding ? .95 : around ? .28 : .22;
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
    if (a.carry && dancing && a.aside) {
      basket(M.T(a.aside[0], .19, a.aside[1]));
      bouquet(M.chain(M.T(a.aside[0] + .2, .11, a.aside[1]), M.RZ(-.3)));
    }

    // ---------- head ----------
    // for a kiss the taller one bends down and the other lifts their chin, so the lips really meet
    let nod = 0, reachIn = 0;
    if (a.pose === 'kiss') {
      const k = Math.min(1, a.t*1.6), mixed = a.mate && (a.mate.info.gender === 'female') !== f;
      [nod, reachIn] = mixed ? (f ? [-.275, .016] : [.27, .04]) : [0, f ? .028 : .016];
      nod *= k; reachIn *= k; tilt = (a.who === 'host' ? .05 : -.05)*k;
    }
    const hd = M.chain(body, M.T(0, .76, reachIn), M.RX(nod), M.RZ(tilt), M.T(0, -.06, 0), M.S(f ? 1.07 : 1.08, 1.08, f ? 1.06 : 1.08), M.T(0, .07, 0));
    P(head, hd, skin);
    for (const q of [-1, 1]) P(E.ball, at(hd, q*.145, -.01, -.015, .018, .035, .025), skin);
    const tuft = (x, y, z, rz, rx, wid, len, color = hair, thick = .45) => P(spike, M.chain(hd, M.T(x, y, z), M.RZ(rz), M.RX(rx), M.S(wid, len, wid*thick)), color);
    P(E.dome, M.chain(hd, M.T(0, .042, -.016), M.RX(-.55), M.S(.17, .165, .172)), hair);
    P(E.ball, at(hd, 0, .045, -.048, .162, .14, .125), hair);
    if (f) {
      // side-swept fringe, face-framing locks and long hair down the back
      for (const [x, rz, len, wid] of [[-.095, -.5, .13, .045], [-.045, -.62, .14, .052], [.012, -.75, .13, .05], [.055, .55, .115, .045], [.1, .3, .12, .04]]) tuft(x, .165 - Math.abs(x)*.25, .128 - x*x*3, rz, -.2, wid, len);
      for (const q of [-1, 1]) {
        P(lock, M.chain(hd, M.T(q*.143, .09, a.pose === 'kiss' ? -.045 : .035), M.RZ(q*.07), M.S(.036, .31, .045)), hair);
        P(lock, M.chain(hd, M.T(q*.11, .07, -.07), M.RZ(q*.1), M.S(.075, .48, .06)), hair);
      }
      P(lock, M.chain(hd, M.T(0, .12, -.095), M.RX(.06), M.S(.15, .58, .075)), hair);
      P(E.ball, M.chain(hd, M.T(-.04, .178, .06), M.RZ(.3), M.S(.07, .012, .045)), shine, { flat: true, ink: false });
      // a flower in her hair
      for (let i = 0; i < 5; i++) { const an = i*Math.PI*.4; P(E.ball, at(hd, .128 + Math.sin(an)*.024, .105 + Math.cos(an)*.024, .085, .02, .02, .012), '#ff8fb3'); }
      P(E.ball, at(hd, .128, .105, .1, .013), '#ffd56b', { flat: true });
    } else {
      // layered spiky hair
      for (const [x, rz, len, wid] of [[-.1, -.45, .105, .042], [-.055, -.25, .13, .048], [-.005, .28, .125, .05], [.048, .5, .12, .046], [.1, .6, .1, .04]]) tuft(x, .172 - Math.abs(x)*.25, .12 - x*x*3, rz, -.28, wid, len);
      for (const q of [-1, 1]) { tuft(q*.142, .08, .02, q*.12, 0, .033, .13); tuft(q*.13, .06, -.06, q*.25, .2, .045, .14); }
      P(E.ball, M.chain(hd, M.T(.012, .15, .018), M.RZ(-.12), M.S(.14, .065, .13)), hair);
      for (let i = -2; i <= 2; i++) tuft(i*.05, .045, -.13, i*.12, .45, .045, .14);
      P(E.ball, M.chain(hd, M.T(-.04, .186, .045), M.RZ(.28), M.S(.06, .012, .04)), shine, { flat: true, ink: false });
    }

    function bouquet(b) {
      P(E.tube(.085, .016), M.chain(b, M.T(0, .15, 0), M.S(1, .26, 1)), '#f7c6d6');
      P(E.tube(1, 1), at(b, 0, .012, 0, .034, .03, .034), '#c4233f');
      for (const q of [-1, 1]) {
        P(E.ball, M.chain(b, M.T(q*.028, .0, .032), M.RZ(q*.9), M.S(.032, .014, .012)), '#c4233f');
        P(E.ball, M.chain(b, M.T(q*.082, .165, 0), M.RZ(-q*.8), M.S(.024, .06, .012)), '#4f9a4c');
      }
      [[0, .235, 0, '#d81f3f'], [-.05, .2, .02, '#ff7aa2'], [.05, .2, .02, '#fff4f6'], [0, .19, .06, '#d81f3f'], [0, .2, -.055, '#ff7aa2'], [-.045, .205, -.04, '#d81f3f'],
       [.045, .21, -.035, '#d81f3f'], [-.035, .165, .062, '#fff4f6'], [.042, .165, .058, '#ff7aa2'], [-.07, .16, 0, '#d81f3f'], [.072, .162, -.005, '#ff7aa2']].forEach(([x, y, z, c]) => {
        P(E.ball, at(b, x, y, z, .033, .027, .033), c);
        P(E.ball, at(b, x, y + .022, z, .013, .01, .013), shade(c, c === '#fff4f6' ? .9 : .7), { ink: false });
      });
    }
    function basket(b) {
      for (let i = 0; i <= 12; i++) { const an = i*Math.PI/12; P(E.ball, at(b, Math.cos(an)*.1, -.11 + Math.sin(an)*.11, 0, .014), '#8a5a2b'); }
      P(E.tube(.11, .08), M.chain(b, M.T(0, -.105, 0), M.S(1, .09, 1)), '#b97c41');
      P(E.tube(.117, .114), M.chain(b, M.T(0, -.098, 0), M.S(1, .018, 1)), '#7d4f24');
      P(E.tube(.1, .095), M.chain(b, M.T(0, -.145, 0), M.S(1, .012, 1)), '#8a5a2b', { ink: false });
      P(E.ball, at(b, 0, -.19, 0, .08, .012, .08), '#8a5a2b');
      const bar = (x, y, z, rz, w, h, d, c, band) => {
        const m = M.chain(b, M.T(x, y, z), M.RZ(rz));
        P(E.box, M.chain(m, M.S(w, h, d)), c);
        if (band) P(E.box, M.chain(m, M.T(0, h*.12, 0), M.S(w*1.08, h*.26, d*1.12)), band, { ink: false });
      };
      bar(-.055, -.072, .035, .3, .036, .12, .02, '#d4202a', '#ffffff');   // wafer bar
      bar(-.012, -.062, .05, .06, .032, .11, .018, '#ffffff', '#f28c28');  // milk chocolate stick
      bar(.035, -.064, .04, -.18, .038, .115, .018, '#4a2616', '#c9a045'); // slab
      bar(.068, -.072, .0, -.42, .032, .11, .018, '#5b2a86', '#f2d16b');
      bar(-.04, -.068, -.04, .2, .034, .11, .018, '#f6f0e6', '#c4233f');
      for (const [x, z] of [[.012, -.03], [.052, -.045], [-.078, -.008]]) P(E.ball, at(b, x, -.078, z, .03), '#e9b93b');
      P(E.ball, at(b, .062, -.07, .05, .028, .038, .028), '#f7f1e6');
      P(E.tube(1, 1), at(b, .062, -.07, .05, .029, .022, .029), '#f28c28', { ink: false });
    }

    // dark outline first, then the cel-shaded colours
    for (const [mesh, m, , o] of list) if (!o || o.ink !== false) E.draw(mesh, m, INK, { ink: (o && o.line) || .0065 });
    for (const [mesh, m, color, o] of list) E.draw(mesh, m, color, { toon: true, ...o });
    const blink = (now + (f ? 1700 : 0)) % 4200 < 140, closed = blink || a.pose === 'kiss' || a.pose === 'hug';
    E.draw(face, hd, '#ffffff', { tex: faces[f ? 'female' : 'male'][closed ? 1 : 0], blend: true, flat: true, dim: true });
  };
}
