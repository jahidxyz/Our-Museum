// The finished picture: motion blur from the moving camera, soft bloom, colour grading.
// Needs WebGL 2; older phones simply get the picture without it.
function Post(E) {
  const gl = E.gl, two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  let where = '', kept = {}, scale = 1, slow = 0, frames = 0, sum = 0, rt = null, prev = null, prevEye = null, failed = !two;
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = failed ? null : E.program('attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}', `precision highp float;varying vec2 u;uniform sampler2D pic,dep;uniform mat4 was;uniform vec3 eye,f,r,up,shade,shine;uniform vec2 px;uniform float shutter,sat,clock,bloom,fixedCam;
    vec2 move(vec2 q){float d=texture2D(dep,q).r*2.-1.,z=2.*.1*240./(240.1-d*239.9);vec2 s=q*2.-1.;vec4 c=was*vec4(eye+(f+r*s.x+up*s.y)*z,1.);return c.w>.05?(q-(c.xy/c.w*.5+.5))*shutter:vec2(0.);}
    void main(){vec4 a=texture2D(pic,u);vec3 c=a.rgb;
      // blur along the path each point travelled; the couple themselves stay sharp
      if(fixedCam<.5&&a.a>.5){vec2 v=move(u);float l=length(v);if(l>.0009){v*=min(1.,.028/l);float w=1.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
        for(int i=1;i<=7;i++){vec4 q=texture2D(pic,u+v*((float(i)+j)/7.-.5));float k=step(.5,q.a);c+=q.rgb*k;w+=k;}c/=w;}}
      // light spilling from bright places
      vec3 g=vec3(0.);for(int i=0;i<6;i++){float an=float(i)*1.0472;vec2 o=vec2(cos(an),sin(an))*px;g+=max(texture2D(pic,u+o*7.,3.).rgb-.66,0.)+max(texture2D(pic,u+o*22.,4.6).rgb-.62,0.)*.9;}
      c+=g*bloom/6.;
      // grade: gentle film curve, tinted shadows and highlights, saturation, vignette
      float y=dot(c,vec3(.299,.587,.114));c=mix(vec3(y),c,sat);c=mix(c,c*c*(3.-2.*c),.12);c*=mix(shade,shine,smoothstep(.05,.8,y));
      vec2 e=u-.5;c*=1.-dot(e,e)*.42;c=min(c,.86+.14*(1.-exp(-(max(c,.86)-.86)/.14)));
      c+=(fract(sin(dot(gl_FragCoord.xy+clock,vec2(12.9898,78.233)))*43758.5)-.5)/170.;gl_FragColor=vec4(c,1.);}`,
    ['p'], ['pic', 'dep', 'was', 'eye', 'f', 'r', 'up', 'shade', 'shine', 'px', 'shutter', 'sat', 'clock', 'bloom', 'fixedCam']);
  function build(w, h) {
    if (rt) { gl.deleteTexture(rt.pic); gl.deleteTexture(rt.dep); gl.deleteRenderbuffer(rt.c); gl.deleteRenderbuffer(rt.d); gl.deleteFramebuffer(rt.ms); gl.deleteFramebuffer(rt.fb); }
    const n = Math.min(scale < .8 ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES)), t = (int, fmt, type, min) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? min : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
    const rb = f => { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); return b; };
    gl.activeTexture(gl.TEXTURE0);
    rt = { w, h, pic: t(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR), dep: t(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), c: rb(gl.RGBA8), d: rb(gl.DEPTH_COMPONENT24), ms: gl.createFramebuffer(), fb: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rt.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rt.d);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt.pic, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, rt.dep, 0);
    if (!ok || gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) failed = true;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  return {
    get on() { return !failed; }, get scale() { return scale; },
    // picture size for this frame; drops when the phone cannot keep up, so the story never stutters
    // (garden and hall are measured separately: the hall is lighter, so photos stay sharp)
    size(dt, place) {
      if (place !== where) { kept[where] = scale; where = place; scale = kept[place] || 1; slow = frames = sum = 0; }
      const least = Math.max(.55, .8/Math.min(window.devicePixelRatio || 1, 2));
      if (dt > 0 && dt < .5) { sum += dt; if (++frames >= 45) { const ms = sum/frames*1000; frames = sum = 0; slow = ms > 27 ? slow + 1 : 0; if (slow >= 2 && scale > least) { scale = Math.max(least, scale*.8); slow = 0; } } }
      const c = gl.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2)*(failed ? scale : 1), w = Math.max(1, c.clientWidth*dpr | 0), h = Math.max(1, c.clientHeight*dpr | 0);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      return failed ? [w, h] : [Math.max(1, w*scale | 0), Math.max(1, h*scale | 0)];
    },
    start(w, h) {
      if (!failed && (!rt || rt.w !== w || rt.h !== h)) build(w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, failed ? null : rt.ms); E.target = [w, h]; E.cutout = !failed; gl.viewport(0, 0, w, h); gl.depthMask(true);
    },
    finish(view, look, dt, clock) {
      E.cutout = false; if (failed) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.fb);
      gl.blitFramebuffer(0, 0, rt.w, rt.h, 0, 0, rt.w, rt.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.useProgram(sh.p); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(sh.a.p); gl.vertexAttribPointer(sh.a.p, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rt.dep); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.pic); gl.generateMipmap(gl.TEXTURE_2D);
      const u = sh.u, cut = !prev || Math.hypot(...view.eye.map((v, i) => v - prevEye[i])) > 1.2;   // a cut to a new shot is not movement
      gl.uniform1i(u.pic, 0); gl.uniform1i(u.dep, 1); gl.uniformMatrix4fv(u.was, false, cut ? view.vp : prev); gl.uniform1f(u.fixedCam, cut ? 1 : 0);
      gl.uniform3fv(u.eye, view.eye); gl.uniform3fv(u.f, view.f); gl.uniform3fv(u.r, view.r.map(v => v*view.tan*view.asp)); gl.uniform3fv(u.up, view.u.map(v => v*view.tan));
      gl.uniform2f(u.px, 1/gl.canvas.clientWidth, 1/gl.canvas.clientHeight); gl.uniform1f(u.shutter, Math.min(1.2, .018/Math.max(dt, .008))); gl.uniform1f(u.clock, clock % 97);
      gl.uniform3fv(u.shade, look.shade); gl.uniform3fv(u.shine, look.shine); gl.uniform1f(u.sat, look.sat); gl.uniform1f(u.bloom, look.bloom);
      gl.drawArrays(gl.TRIANGLES, 0, 3); prev = view.vp; prevEye = view.eye.slice();
    }
  };
}
