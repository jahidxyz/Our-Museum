// The flower garden: painted flowers, grass, sky from golden hour to night, fireflies.
const pathX = z => 2.2 * Math.sin((z + 12) * .17);

function Garden(E) {
  const gl = E.gl, TAU = Math.PI * 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rand = (a, b) => a + rnd() * (b - a);

  // ---- paint the flowers (8 kinds, one atlas for day, one glowing for night) ----
  const KINDS = [ // [outer, inner, centre, night, style]
    ['#c8123c', '#ff5d6c', '#5c0016', '#ff2d78', 'rose'], ['#e8590c', '#ffb02e', '#8a3200', '#ffb347', 'marigold'],
    ['#f2638f', '#ffd0dd', '#b83262', '#ff6fd8', 'peony'], ['#ee6c4d', '#ffc09f', '#8f2f1f', '#ff8a5c', 'rose'],
    ['#e9e4f2', '#ffffff', '#f2b705', '#9fd8ff', 'daisy'], ['#b5126a', '#ff5fae', '#ffc400', '#ff3df0', 'daisy'],
    ['#d62839', '#ff7b72', '#7a0f1d', '#ff4d6d', 'tulip'], ['#5a4bc4', '#a99bff', '#ffe27a', '#6ee7ff', 'spike']];
  function petal(g, x, y, ang, len, wid, c1, c2) {
    g.save(); g.translate(x, y); g.rotate(ang);
    const gr = g.createLinearGradient(0, 0, 0, -len); gr.addColorStop(0, c2); gr.addColorStop(.35, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(-wid, -len*.35, -wid*.8, -len*1.05, 0, -len*.93); g.bezierCurveTo(wid*.8, -len*1.05, wid, -len*.35, 0, 0);
    g.fill(); g.strokeStyle = 'rgba(40,0,25,.22)'; g.lineWidth = 1; g.stroke(); g.restore();
  }
  function bloom(g, k, night) {
    const [outer, inner, centre, glow, style] = KINDS[k];
    const a = night ? glow : outer, b = night ? '#fff1fb' : inner, cx = 128, cy = 92;
    // stem and leaves
    g.strokeStyle = night ? '#2f6a55' : '#3f6b2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 256); g.quadraticCurveTo(118, 180, cx, cy); g.stroke();
    for (const s of [-1, 1]) petal(g, 126, 215 + s*14, s*1.05, 76, 20, night ? '#2b6b58' : '#4d7c2f', night ? '#1d4a40' : '#2f5520');
    if (night) { g.shadowColor = glow; g.shadowBlur = 16; }
    if (style === 'tulip') {
      for (const s of [-.45, .45, 0]) petal(g, cx, cy + 52, s, 112, 38, a, b);
    } else if (style === 'spike') {
      for (let i = 0; i < 60; i++) { const t = i/60, w = 30*(1 - t*.7); petal(g, cx + rand(-w, w), 170 - t*150, rand(-1, 1), 20, 9, a, b); }
    } else if (style === 'daisy') {
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) petal(g, cx, cy, i/9*TAU + r*.35, 74 - r*16, 23, r ? b : a, r ? a : b);
      g.fillStyle = centre; g.beginPath(); g.arc(cx, cy, 15, 0, TAU); g.fill();
    } else {
      const rings = style === 'marigold' ? 7 : 6, n = style === 'marigold' ? 17 : style === 'peony' ? 9 : 7;
      for (let r = 0; r < rings; r++) {
        const len = 76 * (1 - r/(rings + .6));
        for (let i = 0; i < n; i++) petal(g, cx, cy, i/n*TAU + r*.47 + rand(-.1, .1), len * rand(.88, 1.08), len * (style === 'marigold' ? .24 : .62), r % 2 ? b : a, r % 2 ? a : centre);
      }
      g.fillStyle = centre; g.beginPath(); g.arc(cx, cy, 7, 0, TAU); g.fill();
    }
    g.shadowBlur = 0;
  }
  function atlas(night) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d'); seed = 7;
    for (let k = 0; k < 8; k++) { g.save(); g.translate((k % 4)*256, (k >> 2)*256); bloom(g, k, night); g.restore(); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  }
  const day = atlas(false), night = atlas(true);

  // ---- shaders ----
  function program(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, 'precision mediump float;' + fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return { p, a: attrs.map(([n, size]) => [gl.getAttribLocation(p, n), size]), u: Object.fromEntries(unis.map(n => [n, gl.getUniformLocation(p, n)])) };
  }
  function buffer(data, usage) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW); return b; }
  function use(sh, buf) {
    gl.useProgram(sh.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    const stride = sh.a.reduce((n, a) => n + a[1], 0) * 4; let off = 0;
    for (const [at, size] of sh.a) { if (at >= 0) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, off); } off += size*4; }
  }

  const air = Sky(E);
  // the colour of the sky in a direction, used for the haze in front of everything far away
  const AIR = `uniform sampler2D air;vec3 skyAt(vec3 d){float y=max(d.y,0.);vec3 c=texture2D(air,vec2(atan(d.x,-d.z)/6.2831853+.5,.5+.5*sqrt(y))).rgb;return c*c;}`;
  // the lake: below zero is water
  const LAKE = `float lake(vec2 w){vec2 q=(w-vec2(-19.,1.))/vec2(10.5,17.);float a=atan(q.y,q.x);return length(q)-1.+.07*sin(a*3.+1.)+.045*sin(a*7.);}`;
  const lake = (x, z) => { const u = (x + 19)/10.5, v = (z - 1)/17, a = Math.atan2(v, u); return Math.hypot(u, v) - 1 + .07*Math.sin(a*3 + 1) + .045*Math.sin(a*7); };
  const sky = program(`attribute vec2 p;uniform vec3 f,r,u;varying vec3 d;varying vec2 s;void main(){d=f+r*p.x+u*p.y;s=p*.5+.5;gl_Position=vec4(p,.999,1.);}`,
    `precision highp float;varying vec3 d;varying vec2 s;uniform float time;uniform vec3 sun;uniform sampler2D cloud;${AIR}
    float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 n=normalize(d);float k=clamp(time-1.,0.,1.),m=max(dot(n,sun),0.);vec3 c=skyAt(n);
    c+=(vec3(1.,.86,.62)*smoothstep(.99935,.9997,m)*1.6+vec3(1.,.62,.32)*pow(m,60.)*.32)*(1.-k)*smoothstep(-.03,.02,n.y);
    vec3 g=n*220.,cell=floor(g);float st=h(cell);c+=step(.9965,st)*k*smoothstep(.02,.3,n.y)*(.35+.65*h(cell+1.))*smoothstep(.55,.1,length(fract(g)-.5))*vec3(1.,.95,.9);
    vec3 md=normalize(vec3(-.15,.34,-.92));float q=dot(n,md);vec3 mp=(n-md*q)*24.;
    float seas=smoothstep(.1,.9,h(floor(mp*2.))*.0+.5+.5*sin(mp.x*5.+2.*sin(mp.y*4.))*cos(mp.y*6.+1.));
    c+=k*(smoothstep(.99925,.99938,q)*vec3(1.,.96,.88)*(.95-.16*seas)+pow(max(q,0.),260.)*.26);
    vec2 o=vec2(.0026,.0015);vec4 v=(texture2D(cloud,s)*2.+texture2D(cloud,s+o)+texture2D(cloud,s-o)+texture2D(cloud,s+vec2(o.x,-o.y))+texture2D(cloud,s-vec2(o.x,-o.y)))/6.;c=mix(c,v.rgb*v.rgb/max(v.a,.04),v.a);
    gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}`, [['p', 2]], ['f', 'r', 'u', 'time', 'sun', 'cloud', 'air']);

  const flora = program(`attribute vec3 c;attribute vec2 o,t;attribute float s;uniform mat4 vp;uniform vec3 r,u,eye;uniform float clock;varying vec2 U;varying float S,D;varying vec3 W;
    void main(){vec3 up=normalize(mix(vec3(0.,1.,0.),u,.6));float sway=sin(clock*1.3+s*40.+c.x*.6)*.035*(o.y+.5);
    vec3 p=c+r*(o.x+sway)+up*o.y;U=t;S=s;W=p-eye;D=length(W);gl_Position=vp*vec4(p,1.);}`,
    `varying vec2 U;varying float S,D;varying vec3 W;${AIR}uniform sampler2D a,b;uniform float time;uniform vec3 flash;
    void main(){float k=smoothstep(0.,1.,(time-1.-S*.5)*2.);vec4 x=mix(texture2D(a,U),texture2D(b,U),k);if(x.a<.45)discard;
    vec3 tint=mix(vec3(1.04,.99,.93),vec3(1.,.82,.8),clamp(time,0.,1.));
    vec3 col=x.rgb/x.a*mix(tint*(.85+.3*S),vec3(.62,.6,.74)+flash,k);
    vec3 fog=sqrt(skyAt(vec3(W.x,0.,W.z)/length(W.xz)));
    gl_FragColor=vec4(mix(col,fog,smoothstep(16.,90.,D)*.75),1.);}`,
    [['c', 3], ['o', 2], ['t', 2], ['s', 1]], ['vp', 'r', 'u', 'eye', 'clock', 'a', 'b', 'time', 'flash', 'air']);

  const grass = program(`attribute vec3 p;attribute float h,s;uniform mat4 vp;uniform vec3 eye;uniform float clock;varying float H,S,D;varying vec3 W;
    void main(){vec3 q=p;q.x+=sin(clock*1.6+p.x*.7+p.z*.5)*.06*h*h;H=h;S=s;W=q-eye;D=length(W);gl_Position=vp*vec4(q,1.);}`,
    `varying float H,S,D;varying vec3 W;${AIR}uniform float time;uniform vec3 flash;
    void main(){vec3 col=mix(vec3(.13,.24,.09),mix(vec3(.42,.6,.2),vec3(.68,.64,.28),S),H);
    col*=mix(vec3(1.),vec3(1.,.72,.68),clamp(time,0.,1.));col=mix(col,col*(vec3(.3,.45,.8)+flash),clamp(time-1.,0.,1.));
    vec3 fog=sqrt(skyAt(vec3(W.x,0.,W.z)/length(W.xz)));
    gl_FragColor=vec4(mix(col,fog,smoothstep(16.,90.,D)*.75),1.);}`,
    [['p', 3], ['h', 1], ['s', 1]], ['vp', 'eye', 'clock', 'time', 'flash', 'air']);

  const spark = program(`attribute vec3 p,col;attribute float size;uniform mat4 vp;uniform float scale;varying vec3 C;
    void main(){C=col;gl_Position=vp*vec4(p,1.);gl_PointSize=clamp(size*scale/gl_Position.w,1.,mix(40.,150.,step(.3,size)));}`,
    `varying vec3 C;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(C*(a*a+smoothstep(.35,0.,d)),1.);}`,
    [['p', 3], ['col', 3], ['size', 1]], ['vp', 'scale']);

  // the ground: earth path washed by rain, meadow around it; then mountains cut by gullies
  const LAND = `${AIR}${LAKE}uniform sampler2D er;uniform float time;uniform vec3 eye,flash;
    vec3 tint(vec3 c,float l){float s=clamp(time,0.,1.),k=clamp(time-1.,0.,1.);
      vec3 sunc=mix(vec3(1.12,1.,.84),vec3(1.12,.80,.64),s),shd=mix(vec3(.62,.6,.7),vec3(.55,.38,.52),s);
      return mix(c*mix(shd,sunc,l),c*mix(vec3(.16,.18,.34),vec3(.38,.42,.66),l)+c*flash,k);}
    vec3 haze(vec3 v){return sqrt(skyAt(vec3(v.x,.02,v.z)/length(v.xz)));}`;
  const HP = 'precision highp float;', deep = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision ? HP : '';
  const ground = program(`${HP}attribute vec2 p;uniform mat4 vp;varying vec2 w;void main(){w=p;gl_Position=vp*vec4(p.x,0.,p.y,1.);}`,
    `${deep}varying vec2 w;${LAND}
    void main(){float sh=lake(w);if(sh<-.03)discard;vec4 a=texture2D(er,w*.3),b=texture2D(er,w*.052+.37);float D=distance(eye,vec3(w.x,0.,w.y));
    float off=abs(w.x-2.2*sin((w.y+12.)*.17))+(b.b-.5)*.5+(a.b-.5)*.32,k=smoothstep(1.02,.8,off);
    // rain has worn channels into the path and left the stones standing
    vec3 soil=mix(vec3(.55,.45,.36),vec3(.82,.72,.59),smoothstep(.3,.72,a.b));soil*=1.-.42*smoothstep(.5,.95,a.a);soil=mix(soil,vec3(.42,.33,.2),smoothstep(.55,.9,off)*.5);
    vec3 turf=mix(vec3(.17,.29,.10),vec3(.36,.47,.17),smoothstep(.3,.75,b.b*.65+a.b*.35))*(1.-.35*a.a);
    vec3 n=normalize(vec3((a.r-.5)*1.7+(b.r-.5)*.6,1.,(a.g-.5)*1.7+(b.g-.5)*.6));
    float l=smoothstep(.1,.85,dot(n,normalize(vec3(-.45,.5,-.3))));
    // sand along the water, dark where it is wet
    float beach=smoothstep(.13,.05,sh+(b.b-.5)*.1+(a.b-.5)*.04);vec3 sand=mix(vec3(.78,.66,.48),vec3(.42,.34,.26),smoothstep(.04,-.01,sh))*(.82+.36*a.b);
    vec3 c=tint(mix(mix(turf,sand,beach),soil,k),l);gl_FragColor=vec4(mix(c,haze(vec3(w.x,0.,w.y)-eye),smoothstep(14.,90.,D)*.6),1.);}`, [['p', 2]], ['vp', 'er', 'time', 'eye', 'flash', 'air']);
  const peaks = program(`${HP}attribute vec3 p,n;attribute float g;uniform mat4 vp;varying vec3 w,N;varying float G;void main(){w=p;N=n;G=g;gl_Position=vp*vec4(p,1.);}`,
    `${deep}varying vec3 w,N;varying float G;${LAND}
    void main(){vec4 a=texture2D(er,w.xz*.021),b=texture2D(er,w.xz*.083);
    vec3 n=normalize(N+vec3(a.r-.5,0.,a.g-.5)*1.5+vec3(b.r-.5,0.,b.g-.5)*.8);
    float cut=clamp(G*.55+a.a*.45,0.,1.),up=normalize(N).y;
    vec3 rock=mix(vec3(.66,.58,.56),vec3(.36,.31,.36),cut)*(.85+.3*b.b);
    vec3 green=mix(vec3(.24,.36,.16),vec3(.40,.46,.22),a.b);
    vec3 c=mix(rock,green,smoothstep(.62,.86,up+(a.b-.5)*.3)*smoothstep(13.,3.,w.y));
    // snow lies on the high ledges and stays out of the steep gullies
    c=mix(c,vec3(1.,.98,1.),smoothstep(12.5,17.,w.y+(a.b-.5)*9.-cut*5.)*smoothstep(.35,.7,n.y));
    float l=smoothstep(.0,.8,dot(n,normalize(vec3(-.7,.45,.3))));
    float D=distance(eye,w);gl_FragColor=vec4(mix(tint(c,l),haze(w-eye),.1+.42*smoothstep(35.,190.,D)+.14*smoothstep(9.,0.,w.y)),1.);}`, [['p', 3], ['n', 3], ['g', 1]], ['vp', 'er', 'time', 'eye', 'flash', 'air']);
  // ---- water: rolling waves in the shape, ripples in the light, the sky and mountains mirrored in it ----
  const water = program(`precision highp float;attribute vec2 p;uniform mat4 vp;uniform float clock;varying vec3 w,N;
    vec3 wave(vec2 q,vec2 d,float len,float amp,float sp,inout vec3 n){d=normalize(d);float k=6.2831853/len,f=k*(dot(d,q)-sp*clock),a=amp;n+=vec3(-d.x*k*a*cos(f),0.,-d.y*k*a*cos(f));return vec3(d.x*a*.7*cos(f),a*sin(f),d.y*a*.7*cos(f));}
    void main(){vec3 n=vec3(0.,1.,0.),o=vec3(p.x,-.1,p.y);o+=wave(p,vec2(1.,.35),5.2,.034,.85,n)+wave(p,vec2(.6,-1.),3.1,.022,.7,n)+wave(p,vec2(-.4,1.),1.9,.012,.6,n)+wave(p,vec2(1.,1.),1.15,.007,.5,n);w=o;N=n;gl_Position=vp*vec4(o,1.);}`,
    `${deep}varying vec3 w,N;uniform float clock;uniform vec3 sun;uniform sampler2D line;${LAND}
    void main(){float sh=lake(w.xz);if(sh>.03)discard;vec3 v=w-eye;float D=length(v);v/=D;
    vec2 a=texture2D(er,w.xz*.09+clock*vec2(.009,.005),1.).rg-.5,b=texture2D(er,w.xz*.23-clock*vec2(.012,-.014),1.).rg-.5;float calm=.8/(1.+D*.09);
    vec3 n=normalize(vec3(N.x/(1.+D*.05),N.y,N.z/(1.+D*.05))+vec3(a.x*.55+b.x*.4,0.,a.y*.55+b.y*.4)*calm);
    vec3 r=reflect(v,n);r.y=abs(r.y)+.004;float s=clamp(time,0.,1.),k=clamp(time-1.,0.,1.);
    vec3 up=skyAt(r);float ridge=texture2D(line,vec2(atan(r.x,-r.z)/6.2831853+.5,.5)).r*.425,far=smoothstep(ridge+.07,ridge-.05,r.y);
    up=mix(up,mix(up*.55,mix(vec3(.20,.17,.17),vec3(.045,.045,.09),k),.45),far);
    float fr=.03+.97*pow(1.-max(dot(-v,n),0.),5.),deepw=smoothstep(0.,.45,-sh);
    vec3 body=mix(mix(vec3(.30,.36,.28),vec3(.32,.22,.22),s),vec3(.05,.07,.14),k)*(1.-deepw)+mix(mix(vec3(.02,.11,.13),vec3(.06,.06,.10),s),vec3(.008,.014,.04),k)*deepw;
    vec3 c=mix(body,up,clamp(fr*1.15+.06,0.,1.));
    vec3 md=normalize(vec3(-.15,.34,-.92));
    c+=vec3(1.,.72,.42)*(pow(max(dot(r,normalize(sun+vec3(0.,.03,0.))),0.),420.)*2.6+pow(max(dot(r,sun),0.),40.)*.12)*(1.-k)*(1.-far*.5)+vec3(.8,.85,1.)*pow(max(dot(r,md),0.),260.)*1.1*k;
    c+=flash*flash*(.25+.5*fr);
    // foam washing up the shore
    float sw=sin(clock*.9-sh*46.+texture2D(er,w.xz*.1).b*7.),fo=smoothstep(.55,.95,sw)*smoothstep(-.13,-.015,sh)*smoothstep(.38,.62,texture2D(er,w.xz*.6+clock*.01).b);
    c=mix(c,mix(vec3(.9,.86,.82),vec3(.25,.27,.38),k),fo*.6);
    gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}`, [['p', 2]], ['vp', 'er', 'time', 'eye', 'flash', 'air', 'clock', 'sun', 'line']);
  const wv = []; for (let i = 0; i < 56; i++) for (let j = 0; j < 84; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) wv.push(-31.5 + (i + a)*.45, -19.5 + (j + b)*.49);
  const waterBuf = buffer(new Float32Array(wv));
  const groundBuf = buffer(new Float32Array([-60, -60, 60, -60, 60, 60, -60, -60, 60, 60, -60, 60]));
  const range = E.erosion.mountains(47, 170), peakBuf = buffer(range.at), peakIdx = gl.createBuffer();
  const line = E.erosion.skyline(range.at, -18, 6);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, peakIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, range.put, gl.STATIC_DRAW);

  // ---- plant the field ----
  seed = 1234;
  const fv = [], gv = [];
  function flower(x, y, z, size, kind) {
    const u0 = (kind % 4)/4, v0 = (kind >> 2)/2, s = rnd();
    for (const [ox, oy] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
      fv.push(x, y, z, ox*size/2, oy*size/2, u0 + (ox+1)/8, v0 + (1-oy)/4, s);
  }
  const free = (x, z, m) => Math.abs(x - pathX(z)) > m;
  const patch = (x, z) => Math.floor(Math.abs(Math.sin(Math.floor(x/3.5)*12.9 + Math.floor(z/3.5)*78.2) * 43758.5)) % 8;
  for (let i = 0; i < 11000; i++) {
    const near = i < 6500, z = near ? rand(-11.5, 30) : rand(-45, 45), x = near ? pathX(z) + (rnd() < .5 ? -1 : 1)*rand(1.15, 9) : rand(-38, 38);
    if (!free(x, z, 1.15) || (z < -11 && Math.abs(x) < 7.5) || lake(x, z) < .09) continue;
    const size = rand(.34, .66) * (rnd() < .04 ? 1.5 : 1);
    flower(x, size*.42, z, size, rnd() < .55 ? patch(x, z) : (rnd()*8) | 0);
  }
  // blooms over the gate arch and up its pillars
  for (let i = 0; i < 260; i++) {
    const t = i/260, a = Math.PI*t, z = -12 + rand(.1, .45);
    flower(Math.cos(a)*1.75 + rand(-.18, .18), 2.45 + Math.sin(a)*1.15 + rand(-.18, .18), z, rand(.28, .48), [0, 2, 3, 4, 5][(rnd()*5) | 0]);
  }
  for (let i = 0; i < 120; i++) flower((i % 2 ? 1 : -1)*(1.75 + rand(-.2, .2)), rand(.2, 2.5), -11.65 + rand(0, .2), rand(.25, .42), [0, 2, 3, 4][(rnd()*4) | 0]);
  for (let i = 0; i < 9000; i++) {
    const near = i < 6000, cz = near ? rand(-11.5, 30) : rand(-45, 45), cx = near ? pathX(cz) + rand(-9, 9) : rand(-38, 38);
    for (let b = 0; b < 5; b++) {
      const x = cx + rand(-.16, .16), z = cz + rand(-.16, .16);
      if (Math.abs(x - pathX(z)) < .95 || (z < -12 && Math.abs(x) < 7.5) || lake(x, z) < .04) continue;
      const h = rand(.14, .46), s = rnd(), a = rand(0, TAU), w = .018, lx = rand(-.14, .14), lz = rand(-.14, .14);
      gv.push(x - Math.cos(a)*w, 0, z - Math.sin(a)*w, 0, s, x + Math.cos(a)*w, 0, z + Math.sin(a)*w, 0, s, x + lx, h, z + lz, 1, s);
    }
  }
  const floraBuf = buffer(new Float32Array(fv)), grassBuf = buffer(new Float32Array(gv));
  const skyBuf = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));

  // ---- fireflies, floating petals, and the words written in the sky ----
  const FLY = 1500, flies = new Float32Array(FLY*7), home = [], target = [];
  const flyBuf = buffer(flies, gl.DYNAMIC_DRAW);
  for (let i = 0; i < FLY; i++) home.push([rand(-11, 11), rand(.3, 4.5), rand(-9, 24), rnd()*TAU]);
  function write(text, at, width) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 340;
    const g = c.getContext('2d'); g.textAlign = 'center'; g.strokeStyle = g.fillStyle = '#fff';
    g.font = 'italic 150px "Great Vibes", "Snell Roundhand", "Dancing Script", Georgia, serif';
    g.fillText(text, 300, 215, 480);
    const heart = (x, y, s) => { g.lineWidth = 5; g.beginPath(); for (let t = 0; t <= TAU; t += .1) g.lineTo(x + s*16*Math.sin(t)**3, y - s*(13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))); g.stroke(); };
    heart(150, 60, 2); heart(430, 50, 2.4); heart(330, 300, 1.4);
    const d = g.getImageData(0, 0, 600, 340).data, pts = [];
    for (let y = 0; y < 340; y += 4) for (let x = 0; x < 600; x += 4) if (d[(y*600 + x)*4 + 3] > 128) pts.push([x, y]);
    for (let i = pts.length - 1; i > 0; i--) { const j = (rnd()*(i+1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    target.length = 0;
    const k = width / 600;
    for (const [x, y] of pts.slice(0, FLY)) target.push([at[0] + (x - 300)*k, at[1] - (y - 170)*k, at[2]]);
  }

  const glowBuf = buffer(new Float32Array(80*7), gl.DYNAMIC_DRAW);
  let formed = 0;
  return {
    // soft lights: [x, y, z, r, g, b, size] each
    glows(view, list) {
      if (!list.length) return;
      use(spark, glowBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(list.slice(0, 80).flat()));
      gl.uniformMatrix4fv(spark.u.vp, false, view.vp); gl.uniform1f(spark.u.scale, (E.target ? E.target[1] : gl.drawingBufferHeight) / (2*view.tan));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, Math.min(80, list.length));
      gl.disable(gl.BLEND); gl.depthMask(true);
    },
    write, unwrite() { target.length = 0; },
    prepare(view, time, clock, flash, w, h) { air.prepare(view, time, clock, flash, w, h); },
    sky(view, time) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      use(sky, skyBuf);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, air.cloud); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, air.map); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(sky.u.cloud, 1); gl.uniform1i(sky.u.air, 3); gl.uniform3fv(sky.u.sun, air.sunAt(time));
      gl.uniform3fv(sky.u.f, view.f); gl.uniform3fv(sky.u.r, view.r.map(v => v*view.tan*view.asp)); gl.uniform3fv(sky.u.u, view.u.map(v => v*view.tan));
      gl.uniform1f(sky.u.time, time); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    },
    land(view, time, clock, flash = [0, 0, 0]) {
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, E.erosion.tex); gl.activeTexture(gl.TEXTURE0);
      for (const [sh, buf] of [[peaks, peakBuf], [ground, groundBuf], [water, waterBuf]]) {
        use(sh, buf);
        gl.uniformMatrix4fv(sh.u.vp, false, view.vp); gl.uniform1i(sh.u.er, 2); gl.uniform1i(sh.u.air, 3); gl.uniform1f(sh.u.time, time); gl.uniform3fv(sh.u.eye, view.eye); gl.uniform3fv(sh.u.flash, flash);
        if (sh === peaks) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, peakIdx); gl.drawElements(gl.TRIANGLES, range.put.length, gl.UNSIGNED_SHORT, 0); }
        else if (sh === water) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, line); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(water.u.line, 1); gl.uniform1f(water.u.clock, clock); gl.uniform3fv(water.u.sun, air.sunAt(time)); gl.drawArrays(gl.TRIANGLES, 0, wv.length/2); }
        else gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    },
    plants(view, time, clock, dt, flash = [0, 0, 0]) {
      use(grass, grassBuf);
      gl.uniformMatrix4fv(grass.u.vp, false, view.vp); gl.uniform3fv(grass.u.eye, view.eye); gl.uniform1f(grass.u.clock, clock); gl.uniform1i(grass.u.air, 3); gl.uniform1f(grass.u.time, time); gl.uniform3fv(grass.u.flash, flash);
      gl.drawArrays(gl.TRIANGLES, 0, gv.length/5);
      use(flora, floraBuf);
      gl.uniformMatrix4fv(flora.u.vp, false, view.vp); gl.uniform3fv(flora.u.r, view.r); gl.uniform3fv(flora.u.u, view.u); gl.uniform3fv(flora.u.eye, view.eye);
      gl.uniform1f(flora.u.clock, clock); gl.uniform1f(flora.u.time, time); gl.uniform3fv(flora.u.flash, flash); gl.uniform1i(flora.u.a, 0); gl.uniform1i(flora.u.air, 3); gl.uniform1i(flora.u.b, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, night); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, day);
      gl.drawArrays(gl.TRIANGLES, 0, fv.length/8);

      formed = target.length ? Math.min(1, formed + dt*.3) : 0;
      const nightness = Math.max(0, Math.min(1, time - 1));
      for (let i = 0; i < FLY; i++) {
        const h = home[i], t = target[i];
        let x = h[0] + Math.sin(clock*.5 + h[3])*.6, y = h[1] + Math.sin(clock*.8 + h[3]*3)*.25, z = h[2] + Math.cos(clock*.4 + h[3])*.6;
        const g = t ? Math.min(1, Math.max(0, formed*1.6 - (i % 100)/170)) : 0, e = g*g*(3 - 2*g);
        if (t) { x += (t[0] - x)*e; y += (t[1] - y)*e; z += (t[2] - z)*e; }
        const tw = .65 + .35*Math.sin(clock*4 + h[3]*7), lum = (t ? .6 + .75*nightness : (i % 3 ? nightness : .35)) * tw;
        flies.set([x, y, z, lum, lum*(t ? .9 : .82), lum*(t ? .72 : .5), t ? .1 + .02*(1-e) : .06], i*7);
      }
      use(spark, flyBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, flies);
      gl.uniformMatrix4fv(spark.u.vp, false, view.vp); gl.uniform1f(spark.u.scale, (E.target ? E.target[1] : gl.drawingBufferHeight) / (2*view.tan));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, FLY);
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
  };
}
