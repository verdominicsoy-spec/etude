// The table: sheets of paper in nearly one tone, marbled and drifting too slowly to catch your eye. One edge is clay.
// It draws 20 times a second at most, stops when you can't see it, and holds still if you've asked for less motion.
(() => {
  const box = document.querySelector('#wash'), c = box.firstElementChild, calm = matchMedia('(prefers-reduced-motion:reduce)'), night = matchMedia('(prefers-color-scheme:dark)');
  const V = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`, F = `#version 300 es
precision highp float;uniform float t,dpr;uniform vec3 lo,hi,clay;uniform float deep;out vec4 o;
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453)*6.2831853;}
// Gradient noise whose gradients turn with time, so shapes fold into each other and never slide past
float n(vec2 p,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r[4];for(int k=0;k<4;k++){vec2 g=vec2(k&1,k>>1);vec2 h=hash(i+g);float w=h.x+s*(.6+h.y*.13);r[k]=dot(vec2(cos(w),sin(w)),f-g);}return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y);}
void main(){
  vec2 p=gl_FragCoord.xy/dpr/300.;p=mat2(.86,.5,-.5,.86)*p;
  vec2 q=vec2(n(p*.8+3.,t),n(p*.8+17.,t*.9));
  float h=n(p*vec2(.8,1.25)+q*1.5,t*.7)+.28*n(p*2.1+q*2.+9.,t);
  float v=h*5.5+3.,i=floor(v),f=v-i;vec2 g=vec2(dFdx(v),dFdy(v))*dpr;float m=max(length(g),.0025);
  // f/m and (1-f)/m are the distances, in points, to the sheet's own edge and to the next one lying over it
  float below=f/m,above=(1.-f)/m,edge=clamp(below*dpr*.7,0.,1.);
  float tone=mix(i-1.,i,edge)/6.;
  vec3 col=mix(lo,hi,clamp(tone,0.,1.));
  float side=.55+.45*dot(g/m,normalize(vec2(.5,-.85)));
  col*=1.-deep*side*(exp(-above/2.5)*.5+exp(-above/11.))*edge;
  col+=(hi-lo)*.55*exp(-below/1.1)*(1.-side)*edge;
  col=mix(col,clay,(1.-smoothstep(.5,1.6,below))*(i==4.?.35+deep*.5:0.));
  o=vec4(col,1);
}`;
  let gl, at, wait, frame, t = Math.random() * 900, last = 0;
  const rgb = s => s.match(/\w\w/g).map(x => parseInt(x, 16) / 255);
  function make() {
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return;
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return } gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(['t', 'dpr', 'lo', 'hi', 'clay', 'deep'].map(k => [k, gl.getUniformLocation(p, k)]));
  }
  function draw() {
    if (!gl || gl.isContextLost()) return; const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(box.clientWidth * d), h = Math.round(box.clientHeight * d); if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h) }
    const m = document.documentElement.dataset.mode, dark = m === 'dark' || m !== 'light' && night.matches;
    gl.uniform1f(at.t, t); gl.uniform1f(at.dpr, d); gl.uniform1f(at.deep, dark ? .5 : .085);
    gl.uniform3fv(at.lo, rgb(dark ? '0F0F0E' : 'E6E1D5')); gl.uniform3fv(at.hi, rgb(dark ? '242220' : 'F5F3EC')); gl.uniform3fv(at.clay, rgb('D97757')); gl.drawArrays(gl.TRIANGLES, 0, 3); c.style.opacity = 1;
  }
  const seen = () => !document.hidden && document.querySelector('#over').hidden;
  // Too slow to draw? Then it's a still picture
  let looks = 0, slow = false; const time = () => { const a = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (++looks > 2 && performance.now() - a > 25) slow = true };
  function step(now) { frame = 0; if (!seen()) { last = 0; return } t += Math.min(now - (last || now), 100) / 1000 * .05; last = now; looks < 6 ? time() : draw(); if (!calm.matches && !slow) wait = setTimeout(() => frame = requestAnimationFrame(step), 45) }
  const wake = () => { clearTimeout(wait); cancelAnimationFrame(frame); if (gl) frame = requestAnimationFrame(step) };
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); c.style.opacity = 0 }); c.addEventListener('webglcontextrestored', () => { make(); wake() });
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake); night.addEventListener('change', wake); addEventListener('resize', () => { draw(); wake() });
  new MutationObserver(wake).observe(document.querySelector('#over'), { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
  make(); wake();
})();
