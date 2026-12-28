// The sky: sunlight scattered through a layered atmosphere, and volumetric clouds drifting through it.
function Sky(E) {
  const gl = E.gl, HP = 'precision highp float;';
  const full = new Float32Array([-1, -1, 3, -1, -1, 3]), buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, full, gl.STATIC_DRAW);
  const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  function target(w, h, repeat) {
    const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fb, w, h };
  }
  function pass(sh, to) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(sh.p);
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(sh.a.p); gl.vertexAttribPointer(sh.a.p, 2, gl.FLOAT, false, 0, 0);
  }

  // ---- atmosphere: Rayleigh + Mie + ozone, marched into a small map of the whole sky ----
  const air = E.program(VS, `${HP}varying vec2 u;uniform vec3 sun;uniform float time;
    const float R=6360.,T=6430.;const vec3 bR=vec3(5.8e-3,13.5e-3,33.1e-3),bO=vec3(.65e-3,1.88e-3,.085e-3);const float bM=3.6e-3;
    float exitT(vec3 o,vec3 d){float b=dot(o,d);return -b+sqrt(max(b*b-(dot(o,o)-T*T),0.));}
    vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}
    void main(){float an=(u.x-.5)*6.2831853,q=u.y*2.-1.,y=max(q*abs(q),.002);vec3 d=vec3(sin(an)*sqrt(1.-y*y),y,-cos(an)*sqrt(1.-y*y));
      vec3 o=vec3(0.,R+.6,0.);float L=exitT(o,d);vec3 od=vec3(0.),sr=vec3(0.),sm=vec3(0.);float prev=0.;
      for(int i=0;i<20;i++){float t=L*pow((float(i)+1.)/20.,2.),s=t-prev;vec3 p=o+d*(t+prev)*.5;prev=t;float h=length(p)-R;vec3 e=dens(h)*s;od+=e;
        float ls=exitT(p,sun)/6.,b=dot(p,sun),low=length(p-sun*b);vec3 lo=vec3(0.);
        for(int j=0;j<6;j++)lo+=dens(max(length(p+sun*(float(j)+.5)*ls)-R,0.))*ls;
        float lit=b>0.?1.:smoothstep(R-14.,R+4.,low);
        vec3 tr=exp(-(bR*(od.x+lo.x)+bM*1.1*(od.y+lo.y)+bO*(od.z+lo.z)))*lit;sr+=tr*e.x;sm+=tr*e.y;}
      float m=dot(d,sun),pr=.0597*(1.+m*m),g=.76,pm=.1194*(1.-g*g)*(1.+m*m)/((2.+g*g)*pow(1.+g*g-2.*g*m,1.5));
      float s=clamp(time,0.,1.),k=clamp(time-1.,0.,1.);
      vec3 c=1.-exp(-(sr*bR*pr+sm*bM*pm)*mix(17.,30.,s));
      // a painter's hand: a little rose near the horizon, and moonlit blue at night
      float up=pow(clamp(y*2.2,0.,1.),.7);
      vec3 rose=mix(mix(vec3(1.,.78,.58),vec3(1.,.48,.42),s),mix(vec3(.50,.55,.72),vec3(.46,.24,.50),s),up);
      vec3 dark=mix(vec3(.36,.32,.50),vec3(.045,.06,.17),up);
      c=mix(mix(c,rose,mix(.38,.5,s)),dark,k);gl_FragColor=vec4(sqrt(c),1.);}`, ['p'], ['sun', 'time']);
  const map = target(256, 128, true); let mapped = -9;

  // ---- clouds: a slab of vapour, marched step by step, lit through itself towards the sun ----
  const vapour = E.program(VS, `${HP}varying vec2 u;uniform vec3 f,r,up,sun,flash;uniform float time,clock;uniform sampler2D er,air;
    float dens(vec3 p){float h=(p.y-70.)/46.;if(h<0.||h>1.)return 0.;vec2 q=p.xz*.0021+vec2(clock*.00042,clock*.00016)+h*vec2(.02,.012);
      float a=texture2D(er,q,2.5).b,b=texture2D(er,q*3.7+.3+h*.09,1.).b,e=texture2D(er,q*11.+h*.21).a;
      float d=a*.72+b*.36-.575-.3*pow(abs(h-.3)*1.35,1.5);return clamp((d-e*.075)*5.2,0.,1.);}
    vec3 skyAt(vec3 d){float y=max(d.y,0.);vec3 c=texture2D(air,vec2(atan(d.x,-d.z)/6.2831853+.5,.5+.5*sqrt(y))).rgb;return c*c;}
    void main(){vec2 s=u*2.-1.;vec3 d=normalize(f+r*s.x+up*s.y);if(d.y<.035){gl_FragColor=vec4(0.);return;}
      float t0=70./d.y,t1=min(116./d.y,t0+190.),dt=(t1-t0)/30.,T=1.;vec3 c=vec3(0.);
      float dusk=clamp(time,0.,1.),k=clamp(time-1.,0.,1.),j=.5;
      vec3 L=normalize(mix(vec3(sun.x,max(sun.y,.12),sun.z),vec3(-.15,.34,-.92),k)),lc=mix(mix(vec3(1.5,1.28,1.),vec3(1.75,.82,.52),dusk),vec3(.40,.45,.68),k),ac=mix(mix(vec3(.62,.62,.74),vec3(.52,.32,.50),dusk),vec3(.10,.11,.22),k)+flash*.35;
      float m=dot(d,L),ph=.42+.75*pow(max(m,0.),7.)+.12*(1.-m);
      for(int i=0;i<30;i++){vec3 p=d*(t0+(float(i)+j)*dt);float q=dens(p);if(q>.01){
          float o=dens(p+L*7.)+dens(p+L*17.)*1.3+dens(p+L*32.)*1.6,h=(p.y-70.)/46.,a=1.-exp(-q*dt*.085);
          vec3 li=lc*ph*(exp(-o*1.15)+.22*exp(-o*.3))*(1.-.55*exp(-q*4.))+ac*(.45+.65*h);c+=T*a*li;T*=1.-a;if(T<.03)break;}}
      float far=smoothstep(.035,.17,d.y);vec3 col=mix(skyAt(d)*(1.-T),c,far*.88);gl_FragColor=vec4(sqrt(clamp(col,0.,1.)),(1.-T)*far);}`,
    ['p'], ['f', 'r', 'up', 'sun', 'flash', 'time', 'clock', 'er', 'air']);
  let cloud = null;

  // the sun sinks behind the lake while the story goes on
  const sunAt = time => { const s = Math.min(1, Math.max(0, time)), k = Math.min(1, Math.max(0, time - 1)), v = [-.45, .2 - .165*s - .4*k, -.87], l = Math.hypot(...v); return v.map(q => q/l); };
  return {
    sunAt, get map() { return map.tex; }, get cloud() { return cloud && cloud.tex; },
    // before the frame: refresh the atmosphere when the hour changes, and march the clouds at low resolution
    prepare(view, time, clock, flash, w, h) {
      const sun = sunAt(time); gl.activeTexture(gl.TEXTURE0);
      if (Math.abs(time - mapped) > .006) { mapped = time; pass(air, map); gl.uniform3fv(air.u.sun, sun); gl.uniform1f(air.u.time, time); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const k = Math.min(1, 340/Math.max(w, h)), cw = Math.max(8, w*k | 0), ch = Math.max(8, h*k | 0);
      if (!cloud || cloud.w !== cw || cloud.h !== ch) { if (cloud) { gl.deleteTexture(cloud.tex); gl.deleteFramebuffer(cloud.fb); } cloud = target(cw, ch); }
      pass(vapour, cloud); const u = vapour.u;
      gl.bindTexture(gl.TEXTURE_2D, map.tex); gl.uniform1i(u.air, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, E.erosion.tex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.er, 2);
      gl.uniform3fv(u.f, view.f); gl.uniform3fv(u.r, view.r.map(v => v*view.tan*view.asp)); gl.uniform3fv(u.up, view.u.map(v => v*view.tan)); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.flash, flash); gl.uniform1f(u.time, time); gl.uniform1f(u.clock, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  };
}
