// The table: sheets of paper in nearly one tone, marbled and drifting too slowly to catch your eye. One edge is clay.
// It draws 13 times a second at most, which is plenty for something this slow, stops when you can't see it, and holds still if you've asked for less motion.
(() => {
  const box = document.querySelector('#wash'), c = box.firstElementChild, calm = matchMedia('(prefers-reduced-motion:reduce)'), night = matchMedia('(prefers-color-scheme:dark)');
  const V = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`, F = `#version 300 es
precision highp float;uniform float t,dpr;uniform vec3 lo0,hi0,clay;uniform float deep;uniform vec4 glass[3],rip;uniform vec4 rad[3];uniform vec3 won;uniform vec3 wlo,whi;out vec4 o;
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453)*6.2831853;}
// Gradient noise whose gradients turn with time, so shapes fold into each other and never slide past
float n(vec2 p,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r[4];for(int k=0;k<4;k++){vec2 g=vec2(k&1,k>>1);vec2 h=hash(i+g);float w=h.x+s*(.6+h.y*.13);r[k]=dot(vec2(cos(w),sin(w)),f-g);}return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y);}
// How far inside a pane, whose four corners are cut as cut() does in app.js
float inside(vec2 p,vec4 b,vec4 r){vec2 h=(b.zw-b.xy)*.5,q=p-(b.xy+b.zw)*.5;float k=q.x<0.?(q.y>0.?r.x:r.w):(q.y>0.?r.y:r.z);vec2 e=abs(q)-h+k;return k-min(max(e.x,e.y),0.)-length(max(e,0.));}
void main(){
  vec2 at=gl_FragCoord.xy/dpr;float far=distance(at,won.xy);
  // A piece lands and a ring runs out through the paper
  float ring=0.;if(rip.w>0.){vec2 d=at-rip.xy;float l=length(d)+.01,x=(l-rip.z*380.)/40.;ring=rip.w*exp(-rip.z*2.4)*exp(-x*x);at-=d/l*ring*24.*sin(x*2.4);ring*=cos(x*2.4);}
  // Under a pane the paper is frosted, and the pane's rounded rim bends it
  bool frost=false;
  for(int k=2;k>=0;k--){if(glass[k].z<=glass[k].x)continue;vec2 w=gl_FragCoord.xy/dpr;float d=inside(w,glass[k],rad[k]);if(d<=0.)continue;frost=true;
    float b=max(1.-d/18.,0.);vec2 out_=vec2(inside(w-vec2(.5,0),glass[k],rad[k])-inside(w+vec2(.5,0),glass[k],rad[k]),inside(w-vec2(0,.5),glass[k],rad[k])-inside(w+vec2(0,.5),glass[k],rad[k]));at-=out_*b*b*26.;break;}
  vec2 p=at/300.;p=mat2(.86,.5,-.5,.86)*p;
  vec2 q=vec2(n(p*.8+3.,t),n(p*.8+17.,t*.9));
  float h=n(p*vec2(.8,1.25)+q*1.5,t*.7)+.28*n(p*2.1+q*2.+9.,t);
  float v=h*5.5+3.,i=floor(v),f=v-i;vec2 g=vec2(dFdx(v),dFdy(v))*dpr;float m=max(length(g),.0025);
  // f/m and (1-f)/m are the distances, in points, to the sheet's own edge and to the next one lying over it
  float below=f/m,above=(1.-f)/m,side=.55+.45*dot(g/m,normalize(vec2(.5,-.85)));vec3 col;
  // Winning soaks the sheets in clay, outwards from the fallen king, sheet by sheet
  float w=smoothstep(0.,60.,won.z-far+(i-3.)*46.);vec3 lo=mix(lo0,wlo,w),hi=mix(hi0,whi,w),line=mix(clay,mix(whi,vec3(1),.35),w);
  if(frost){
    const float R=9.;
    col=mix(lo,hi,clamp((i-.5*max(1.-below/R,0.)+.5*max(1.-above/R,0.))/6.,0.,1.));
    col*=1.-deep*side*.95*max(exp(-above/17.),exp(-below/7.));
    float d=i==4.?below:i==3.?above:99.;col=mix(col,line,exp(-d*d/70.)*(.15+deep*.15));
    col=col*1.12+(hash(floor(gl_FragCoord.xy)).x/6.2831853-.5)*.022;
  }else{
    float edge=clamp(below*dpr*.7,0.,1.);
    col=mix(lo,hi,clamp(mix(i-1.,i,edge)/6.,0.,1.));
    col*=1.-deep*side*(exp(-above/2.5)*.5+exp(-above/11.))*edge;
    col+=(hi-lo)*.55*exp(-below/1.1)*(1.-side)*edge;
    col=mix(col,line,(1.-smoothstep(.8,2.2,below))*(i==4.?.5+deep*.6:0.));
  }
  o=vec4(col*(1.+ring*.34)+ring*.02,1);
}`;
  let gl, at, wait, frame, t = Math.random() * 900, last = 0;
  const rgb = s => s.match(/\w\w/g).map(x => parseInt(x, 16) / 255);
  function make() {
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return;
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return } gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(['t', 'dpr', 'lo0', 'hi0', 'clay', 'deep', 'glass', 'rad', 'rip', 'won', 'wlo', 'whi'].map(k => [k, gl.getUniformLocation(p, k)]));
  }
  function draw() {
    if (!gl || gl.isContextLost()) return; const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(box.clientWidth * d), h = Math.round(box.clientHeight * d); if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h) }
    const m = document.documentElement.dataset.mode, dark = m === 'dark' || m !== 'light' && night.matches;
    const H = box.clientHeight, G = new Float32Array(12), R = new Float32Array(12);
    [...document.querySelectorAll('#floor,#board,.paper')].map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width).slice(0, 3).forEach(([e, r], k) => { G.set([r.left, H - r.bottom, r.right, H - r.top], k * 4); e.dataset.r && R.set(e.dataset.r.split(','), k * 4) });
    gl.uniform4fv(at.glass, G); gl.uniform4fv(at.rad, R); const age = (performance.now() - hit.at) / 1000; gl.uniform4f(at.rip, hit.x, H - hit.y, age, age >= 0 && age < 1.6 ? hit.k : 0);
    const u = clamp01((performance.now() - win.at) / 2200), reach = win.on ? u * u * (3 - 2 * u) * Math.hypot(box.clientWidth, H) * 1.25 : 0; gl.uniform3f(at.won, win.x, H - win.y, win.on ? (moving() ? reach : 9e3) - 140 : -9e3);
    gl.uniform1f(at.t, t); gl.uniform1f(at.dpr, d); gl.uniform1f(at.deep, dark ? .6 : .17);
    gl.uniform3fv(at.wlo, rgb(dark ? '4A2114' : 'E3987B')); gl.uniform3fv(at.whi, rgb(dark ? 'A9563B' : 'F6CDB9')); gl.uniform3fv(at.lo0, rgb(dark ? '0C0C0B' : 'DCD3C1')); gl.uniform3fv(at.hi0, rgb(dark ? '3D3931' : 'F9F6EF')); gl.uniform3fv(at.clay, rgb('D97757')); gl.drawArrays(gl.TRIANGLES, 0, 3); c.style.opacity = 1;
  }
  // What the game does to the paper
  const clamp01 = x => Math.min(1, Math.max(0, x)), hit = { at: -9e9, x: 0, y: 0, k: 0 }, win = { at: 0, x: 0, y: 0, on: false }, moving = () => !calm.matches && !slow;
  let busy = 0; const stir = ms => { busy = Math.max(busy, performance.now() + ms); wake() };
  window.marbling = { ripple(x, y, k) { if (moving()) { Object.assign(hit, { at: performance.now(), x, y, k }); stir(1600) } }, bloom(x, y) { Object.assign(win, { at: performance.now(), x, y, on: true }); stir(2300) }, clear() { if (win.on) { win.on = false; wake() } } };
  const seen = () => !document.hidden && document.querySelector('#over').hidden;
  // Too slow to draw? Then it's a still picture
  let looks = 0, slow = false, late = 0, again = 0; const time = () => { const a = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (++looks > 2 && performance.now() - a > 25 && ++late > 2) slow = true };
  function step(now) { frame = 0; if (!seen()) { last = 0; return } if (!calm.matches && !slow) t += Math.min(now - (last || now), 100) / 1000 * .07; last = now; looks < 6 ? time() : draw(); // Safari can hold back the last frame drawn, so a still picture is drawn a few times over
    if (!calm.matches && !slow || again-- > 0) now < busy && moving() ? frame = requestAnimationFrame(step) : wait = setTimeout(() => frame = requestAnimationFrame(step), 70) }
  const wake = () => { again = 3; clearTimeout(wait); if (gl && !frame) frame = requestAnimationFrame(step) };
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); c.style.opacity = 0 }); c.addEventListener('webglcontextrestored', () => { make(); wake() });
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake); night.addEventListener('change', wake); addEventListener('resize', () => { draw(); wake() });
  new MutationObserver(wake).observe(document.querySelector('#over'), { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'style'] });
  new MutationObserver(wake).observe(document.querySelector('#wall'), { childList: true });
  make(); wake();
})();
