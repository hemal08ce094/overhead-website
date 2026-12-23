// The Ride Along globe: NASA imagery lit by the real Sun position, with example flights on great circles.
// The Earth is a single WebGL shader; planes, routes and labels are drawn on a 2D canvas above it.
const $=s=>document.querySelector(s),top_=$('#globe'),gc=$('#gl'),ov=$('#ov'),ctx=ov.getContext('2d'),card=$('#card'),seat=$('#seat'),side=$('.fl'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,D=Math.PI/180;
const A={DXB:[25.25,55.36,'Dubai'],AKL:[-37.01,174.79,'Auckland'],SFO:[37.62,-122.38,'San Francisco'],NRT:[35.77,140.39,'Tokyo'],LAX:[33.94,-118.41,'Los Angeles'],JFK:[40.64,-73.78,'New York'],SYD:[-33.95,151.18,'Sydney'],SLC:[40.79,-111.98,'Salt Lake City']};
const FL=[['UAE448','DXB','AKL','Airbus A380',.34],['UAE1DP','SYD','DXB','Airbus A380',.25],['UAE215','DXB','LAX','Airbus A380',.4],['UAL837','SFO','NRT','Boeing 787',.45],['AAL300','JFK','LAX','Airbus A321',.5],['UAL1532','SLC','JFK','',.4]].map(([id,a,b,ty,t])=>({id,a:A[a],b:A[b],ty,t}));
const vec=([la,lo])=>[Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D),Math.cos(la*D)*Math.cos(lo*D)],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function gcp(f,t){const p=vec(f.a),q=vec(f.b),w=Math.acos(dot(p,q)),s=Math.sin(w),i=Math.sin((1-t)*w)/s,j=Math.sin(t*w)/s;return p.map((v,k)=>v*i+q[k]*j)}
// Where the Sun is overhead at this moment, so day and night on the globe are real.
function sun(){const n=Date.now()/864e5-10957.5,g=(357.529+.98560028*n)*D,L=(280.459+.98564736*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=23.439*D,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/D,gm=280.46062+360.98564737*n;return vec([Math.asin(Math.sin(e)*Math.sin(L))/D,ra-gm])}
const gl=gc.getContext('webgl',{antialias:false});
let U={},ready=0;
if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;uniform vec2 c;uniform float r;uniform vec2 v;uniform vec3 s;uniform sampler2D d,n;
const float P=3.14159265;
vec3 w(vec3 q){float a=v.x,b=v.y;q=vec3(q.x,q.y*cos(a)+q.z*sin(a),-q.y*sin(a)+q.z*cos(a));return vec3(q.x*cos(b)+q.z*sin(b),q.y,-q.x*sin(b)+q.z*cos(b));}
void main(){vec2 p=(gl_FragCoord.xy-c)/r;float l=length(p);vec3 bg=vec3(.02,.027,.051);vec3 rim=w(normalize(vec3(p,.0001)));float ls=smoothstep(-.35,.5,dot(rim,s));vec3 col=bg+vec3(.25,.5,.95)*exp(-(max(l,1.)-1.)*13.)*(.07+.5*ls);
if(l<1.002){vec3 e=vec3(p,sqrt(max(0.,1.-l*l))),q=w(e);vec2 uv=vec2(atan(q.x,q.z)/(2.*P)+.5,.5-asin(clamp(q.y,-1.,1.))/P);vec3 a=pow(texture2D(d,uv).rgb,vec3(.8))*1.25,b=texture2D(n,uv).rgb*1.7;float k=dot(q,s),m=smoothstep(-.12,.16,k);a+=vec3(.012,.05,.12);vec3 g=mix(b+vec3(.008,.014,.035),a*(.35+.75*clamp(k,0.,1.)),m);g+=vec3(.9,.38,.12)*.09*exp(-k*k*420.);float f=pow(1.-e.z,3.2);g=mix(g,vec3(.36,.62,1.),f*(.12+.6*m));col=mix(col,g,smoothstep(1.002,.998,l));}
gl_FragColor=vec4(col,1.);}`));gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);gl.useProgram(p);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
for(const k of 'crvsdn')U[k]=gl.getUniformLocation(p,k);gl.uniform1i(U.n,1);
var loadEarth=()=>['img/earth-day.webp','img/earth-night.webp'].forEach((src,i)=>{const im=new Image;im.onload=()=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);ready++};im.src=src});}
let W,H,cx,cy,R,dpr,sel=0,la=8,lo=60,gla=8,glo=60,z=1,gz=1,vlo=0,drag=null,vis=false,last=0,still=0;
function size(){W=top_.clientWidth;H=top_.clientHeight;dpr=Math.min(devicePixelRatio||1,2);for(const c of[gc,ov]){c.width=W*dpr;c.height=H*dpr}const m=W<=860;cx=m?W/2:W*.665;cy=m?H*.635:H*.455;R=m?Math.min(W*.47,H*.25):Math.min(H*.4,W*.31)}
function prj(q,h=1){const b=lo*D,a=la*D,x=q[0]*Math.cos(b)-q[2]*Math.sin(b),z1=q[0]*Math.sin(b)+q[2]*Math.cos(b),y=q[1]*Math.cos(a)-z1*Math.sin(a),zz=q[1]*Math.sin(a)+z1*Math.cos(a),r=R*z*h;return{x:cx+x*r,y:cy-y*r,v:zz>0||Math.hypot(x,y)*h>1.0}}
const near=(a,b)=>b+((a-b+540)%360+360)%360-180;
function pick(i,fly=true){sel=i;
const f=FL[i];[...side.children].forEach((b,j)=>b.setAttribute('aria-pressed',i==j));
card.children[0].textContent=f.id;
card.children[1].textContent=`${f.a[2]} to ${f.b[2]}${f.ty?', '+f.ty:''}`;
card.children[2].hidden=i>0;
if(fly){const p=gcp(f,f.t);gla=Math.max(-50,Math.min(50,Math.asin(p[1])/D-6));glo=near(Math.atan2(p[0],p[2])/D,lo);vlo=0;still=performance.now();if(calm){la=gla;lo=glo}}}
FL.forEach((f,i)=>{const b=document.createElement('button');b.innerHTML=`<b>${f.id}</b><span>${f.a[2]} to ${f.b[2]}</span>`;b.setAttribute('aria-label',`${f.id}, ${f.a[2]} to ${f.b[2]}`);b.onclick=()=>pick(i);side.append(b)});
function draw(now){requestAnimationFrame(draw);if(!vis)return;
const dt=Math.min(50,now-last||16);last=now;
if(!drag){const k=calm?1:1-Math.exp(-dt/220);if(!calm&&!seat.classList.contains('on')&&now-still>4500)glo+=dt*.0022;if(Math.abs(vlo)>.01){glo+=vlo;vlo*=.94}la+=(gla-la)*k;lo+=(glo-lo)*k}z+=(gz-z)*(calm?1:1-Math.exp(-dt/260));
if(gl&&ready>1){gl.viewport(0,0,gc.width,gc.height);gl.uniform2f(U.c,cx*dpr,(H-cy)*dpr);gl.uniform1f(U.r,R*z*dpr);gl.uniform2f(U.v,-la*D*-1,lo*D);gl.uniform3fv(U.s,sun());gl.drawArrays(gl.TRIANGLES,0,3)}
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
FL.forEach((f,i)=>{const on=i==sel;if(!calm)f.t+=dt*(i==sel?2e-6:3e-6);if(f.t>.97)f.t=.04;ctx.lineCap='round';
for(let j=0;j<72;j++){const t0=j/72,t1=(j+1)/72,h=t=>1+.07*Math.sin(Math.PI*t),p=prj(gcp(f,t0),h(t0)),q=prj(gcp(f,t1),h(t1));if(!p.v||!q.v)continue;ctx.strokeStyle=on?(t1<f.t?'#f2b84b':'rgba(242,184,75,.42)'):'rgba(225,235,250,.28)';ctx.lineWidth=on?2.4:1.2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()}
const h=1+.07*Math.sin(Math.PI*f.t),p=prj(gcp(f,f.t),h),q=prj(gcp(f,f.t+.004),h);f.s=p;if(p.v){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x)+Math.PI/2);
const s=on?1.25:.8;ctx.scale(s,s);ctx.fillStyle=on?'#f2b84b':'#f2f5fa';ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=5;ctx.fill(PL);ctx.restore()}
if(on)for(const [c,t] of[[f.a,0],[f.b,1]]){const e=prj(vec(c));if(!e.v)continue;
const qz=vec(c),front=(()=>{const b=lo*D,a=la*D;return qz[1]*Math.sin(a)+(qz[0]*Math.sin(b)+qz[2]*Math.cos(b))*Math.cos(a)>.04})();if(!front||(W<=860&&e.y>cy+R*.38))continue;ctx.fillStyle='#f2b84b';ctx.beginPath();ctx.arc(e.x,e.y,4,0,7);ctx.fill();ctx.font='600 14px -apple-system,system-ui';ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.fillStyle='#fff';
const tw=ctx.measureText(c[2]).width;ctx.fillText(c[2],e.x+13+tw>W?e.x-9-tw:e.x+9,e.y+5);ctx.shadowBlur=0}});
const s=FL[sel].s,m=W<=860,cw=m?240:256,ch=card.offsetHeight;
let x,y;if(m){x=(W-cw)/2;y=cy+R*.42}else{x=s.x+26;if(x+cw>W-20)x=s.x-cw-26;y=s.y+22;if(y+ch>H-136)y=s.y-ch-22}card.style.transform=`translate(${x}px,${Math.max(80,y)}px)`;card.style.opacity=m||s.v?1:0;card.style.pointerEvents=m||s.v?'':'none'}
const PL=new Path2D('M0-12C1.4-12 1.9-9 1.9-6.5L1.9-3 11.5 4V6.5L1.9 3.4 1.5 8.6 4.4 11V12.6L0 11.3-4.4 12.6V11L-1.5 8.6-1.9 3.4-11.5 6.5V4L-1.9-3-1.9-6.5C-1.9-9-1.4-12 0-12Z');
ov.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,lo,la,d:0};ov.setPointerCapture(e.pointerId);ov.classList.add('g')};
ov.onpointermove=e=>{if(!drag)return;
const dx=e.clientX-drag.x,dy=e.clientY-drag.y,k=57/(R*z);drag.d=Math.max(drag.d,Math.hypot(dx,dy));
const n=drag.lo-dx*k;vlo=vlo*.6+(n-lo)*.4;lo=glo=n;la=gla=Math.max(-70,Math.min(70,drag.la+dy*k))};
const up=e=>{if(!drag)return;
const tap=drag.d<6&&e.type=='pointerup';drag=null;still=performance.now();ov.classList.remove('g');if(calm)vlo=0;if(tap){const r=ov.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
let b=-1,d=34;FL.forEach((f,i)=>{const q=Math.hypot(f.s.x-x,f.s.y-y);if(f.s.v&&q<d){d=q;b=i}});if(b>=0)pick(b)}};
ov.onpointerup=ov.onpointercancel=up;
card.children[2].onclick=()=>{pick(0);top_.classList.add('out');gz=5;setTimeout(()=>{seat.classList.add('on');seat.inert=false;seat.lastElementChild.focus({preventScroll:true})},calm?0:620)};
const back=()=>{if(!seat.classList.contains('on'))return;seat.classList.remove('on');seat.inert=true;gz=1;top_.classList.remove('out');
card.children[2].focus({preventScroll:true})};seat.lastElementChild.onclick=back;
addEventListener('keydown',e=>e.key=='Escape'&&back());
addEventListener('resize',size);
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&loadEarth&&gl){loadEarth();loadEarth=null}},{rootMargin:'500px'}).observe(top_);size();pick(0);la=gla;lo=glo-(calm?0:70);if(!gl)top_.querySelector('.note').textContent='The globe needs WebGL, which is off in this browser.';requestAnimationFrame(draw);
