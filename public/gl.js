// Tiny WebGL engine: matrices, a few shapes, one shader.
const M = {
  id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; },
  T: (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  S: (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
  RX: a => { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; },
  RY: a => { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; },
  RZ: a => { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; },
  chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]; }
};

function Engine(canvas) {
  const how = { antialias: false, alpha: false, powerPreference: 'high-performance' };
  const gl = canvas.getContext('webgl2', how) || canvas.getContext('webgl', { ...how, antialias: true });
  if (!gl) throw new Error('This browser cannot show 3D (WebGL is off).');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  // both shaders must agree on the precision of world positions
  const good = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const HP = `#define HP ${good && good.precision ? 'highp' : 'mediump'}\n`;
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, HP + `attribute vec3 p,n;attribute vec2 t;uniform mat4 vp,m;uniform float ow;varying vec3 N;varying vec2 U;varying HP vec3 P;
    void main(){N=mat3(m)*n;U=t;vec4 w=m*vec4(p,1.);P=w.xyz;if(ow>0.)w.xyz+=normalize(N)*ow;gl_Position=vp*w;}`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, HP + `precision HP float;varying vec3 N;varying vec2 U;varying HP vec3 P;uniform vec4 col;uniform sampler2D tex,er;uniform float useTex,lit,dim,toon,pbr,hall,keep;
    uniform vec4 mat;uniform vec3 eye,sun,sunCol,skyCol,gndCol,glow;uniform vec2 rug;
    // the six chandeliers, folded onto one
    vec2 lamp(vec2 q){return vec2(abs(q.x)-4.2,q.y>3.25?q.y-6.:q.y<-2.75?q.y+6.:q.y-.5);}
    // what a surface sees in direction r: the sky and ground outside, ceiling, lights and walls inside
    vec3 around(vec3 r,float rough){
      if(hall>.5){vec3 up=mix(skyCol*.35,skyCol*.75,smoothstep(0.,.8,r.y));
        if(r.y>.02){vec2 q=P.xz+r.xz/r.y*max(3.8-P.y,0.);vec2 d=lamp(q);float in1=smoothstep(8.5,7.,abs(q.x))*smoothstep(12.,10.,abs(q.y));
          up+=vec3(1.,.8,.5)*in1*exp(-dot(d,d)*mix(3.4,.45,rough))*mix(6.,.35,smoothstep(.2,.42,rough));}
        return mix(gndCol*.6,up,smoothstep(-.12-rough*.5,.08+rough*.5,r.y));}
      return mix(gndCol,mix(skyCol*1.25,skyCol*.8,max(r.y,0.)),smoothstep(-.1-rough*.6,.1+rough*.6,r.y))+sunCol*pow(max(dot(r,sun),0.),mix(90.,6.,rough))*.5;}
    // metal, roughness, stone grain and grain size -> light leaving the surface
    vec3 material(vec3 c){
      vec3 n=normalize(N),V=normalize(eye-P);if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);bool flr=an.y>.6,sd=an.x>.6;vec4 e=texture2D(er,(flr?P.xz:sd?P.zy:P.xy)*mat.w);
      vec2 g=(e.rg-.5)*mat.z*(1.-.75*hall);n=normalize(n+(flr?vec3(g.x,0.,g.y):sd?vec3(0.,g.y,g.x):vec3(g,0.)));
      float metal=mat.x,r=mat.y,grain=mat.z;
      if(useTex>.5){ // gilding painted into a texture is real gold too
        metal=max(metal,smoothstep(.62,.74,c.g/max(c.r,.01))*smoothstep(.68,.54,c.b/max(c.r,.01))*smoothstep(.35,.55,c.r));r=mix(r,.3,metal);
        if(rug.x>0.&&abs(P.x)<rug.x&&P.z>rug.y){r=.95;grain*=.5;}}
      vec3 b=pow(c,vec3(2.2))*(1.+(e.b-.5)*grain*.9)*(1.-grain*.38*smoothstep(.45,.95,e.a));r=clamp(r+(e.b-.5)*grain*.25,.15,1.);
      vec3 f0=mix(vec3(.04),b,metal),H=normalize(sun+V);float nv=max(dot(n,V),.02),nl=max(dot(n,sun),0.),nh=max(dot(n,H),0.),lh=max(dot(sun,H),.1);
      float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;vec3 spec=f0*a2/(max(lh*lh,.1)*(r+.5)*4.*d*d);
      vec3 amb=mix(gndCol,skyCol,.5+.5*n.y)+glow;
      if(hall>.5){vec2 q=lamp(P.xz);amb+=vec3(1.,.8,.55)*(n.y<-.5?.14:.36)*exp(-dot(q,q)*.16);}
      vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float z=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;vec2 ab=vec2(-1.04,1.04)*z+k.zw;
      vec3 o=b*(1.-metal)*(amb+sunCol*nl)+min(spec,vec3(1.2)*(.25+metal))*(1.-hall*(1.-metal))*sunCol*nl+around(reflect(-V,n),r)*(f0*ab.x+ab.y)*(1.+hall*metal*1.5);
      o=mix(o,1.-.25*exp(-(o-.75)*4.),step(.75,o));return pow(max(o,0.),vec3(.4545));}
    void main(){vec4 c=col;if(useTex>.5)c*=texture2D(tex,U);
    if(pbr>.5){c.rgb=material(c.rgb);if(rug.x>0.&&(abs(P.x)>rug.x||P.z<rug.y))c.a=mix(.74,.93,max(dot(normalize(eye-P),vec3(0.,1.,0.)),0.));}else
    if(lit>.5){vec3 n=normalize(N);float l=.68+.2*n.y+.2*max(dot(n,normalize(vec3(.35,.5,.8))),0.);if(toon>.5){float d=dot(n,normalize(vec3(.45,.55,.7)));
    // two tones: warm light, cool rosy shade; a thin light along the far side
    c.rgb*=mix(toon>1.5?vec3(.93,.80,.79):vec3(.80,.70,.80),vec3(1.),toon>1.5?smoothstep(-.3,.25,d):smoothstep(-.12,.1,d))*(1.+.05*smoothstep(.55,.95,d));
    c.rgb+=.10*smoothstep(.55,.8,dot(n,normalize(vec3(-.8,.45,-.35))));l=1.;}c.rgb*=l;}c.rgb*=dim;if(keep>.5)c.a=0.;gl_FragColor=c;}`));
  gl.linkProgram(prog); gl.useProgram(prog);
  const loc = {}; for (const u of ['vp','m','col','useTex','lit','dim','tex','ow','toon','er','pbr','hall','mat','eye','sun','sunCol','skyCol','gndCol','glow','rug','keep']) loc[u] = gl.getUniformLocation(prog, u);
  const at = ['p','n','t'].map(a => gl.getAttribLocation(prog, a)); at.forEach(a => gl.enableVertexAttribArray(a));

  function mesh(v) { // v: flat [x,y,z, nx,ny,nz, u,v]
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    return { b, n: v.length / 8 };
  }
  function grid(nu, nv, f) { // surface from f(u,v) -> [pos, normal]
    const out = [], put = (u, v) => { const [p, n] = f(u, v); out.push(...p, ...n, u, v); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i/nu, b = (i+1)/nu, c = j/nv, d = (j+1)/nv;
      put(a,c); put(b,c); put(b,d); put(a,c); put(b,d); put(a,d);
    }
    return mesh(out);
  }
  const TAU = Math.PI * 2;
  const quad = grid(1, 1, (u, v) => [[u - .5, .5 - v, 0], [0, 0, 1]]);
  const ball = grid(16, 12, (u, v) => { const a = u*TAU, b = v*Math.PI, p = [Math.sin(b)*Math.sin(a), Math.cos(b), Math.sin(b)*Math.cos(a)]; return [p, p]; });
  const dome = grid(16, 8, (u, v) => { const a = u*TAU, b = v*Math.PI*.55, p = [Math.sin(b)*Math.sin(a), Math.cos(b), Math.sin(b)*Math.cos(a)]; return [p, p]; });
  // tapered tube hanging from y=0 down to y=-1
  const tubes = {};
  const tube = (r0, r1) => tubes[r0 + ',' + r1] || (tubes[r0 + ',' + r1] = grid(12, 1, (u, v) => { const a = u*TAU, r = r0 + (r1-r0)*v; return [[r*Math.sin(a), -v, r*Math.cos(a)], [Math.sin(a), 0, Math.cos(a)]]; }));
  const box = (() => {
    const out = [], faces = [[[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]], [[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]], [[0,1,0],[1,0,0],[0,0,-1]], [[0,-1,0],[1,0,0],[0,0,1]]];
    for (const [n, r, u] of faces) for (const [a, b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
      out.push(...n.map((v, i) => (v + r[i]*a + u[i]*b) * .5), ...n, (a+1)/2, (1-b)/2);
    return mesh(out);
  })();

  function texture(src, mip) { // mip only for power-of-two canvases
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    return t;
  }
  // a separate shader for the landscape, sky and film passes
  function program(vs, fs, attrs, unis) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return { p, a: Object.fromEntries(attrs.map(n => [n, gl.getAttribLocation(p, n)])), u: Object.fromEntries(unis.map(n => [n, gl.getUniformLocation(p, n)])) };
  }
  const erosion = Erosion(gl);
  // [metal, roughness, stone grain, grain size] guessed from the colour: gilding is polished metal, the rest dressed stone
  const mats = {};
  const material = h => mats[h] || (mats[h] = (([r, g, b]) => r > .35 && g/r > .62 && b/r < .66 ? [1, .27, .1, .9] : r > .7 && b/r > .7 ? [0, .45, .75, .3] : r < .3 ? [.5, .38, .25, .8] : [0, .55, .45, .4])(rgb(h)));
  const FLIP = M.S(1, -1, 1);   // upside down, for reflections in the marble
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i+2), 16) / 255);
  function draw(msh, model, color, opt) {
    opt = opt || {};
    gl.bindBuffer(gl.ARRAY_BUFFER, msh.b);
    gl.vertexAttribPointer(at[0], 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(at[1], 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(at[2], 2, gl.FLOAT, false, 32, 24);
    gl.uniformMatrix4fv(loc.m, false, api.mirror ? M.mul(FLIP, model) : model);
    gl.uniform4f(loc.col, ...rgb(color), opt.alpha === undefined ? 1 : opt.alpha);
    gl.uniform1f(loc.useTex, opt.tex ? 1 : 0);
    gl.uniform1f(loc.lit, opt.flat || opt.ink > 0 ? 0 : 1);
    const mat = opt.pbr || (!opt.flat && !opt.toon && !(opt.ink > 0) && material(color));
    gl.uniform1f(loc.pbr, mat ? 1 : 0); if (mat) { gl.uniform4f(loc.mat, ...mat); gl.uniform2f(loc.rug, ...(opt.rug || [0, 0])); }
    gl.uniform1f(loc.keep, api.cutout && (opt.toon || opt.keep || opt.ink > 0) ? 1 : 0);   // the couple are left out of the motion blur
    gl.uniform1f(loc.ow, opt.ink > 0 ? opt.ink : 0); gl.uniform1f(loc.toon, +opt.toon || 0);
    // outlines: only the faces turned away from the camera
    if (opt.ink > 0) { gl.enable(gl.CULL_FACE); gl.cullFace(api.mirror ? gl.FRONT : gl.BACK); } else gl.disable(gl.CULL_FACE);
    if (opt.tex) gl.bindTexture(gl.TEXTURE_2D, opt.tex);
    if (opt.blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    gl.drawArrays(gl.TRIANGLES, 0, msh.n);
    if (opt.blend) { gl.disable(gl.BLEND); gl.depthMask(true); }
  }
  function begin(vp, bg, dim) {
    gl.useProgram(prog); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); at.forEach(a => gl.enableVertexAttribArray(a));
    if (api.target) gl.viewport(0, 0, ...api.target);
    else {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth * dpr | 0, h = canvas.clientHeight * dpr | 0;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    gl.enable(gl.DEPTH_TEST);
    if (bg) { gl.clearColor(...rgb(bg), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    gl.uniformMatrix4fv(loc.vp, false, vp); gl.uniform1f(loc.dim, dim);
    gl.uniform1i(loc.er, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, erosion.tex); gl.activeTexture(gl.TEXTURE0);
  }
  // the light the materials stand in; call after begin()
  function light({ eye, sun, sunCol, sky, ground, glow = [0, 0, 0], hall = 0 }) {
    const l = Math.hypot(...sun);
    gl.uniform3fv(loc.eye, eye); gl.uniform3fv(loc.sun, sun.map(v => v/l)); gl.uniform3fv(loc.sunCol, sunCol); gl.uniform3fv(loc.skyCol, sky); gl.uniform3fv(loc.gndCol, ground); gl.uniform3fv(loc.glow, glow); gl.uniform1f(loc.hall, hall);
  }
  const api = { gl, erosion, mesh, quad, ball, dome, box, tube, texture, draw, begin, light, program, mirror: false, cutout: false, target: null };
  return api;
}
