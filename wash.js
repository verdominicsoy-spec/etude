// The table: sheets of paper in nearly one tone, marbled and drifting too slowly to catch your eye. One edge is clay.
// It draws 20 times a second at most, stops when you can't see it, and holds still if you've asked for less motion.
(() => {
  const box = document.querySelector('#wash'), c = box.firstElementChild, calm = matchMedia('(prefers-reduced-motion:reduce)'), night = matchMedia('(prefers-color-scheme:dark)');
  const V = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`, F = `#version 300 es
precision highp float;uniform float t,dpr;uniform vec3 lo,hi,clay;uniform float deep;uniform vec4 glass;out vec4 o;
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453)*6.2831853;}
// Gradient noise whose gradients turn with time, so shapes fold into each other and never slide past
float n(vec2 p,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r[4];for(int k=0;k<4;k++){vec2 g=vec2(k&1,k>>1);vec2 h=hash(i+g);float w=h.x+s*(.6+h.y*.13);r[k]=dot(vec2(cos(w),sin(w)),f-g);}return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y);}
void main(){
  vec2 at=gl_FragCoord.xy/dpr;
  // Inside the board it's frosted glass. The rim is rounded, so it bends what's under it
  vec2 c=(glass.xy+glass.zw)*.5,h2=(glass.zw-glass.xy)*.5,e=h2-abs(at-c);float in1=min(e.x,e.y);bool frost=in1>0.;
  if(frost){vec2 k=pow(max(1.-e/18.,0.),vec2(2.));at-=sign(at-c)*k*26.;}
  vec2 p=at/300.;p=mat2(.86,.5,-.5,.86)*p;
  vec2 q=vec2(n(p*.8+3.,t),n(p*.8+17.,t*.9));
  float h=n(p*vec2(.8,1.25)+q*1.5,t*.7)+.28*n(p*2.1+q*2.+9.,t);
  float v=h*5.5+3.,i=floor(v),f=v-i;vec2 g=vec2(dFdx(v),dFdy(v))*dpr;float m=max(length(g),.0025);
  // f/m and (1-f)/m are the distances, in points, to the sheet's own edge and to the next one lying over it
  float below=f/m,above=(1.-f)/m,side=.55+.45*dot(g/m,normalize(vec2(.5,-.85)));vec3 col;
  if(frost){
    const float R=9.;
    col=mix(lo,hi,clamp((i-.5*max(1.-below/R,0.)+.5*max(1.-above/R,0.))/6.,0.,1.));
    col*=1.-deep*side*.95*max(exp(-above/17.),exp(-below/7.));
    float d=i==4.?below:i==3.?above:99.;col=mix(col,clay,exp(-d*d/70.)*(.15+deep*.15));
    col=col*1.12+(hash(floor(gl_FragCoord.xy)).x/6.2831853-.5)*.022;
  }else{
    float edge=clamp(below*dpr*.7,0.,1.);
    col=mix(lo,hi,clamp(mix(i-1.,i,edge)/6.,0.,1.));
    col*=1.-deep*side*(exp(-above/2.5)*.5+exp(-above/11.))*edge;
    col+=(hi-lo)*.55*exp(-below/1.1)*(1.-side)*edge;
    col=mix(col,clay,(1.-smoothstep(.8,2.2,below))*(i==4.?.5+deep*.6:0.));
  }
  o=vec4(col,1);
}`;
  let gl, at, wait, frame, t = Math.random() * 900, last = 0;
  const rgb = s => s.match(/\w\w/g).map(x => parseInt(x, 16) / 255);
  function make() {
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return;
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return } gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(['t', 'dpr', 'lo', 'hi', 'clay', 'deep', 'glass'].map(k => [k, gl.getUniformLocation(p, k)]));
  }
  function draw() {
    if (!gl || gl.isContextLost()) return; const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(box.clientWidth * d), h = Math.round(box.clientHeight * d); if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h) }
    const m = document.documentElement.dataset.mode, dark = m === 'dark' || m !== 'light' && night.matches;
    const b = document.querySelector('#board')?.getBoundingClientRect(), H = box.clientHeight; gl.uniform4f(at.glass, ...b ? [b.left, H - b.bottom, b.right, H - b.top] : [0, 0, 0, 0]);
    gl.uniform1f(at.t, t); gl.uniform1f(at.dpr, d); gl.uniform1f(at.deep, dark ? .6 : .17);
    gl.uniform3fv(at.lo, rgb(dark ? '0C0C0B' : 'DCD3C1')); gl.uniform3fv(at.hi, rgb(dark ? '3D3931' : 'F9F6EF')); gl.uniform3fv(at.clay, rgb('D97757')); gl.drawArrays(gl.TRIANGLES, 0, 3); c.style.opacity = 1;
  }
  const seen = () => !document.hidden && document.querySelector('#over').hidden;
  // Too slow to draw? Then it's a still picture
  let looks = 0, slow = false, late = 0, again = 0; const time = () => { const a = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (++looks > 2 && performance.now() - a > 25 && ++late > 2) slow = true };
  function step(now) { frame = 0; if (!seen()) { last = 0; return } if (!calm.matches && !slow) t += Math.min(now - (last || now), 100) / 1000 * .07; last = now; looks < 6 ? time() : draw(); // Safari can hold back the last frame drawn, so a still picture is drawn a few times over
    if (!calm.matches && !slow || again-- > 0) wait = setTimeout(() => frame = requestAnimationFrame(step), 45) }
  const wake = () => { again = 3; clearTimeout(wait); if (gl && !frame) frame = requestAnimationFrame(step) };
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); c.style.opacity = 0 }); c.addEventListener('webglcontextrestored', () => { make(); wake() });
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake); night.addEventListener('change', wake); addEventListener('resize', () => { draw(); wake() });
  new MutationObserver(wake).observe(document.querySelector('#over'), { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'style'] });
  new MutationObserver(wake).observe(document.querySelector('#wall'), { childList: true });
  make(); wake();
})();
