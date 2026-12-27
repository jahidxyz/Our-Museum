// New Year fireworks, painted over the upper sky.
function Fireworks(canvas, boom) {
  const g = canvas.getContext('2d'), TAU = Math.PI*2;
  const HUES = [350, 42, 190, 285, 130, 18, 330, 55];
  let w = 0, h = 0, rockets = [], sparks = [], light = [0, 0, 0], wait = 0, on = false, n = 0;
  const rand = (a, b) => a + Math.random()*(b - a);

  function size() {
    const k = Math.min(1.5, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w*k; canvas.height = h*k; g.setTransform(k, 0, 0, k, 0, 0);
  }
  function launch(x, y) {
    rockets.push({ x, y: h, tx: x + rand(-30, 30), ty: y, t: 0, time: rand(.7, 1.1), hue: HUES[n++ % HUES.length] });
  }
  function burst(x, y, hue) {
    const kind = n % 4, count = kind === 1 ? 70 : 110, power = Math.min(w, h*1.6)*rand(.34, .5);
    for (let i = 0; i < count; i++) {
      let vx, vy;
      if (kind === 1) { // a heart
        const t = i/count*TAU;
        vx = 16*Math.sin(t)**3*power/17; vy = -(13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))*power/17;
      } else {
        const a = i/count*TAU + rand(-.05, .05), v = power*(kind === 2 ? (i % 2 ? 1 : .55) : Math.sqrt(Math.random()));
        vx = Math.cos(a)*v; vy = Math.sin(a)*v;
      }
      const life = kind === 3 ? rand(1.8, 2.8) : rand(1.3, 2);
      sparks.push({ x, y, vx, vy, life, age: 0, hue: kind === 3 ? 44 : kind === 1 ? 345 : hue + rand(-14, 14), heavy: kind === 3 ? 55 : kind === 1 ? 12 : 32 });
    }
    const c = kind === 3 ? [1, .8, .4] : [0, 8, 4].map(k => { const q = (k + (kind === 1 ? 345 : hue)/30) % 12; return .5 - .5*Math.max(-1, Math.min(q - 3, 9 - q, 1)); });
    light = light.map((v, i) => Math.min(.75, v + c[i]*.5));
    boom();
  }
  return {
    get on() { return on; },
    get light() { return light; },
    start() {
      on = true; canvas.hidden = false; size(); rockets = []; sparks = []; wait = .8; n = 0;
      launch(w*.5, h*.3);
    },
    stop() { on = false; canvas.hidden = true; rockets = []; sparks = []; light = [0, 0, 0]; },
    update(dt) {
      if (!on) return;
      light = light.map(v => v*Math.pow(.2, dt));
      if (canvas.clientWidth !== w || canvas.clientHeight !== h) size();
      if ((wait -= dt) <= 0) {
        wait = rand(.25, .55);
        launch(w*rand(.12, .88), h*rand(.14, .5));
        if (Math.random() < .45) launch(w*rand(.12, .88), h*rand(.2, .55));
      }
      // fade what was drawn before, which leaves glowing tails
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${Math.min(1, dt*7)})`; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      rockets = rockets.filter(r => {
        const px = r.x + (r.tx - r.x)*Math.sin(Math.min(1, r.t/r.time)*Math.PI/2), py = h + (r.ty - h)*Math.sin(Math.min(1, r.t/r.time)*Math.PI/2);
        r.t += dt;
        const k = Math.min(1, r.t/r.time), e = Math.sin(k*Math.PI/2), x = r.x + (r.tx - r.x)*e, y = h + (r.ty - h)*e;
        g.strokeStyle = `hsla(40,100%,75%,${.8*(1 - k*.5)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        if (k < 1) return true;
        burst(x, y, r.hue); return false;
      });
      const drag = Math.pow(.16, dt);
      sparks = sparks.filter(s => {
        const px = s.x, py = s.y;
        s.age += dt; if (s.age >= s.life) return false;
        s.vx *= drag; s.vy = s.vy*drag + s.heavy*dt; s.x += s.vx*dt; s.y += s.vy*dt;
        const left = 1 - s.age/s.life, twinkle = left < .35 ? (Math.random() < .5 ? .25 : 1) : 1;
        g.strokeStyle = `hsla(${s.hue},100%,${55 + 30*left}%,${left*twinkle})`; g.lineWidth = 1 + 1.8*left;
        g.beginPath(); g.moveTo(px, py); g.lineTo(s.x, s.y); g.stroke();
        return true;
      });
    }
  };
}
