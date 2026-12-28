// El suelo: una pampa vista desde el aire. Sin recorrer es lápiz sobre papel; recorrida, es campo, pueblo, viento y luz.
window.Suelo=function(cv){
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl)return null;
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS=`#version 300 es
precision highp float;out vec4 o;
uniform vec2 R,C;uniform float Z,T,D,G,N,F,L;uniform vec2 S;uniform sampler2D V;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hatch(vec2 p,float a){p=ro(a)*p;return smoothstep(.42,.75,n(p*vec2(34.,1.7))*.75+n(p*9.)*.35);}
void main(){
vec2 uv=gl_FragCoord.xy;uv.y=R.y-uv.y;
vec2 p=(C+(uv-R*.5)/Z)/100.;
float px=1./(Z*100.);
vec2 q0=ro(.32)*p,q=q0+vec2(n(p*.35),n(p*.35+9.))*.9;
// parcelas
vec2 s=vec2(7.4,5.2);float row=floor(q.y/s.y);q.x+=h(vec2(row,3.))*7.;
vec2 id=floor(q/s),f=q-id*s;float hh=h(id+.5);
if(hh>.38){float c=s.x*mix(.35,.65,h(id+7.));if(f.x>c){f.x-=c;id.x+=.37;s.x-=c;}else s.x=c;}
if(h(id+2.3)>.6){float c=s.y*mix(.4,.6,h(id+5.));if(f.y>c){f.y-=c;id.y+=.41;s.y-=c;}else s.y=c;}
vec2 ed=min(f,s-f);float e=min(ed.x,ed.y);
float k=h(id+11.7),k2=h(id+3.1);
vec2 dir=k2>.5?vec2(1,.06):vec2(.05,1);if(k2>.8)dir=normalize(vec2(1,1.2));
float sur=sin(dot(dir,q)*30.+n(p*3.)*2.4);
// colores de campo
vec3 soja=vec3(.33,.42,.18),trigo=vec3(.76,.61,.31),tierra=vec3(.42,.27,.19),past=vec3(.50,.53,.29),rast=vec3(.63,.50,.33);
vec3 c=k<.26?soja:k<.44?trigo:k<.62?tierra:k<.84?past:rast;
float cul=k<.44?1.:k<.62?.15:.6;
c*=.86+.3*fb(p*1.3+k*20.);c*=1.+sur*(k<.62?.085:.035);
c=mix(c,c*vec3(1.12,1.02,.8),n(p*.7+k*9.)*.6);
float vi=fb(vec2(p.x*.55-T*.42,p.y*.9-T*.12));float ola=smoothstep(.42,.72,vi)-.35;c*=1.+ola*.42*cul;
// pasto fino
c*=.93+.14*n(p*26.);
// árboles
float ar=fb(p*3.1),arS=fb((p-S*.13)*3.1);
float cort=step(.36,h(id+21.))*smoothstep(.42,.12,e);
float arr=q0.y-(10.6+2.4*sin(q0.x*.22)+1.1*sin(q0.x*.63)),arr2=q0.y+(12.6+1.9*sin(q0.x*.27+2.)+.8*sin(q0.x*.71));
float da=min(abs(arr),abs(arr2));float rib=smoothstep(1.7,.2,da+n(p*2.)*.7);
float mon=smoothstep(.62,.78,fb(p*.42+4.));
float den=max(max(cort*.95,rib*.75),mon*.9);
float tr=smoothstep(.60-.26*den,.66-.26*den,ar)*step(.05,den);
float som=smoothstep(.60-.26*den,.68-.26*den,arS)*step(.05,den);
c=mix(c,c*vec3(.70,.86,.62),rib*.7);
c*=1.-.5*som*(1.-tr)*D;
vec3 fol=mix(vec3(.13,.20,.09),vec3(.38,.44,.16),clamp((ar-arS)*3.+.45,0.,1.));fol=mix(fol,vec3(.62,.34,.13),smoothstep(.70,.80,n(p*1.25+31.))*.65);
c=mix(c,fol,tr);
// arroyo
float ag=smoothstep(.17+.07*n(p*2.),.10,da);
vec3 cie=mix(vec3(.05,.08,.16),mix(vec3(.45,.60,.68),vec3(.95,.60,.36),G),D);
c=mix(c,cie*(.8+.35*n(vec2(p.x*7.-T*.6,p.y*7.))),ag);
// caminos de tierra
float ca=min(abs(q0.y+sin(q0.x*.25)*.9),abs(q0.x-sin(q0.y*.3)*1.3));ca=min(ca,abs((q0.x-q0.y)*.72+sin(q0.x*.4)*.8));
float cam=smoothstep(.13,.085,ca+n(p*8.)*.03);c=mix(c,vec3(.74,.62,.47)*(.86+.24*n(p*12.)),cam*.92);
// pueblo
float dt=length(p*vec2(.92,1.08))+(fb(p*.6)-.5)*5.;float to=smoothstep(10.2,9.6,dt);
vec2 g=ro(.10)*p+.95;vec2 gi=floor(g/1.9),gf=g-gi*1.9;vec2 ge=min(gf,1.9-gf);float cal=min(ge.x,ge.y);
vec2 lf=(gf-.12)/.415,li=floor(lf),l2=fract(lf);vec2 lid=gi*7.+li;float lh=h(lid+.7);
float bo=min(min(l2.x,1.-l2.x),min(l2.y,1.-l2.y));
float pat=step(.5,li.x)*step(li.x,2.5)*step(.5,li.y)*step(li.y,2.5);float am=mix(.0,.17,h(lid+4.));float te=step(am,l2.x)*step(am*.8,l2.y)*step(l2.x,1.-.06)*step(l2.y,1.-am);
vec3 tj=lh<.20?vec3(.52,.30,.22):lh<.52?vec3(.60,.60,.58):lh<.70?vec3(.72,.68,.60):lh<.86?vec3(.45,.40,.36):vec3(.50,.53,.50);tj=mix(tj,vec3(dot(tj,vec3(.33))),.2)*(.82+.4*n(lid*3.1+l2*5.));
tj*=.86+.24*step(.5,h(lid+8.)>.5?l2.x:l2.y)+.05*sin((h(lid+8.)>.5?l2.y:l2.x)*60.);
float cons=mix(step(.13,h(lid+13.)),step(.80,h(lid+13.)),pat);
vec3 u=mix(vec3(.38,.44,.22),vec3(.55,.48,.32),n(p*4.))*(.85+.3*n(p*22.));
float sm=step(am-.05,l2.x-S.x*.12)*step(am*.8-.05,l2.y-S.y*.12)*step(l2.x-S.x*.12,.98)*step(l2.y-S.y*.12,1.-am);
u*=1.-.42*sm*cons*D;u=mix(u,tj,te*cons);
float at=smoothstep(.57-.09*pat,.62-.09*pat,fb(p*4.3+3.));u=mix(u,fol,at*(1.-te*cons*.75));
u=mix(u,vec3(.58,.55,.51)*(.9+.16*n(p*15.)),smoothstep(.135,.115,cal));
u=mix(u,fol*1.1,smoothstep(.19,.16,abs(cal-.17)*3.)*step(.56,n(p*5.5)));
if(gi==vec2(0)){vec2 m=gf-.95;u=vec3(.36,.47,.20)*(.85+.3*n(p*20.));u=mix(u,vec3(.78,.68,.54),smoothstep(.05,.03,min(abs(m.x-m.y),abs(m.x+m.y))*.7));u=mix(u,vec3(.80,.70,.56),smoothstep(.02,0.,length(m)-.22));u=mix(u,fol,smoothstep(.56,.62,fb(p*4.9))*step(.3,length(m)));u=mix(u,vec3(.58,.55,.51),smoothstep(.135,.115,cal));}
c=mix(c,u,to);
// nubes, sol, noche
float nu=smoothstep(.46,.70,fb(p*.15+vec2(-T*.035,T*.012)));c*=1.-.40*nu*D;
c*=mix(vec3(1.),vec3(1.30,.93,.62),G);
vec3 no=c*vec3(.16,.21,.36)+vec3(.010,.016,.035);
float lz=step(.74,h(lid+31.))*step(length(l2-.5),.62)*to*cons;
float gl1=exp(-length(l2-.5)*4.5)*lz;float far=exp(-length(ge)*7.)*to;
no+=vec3(1.,.62,.25)*(gl1*.95+far*.55)*(.85+.15*sin(T*1.7+lh*40.));
c=mix(no,c,D);
c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.82,.92,1.02)*.82,L*.6);
// lápiz sobre papel
vec3 pa=vec3(.845,.835,.81)*(.955+.06*n(p*40.)+.035*fb(p*2.)-.03*n(p*vec2(3.,90.)));
float tem=(n(p*5.)-.5)*.05;float w=max(.018,px*.9);
float li1=smoothstep(w*1.8,w*.5,abs(e+tem-.03))*smoothstep(.22,.5,n(p*2.3));
float ov=smoothstep(w*1.4,w*.4,abs(e+tem*2.2-.09))*.4;
vec3 lp=pa;
vec3 cl=k<.26?vec3(.42,.55,.25):k<.44?vec3(.86,.66,.22):k<.62?vec3(.72,.32,.20):k<.80?vec3(.30,.52,.62):vec3(.5);
lp=mix(lp,lp*mix(cl,vec3(1.),.35),hatch(q,k2*3.)*smoothstep(1.1,.05,e+n(p*1.7)*.5)*.8);
float gr=max(li1,ov);gr=max(gr,smoothstep(.75,1.,sur)*.22*step(.55,k2));
gr=max(gr,smoothstep(.035,.012,abs(ar-(.63-.26*den)))*step(.05,den)*.75*(1.-to));
gr=max(gr,smoothstep(w*1.6,w*.4,abs(da-.13+tem))*.8);lp=mix(lp,lp*vec3(.52,.72,.80),smoothstep(.13,.1,da)*.8);
gr=max(gr,smoothstep(w*1.5,w*.4,abs(ca-.1+tem))*.7);
float tl=max(smoothstep(w*1.6,w*.4,abs(cal-.13+tem)),smoothstep(w*1.3,w*.3,abs(bo-.03))*.4*cons);tl=max(tl,te*cons*hatch(p,lh*3.)*.45*step(.5,lh));
gr=mix(gr,tl,to);lp=mix(lp,lp*mix(vec3(.80,.42,.34),vec3(1.),.35),to*te*cons*step(lh,.25)*hatch(p,1.)*.9);
float circ=smoothstep(w*1.3,w*.3,abs(length(p)-13.5+tem))*.35+smoothstep(w*1.3,w*.3,abs(length(p-vec2(17.5,-11.5))-6.+tem))*.4+smoothstep(w*1.3,w*.3,abs(length(p-vec2(-17.,12.5))-5.+tem))*.4;
gr=max(gr,circ);
lp=mix(lp,vec3(.17,.18,.20),gr*.82*(.6+.4*n(p*30.)));
lp*=mix(vec3(.30,.34,.48),mix(vec3(1.),vec3(1.05,.95,.84),G),D*.86+.14);
// lo recorrido
vec2 vu=(p*100.+vec2(3400.,2500.))/vec2(6800.,5000.);
float re=texture(V,vu).r;re=smoothstep(.36,.56,re+(fb(p*1.9)-.5)*.42+(fb(p*.48+7.)-.5)*.75+(n(p*9.)-.5)*.07);
float bor=re*(1.-re)*4.;c=mix(lp,c,re);c*=1.-bor*.22;
// bruma y viñeta
vec2 v=uv/R-.5;float vg=dot(v,v);
float br=F*(.30+.75*fb(p*.35+vec2(-T*.06,T*.02)))*(.55+1.1*vg);
vec3 bc=mix(vec3(.10,.13,.20),mix(vec3(.84,.86,.86),vec3(.98,.80,.62),G),D);c=mix(c,bc,clamp(br,0.,.9));
c*=1.-vg*.55;c+=(h(uv+fract(T)*61.)-.5)*.05;
o=vec4(pow(max(c,0.),vec3(.94)),1.);}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));gl.useProgram(P);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
const u={};['R','C','Z','T','D','G','F','L','S','V'].forEach(k=>u[k]=gl.getUniformLocation(P,k));
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
const vc=document.createElement('canvas');vc.width=340;vc.height=250;const v=vc.getContext('2d');v.fillStyle='#000';v.fillRect(0,0,340,250);let suc=true;
return{
pisar(x,y,r,a){x=(x+3400)/20;y=(y+2500)/20;r=r*1.3/20;const g=v.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.3,`rgba(255,255,255,${a*.88})`);g.addColorStop(.7,`rgba(255,255,255,${a*.36})`);g.addColorStop(1,'rgba(255,255,255,0)');v.globalCompositeOperation='lighten';v.fillStyle=g;v.fillRect(x-r,y-r,r*2,r*2);suc=true},
borrar(){v.globalCompositeOperation='source-over';v.fillStyle='#000';v.fillRect(0,0,340,250);suc=true},
pinta(e){const W=cv.width,H=cv.height;gl.viewport(0,0,W,H);
if(suc){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,vc);suc=false}
gl.uniform2f(u.R,W,H);gl.uniform2f(u.C,e.x,e.y);gl.uniform1f(u.Z,e.z*e.esc);gl.uniform1f(u.T,e.t);gl.uniform1f(u.D,e.dia);gl.uniform1f(u.G,e.oro);gl.uniform1f(u.F,e.bruma);gl.uniform1f(u.L,e.lluvia);gl.uniform2f(u.S,e.sx,e.sy);gl.drawArrays(gl.TRIANGLES,0,3)}}};
