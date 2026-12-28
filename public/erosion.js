// Erosion noise: smooth hills first, then finer and finer gullies that run down the slope they lie on.
// The same recipe is used twice: on the graphics chip for a repeating detail texture, and here in JS for the mountains.
function Erosion(gl) {
  const fract = x => x - Math.floor(x), TAU = Math.PI*2;
  const hash = (x, y) => [fract(Math.sin(x*127.1 + y*311.7)*43758.5453)*2 - 1, fract(Math.sin(x*269.5 + y*183.3)*43758.5453)*2 - 1];
  // gradient noise with its slope: [value, d/dx, d/dy]
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const q = f => f*f*f*(f*(f*6 - 15) + 10), dq = f => 30*f*f*(f*(f - 2) + 1), ux = q(fx), uy = q(fy), dx = dq(fx), dy = dq(fy);
    const a = hash(ix, iy), b = hash(ix+1, iy), c = hash(ix, iy+1), d = hash(ix+1, iy+1);
    const va = a[0]*fx + a[1]*fy, vb = b[0]*(fx-1) + b[1]*fy, vc = c[0]*fx + c[1]*(fy-1), vd = d[0]*(fx-1) + d[1]*(fy-1), k = va - vb - vc + vd;
    const mixg = i => a[i] + ux*(b[i]-a[i]) + uy*(c[i]-a[i]) + ux*uy*(a[i]-b[i]-c[i]+d[i]);
    return [va + ux*(vb-va) + uy*(vc-va) + ux*uy*k, mixg(0) + dx*(uy*k + vb - va), mixg(1) + dy*(ux*k + vc - va)];
  }
  // waves laid across the slope, blended from the cells around the point
  function gullies(x, y, sx, sy) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; let v = 0, gx = 0, gy = 0, wt = 0;
    for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) {
      const h = hash(ix - i, iy - j), px = fx + i - h[0]*.5, py = fy + j - h[1]*.5, w = Math.exp(-2*(px*px + py*py)), m = (px*sx + py*sy)*TAU;
      v += Math.cos(m)*w; gx -= Math.sin(m)*(px + sx)*w; gy -= Math.sin(m)*(py + sy)*w; wt += w;
    }
    return [v/wt, gx/wt, gy/wt];
  }
  // [height about -1..1, how far down in a gully 0..1]
  function height(x, y, octaves = 4) {
    let n = 0, nx = 0, ny = 0, a = 1, f = 1;
    for (let i = 0; i < 4; i++) { const q = noise(x*f, y*f); n += q[0]*a; nx += q[1]*a*f; ny += q[2]*a*f; a *= .45; f *= 2; }
    const dx = ny*1.1, dy = -nx*1.1; let h = 0, hx = 0, hy = 0; a = .5; f = 2.2;
    for (let i = 0; i < octaves; i++) { const e = gullies(x*f, y*f, dx + hy, dy - hx); h += e[0]*a; hx += e[1]*a; hy += e[2]*a; a *= .5; f *= 2; }
    return [n + h*.22, .5 - h*.5];
  }

  // ---- repeating 512px detail: slope in red and green, height in blue, gully depth in alpha ----
  function bake() {
    const size = 512, vs = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;varying vec2 u;
      vec2 hash(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453)*2.-1.;}
      vec3 noise(vec2 p,float per){vec2 i=floor(p),f=p-i,q=f*f*f*(f*(f*6.-15.)+10.),dq=30.*f*f*(f*(f-2.)+1.);
        vec2 a=hash(mod(i,per)),b=hash(mod(i+vec2(1.,0.),per)),c=hash(mod(i+vec2(0.,1.),per)),d=hash(mod(i+1.,per));
        float va=dot(a,f),vb=dot(b,f-vec2(1.,0.)),vc=dot(c,f-vec2(0.,1.)),vd=dot(d,f-1.),k=va-vb-vc+vd;
        return vec3(va+q.x*(vb-va)+q.y*(vc-va)+q.x*q.y*k,a+q.x*(b-a)+q.y*(c-a)+q.x*q.y*(a-b-c+d)+dq*(q.yx*k+vec2(vb,vc)-va));}
      vec3 gullies(vec2 p,vec2 s,float per){vec2 ip=floor(p),f=p-ip;vec3 v=vec3(0.);float wt=0.;
        for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 o=vec2(float(i),float(j)),q=f+o-hash(mod(ip-o,per))*.5;float w=exp(-2.*dot(q,q)),m=dot(q,s)*6.2831853;
          v+=vec3(cos(m),-sin(m)*(q+s))*w;wt+=w;}return v/wt;}
      vec2 height(vec2 p){vec3 n=vec3(0.);float a=1.,f=1.;
        for(int i=0;i<4;i++){vec3 q=noise(p*f,6.*f);n+=vec3(q.x*a,q.yz*a*f);a*=.45;f*=2.;}
        vec2 s=vec2(n.z,-n.y)*1.1;s*=min(1.,1.1/max(length(s),.01));vec3 h=vec3(0.);a=.5;f=2.;
        for(int i=0;i<4;i++){vec2 q=s+vec2(h.z,-h.y);h+=gullies(p*f,q*min(1.,1.35/max(length(q),.01)),6.*f)*a;a*=.5;f*=2.;}
        return vec2(n.x+h.x*.22,.5-h.x*.5);}
      void main(){vec2 p=u*6.,h=height(p);float e=6./${size}.;
        vec2 g=vec2(height(p+vec2(e,0.)).x,height(p+vec2(0.,e)).x)-h.x;
        gl_FragColor=vec4(.5-g/e*.14,h.x*.42+.5,h.y);}`;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
    let ok = gl.getProgramParameter(p, gl.LINK_STATUS);
    if (ok) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      if (ok) {
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
        const at = gl.getAttribLocation(p, 'p'); gl.useProgram(p); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, size, size); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE2);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.bindTexture(gl.TEXTURE_2D, t);
    }
    // a phone that cannot do this gets flat, plain surfaces instead
    if (!ok) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 128]));
    else { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    gl.activeTexture(gl.TEXTURE0);
    return t;
  }

  // ---- a ring of mountains around the garden: [x, y, z, nx, ny, nz, gully] ----
  function mountains(from, to) {
    const N = 300, R = 30, at = [], put = [];
    const lift = (x, z) => {
      const r = Math.hypot(x, z), k = Math.max(0, Math.min(1, (r - from - 3)/(to*.72 - from))), e = k*k*(3 - 2*k), [h, g] = height(x*.021 + 3.1, z*.021 + 8.7);
      // a valley where the sun goes down
      const sun = Math.exp(-(Math.pow(Math.atan2(x, -z) + .478, 2))/.05);
      return [-.35 + e*(15 + h*15)*(1 - .62*sun) + k*1.2, g];
    };
    for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) {
      const a = i/N*TAU, r = from + (to - from)*Math.pow(j/R, 1.35), x = Math.sin(a)*r, z = -Math.cos(a)*r, e = .7, [y, g] = lift(x, z);
      const nx = y - lift(x + e, z)[0], nz = y - lift(x, z + e)[0], l = Math.hypot(nx, e, nz);
      at.push(x, y, z, nx/l, e/l, nz/l, g);
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j*(N + 1) + i, b = a + N + 1; put.push(a, a + 1, b + 1, a, b + 1, b); }
    return { at: new Float32Array(at), put: new Uint16Array(put) };
  }
  // how high the mountains stand above the horizon in each direction, seen from the lake (for its reflection)
  function skyline(at, x0, z0) {
    const top = new Uint8Array(256*4);
    for (let i = 0; i < at.length; i += 7) { const x = at[i] - x0, z = at[i+2] - z0, k = Math.floor(((Math.atan2(x, -z)/TAU + 1.5) % 1)*256), v = Math.round(Math.min(255, Math.max(0, at[i+1]/Math.hypot(x, z)*600))); for (const q of [k, (k + 1) % 256]) top[q*4] = Math.max(top[q*4], v); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, top);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  return { tex: bake(), height, mountains, skyline };
}
