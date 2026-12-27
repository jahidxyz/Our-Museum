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
  const gl = canvas.getContext('webgl', { antialias: true });
  if (!gl) throw new Error('This browser cannot show 3D (WebGL is off).');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `attribute vec3 p,n;attribute vec2 t;uniform mat4 vp,m;uniform float ow;varying vec3 N;varying vec2 U;
    void main(){N=mat3(m)*n;U=t;vec4 w=m*vec4(p,1.);if(ow>0.)w.xyz+=normalize(N)*ow;gl_Position=vp*w;}`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 N;varying vec2 U;uniform vec4 col;uniform sampler2D tex;uniform float useTex,lit,dim,toon;
    void main(){vec4 c=col;if(useTex>.5)c*=texture2D(tex,U);
    if(lit>.5){vec3 n=normalize(N);float l=.68+.2*n.y+.2*max(dot(n,normalize(vec3(.35,.5,.8))),0.);if(toon>.5){float d=dot(n,normalize(vec3(.45,.55,.7)));
    // two tones: warm light, cool rosy shade; a thin light along the far side
    c.rgb*=mix(toon>1.5?vec3(.93,.80,.79):vec3(.80,.70,.80),vec3(1.),toon>1.5?smoothstep(-.3,.25,d):smoothstep(-.12,.1,d))*(1.+.05*smoothstep(.55,.95,d));
    c.rgb+=.10*smoothstep(.55,.8,dot(n,normalize(vec3(-.8,.45,-.35))));l=1.;}c.rgb*=l;}c.rgb*=dim;gl_FragColor=c;}`));
  gl.linkProgram(prog); gl.useProgram(prog);
  const loc = {}; for (const u of ['vp','m','col','useTex','lit','dim','tex','ow','toon']) loc[u] = gl.getUniformLocation(prog, u);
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
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i+2), 16) / 255);
  function draw(msh, model, color, opt) {
    opt = opt || {};
    gl.bindBuffer(gl.ARRAY_BUFFER, msh.b);
    gl.vertexAttribPointer(at[0], 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(at[1], 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(at[2], 2, gl.FLOAT, false, 32, 24);
    gl.uniformMatrix4fv(loc.m, false, model);
    gl.uniform4f(loc.col, ...rgb(color), opt.alpha === undefined ? 1 : opt.alpha);
    gl.uniform1f(loc.useTex, opt.tex ? 1 : 0);
    gl.uniform1f(loc.lit, opt.flat || opt.ink > 0 ? 0 : 1);
    gl.uniform1f(loc.ow, opt.ink > 0 ? opt.ink : 0); gl.uniform1f(loc.toon, +opt.toon || 0);
    // outlines: only the faces turned away from the camera
    if (opt.ink > 0) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); } else gl.disable(gl.CULL_FACE);
    if (opt.tex) gl.bindTexture(gl.TEXTURE_2D, opt.tex);
    if (opt.blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    gl.drawArrays(gl.TRIANGLES, 0, msh.n);
    if (opt.blend) { gl.disable(gl.BLEND); gl.depthMask(true); }
  }
  function begin(vp, bg, dim) {
    gl.useProgram(prog); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); at.forEach(a => gl.enableVertexAttribArray(a));
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth * dpr | 0, h = canvas.clientHeight * dpr | 0;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST);
    if (bg) { gl.clearColor(...rgb(bg), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    gl.uniformMatrix4fv(loc.vp, false, vp); gl.uniform1f(loc.dim, dim);
  }
  return { gl, mesh, quad, ball, dome, box, tube, texture, draw, begin };
}
