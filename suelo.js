// El suelo: una pampa pintada a mano. Sin recorrer es lápiz sobre papel; recorrida, es témpera y pluma: siembras, pueblo, viento y luz.
window.Suelo=function(cv){
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl)return null;
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS=`#version 300 es
precision highp float;out vec4 o;
uniform vec2 R,C;uniform float Z,T,D,G,N,F,L,M;uniform sampler2D V;
float hg(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// azar en enteros: da lo mismo en cualquier placa y en figuras.js
float h(vec2 p){uvec2 u=uvec2(ivec2(floor(p*100.+.5)));uint a=(u.x*1597334677u)^(u.y*3812015801u);a^=a>>15;a*=2246822519u;a^=a>>13;return float(a>>8)/16777216.;}
uniform sampler2D RU;float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(RU,(i+.5+f)/256.,0.).r;}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hatch(vec2 p,float a){p=ro(a)*p;return smoothstep(.42,.75,n(p*vec2(34.,1.7))*.75+n(p*9.)*.35);}
float ra(float x,float w){return smoothstep(w,w*.45,abs(x));}
uniform vec3 W;uniform vec4 Q[4];
void main(){
vec2 uv=gl_FragCoord.xy;uv.y=R.y-uv.y;
vec2 p=(C+(uv-R*.5)/Z)/100.;
float px=1./(Z*100.),fi=smoothstep(.05,.014,px);
vec3 pap=vec3(.93,.87,.74)*(.94+.08*n(p*34.)+.04*n(p*vec2(4.,80.)));
const vec3 ink=vec3(.17,.125,.11);
vec2 q0=ro(.32)*p,q=q0+vec2(n(p*.35),n(p*.35+9.))*.9;
float dt=length(p*vec2(.92,1.08))+(fb(p*.6)-.5)*5.;
// lotes: grandes en el campo, chicos en el borde
float db=length(p*vec2(.92,1.08))+(n(p*.22)-.5)*3.2,bz=step(db,14.6);vec2 s=mix(vec2(7.4,5.2),vec2(3.1,2.4),bz);float row=floor(q.y/s.y);q.x+=h(vec2(row,3.))*7.;
vec2 id=floor(q/s),f=q-id*s;float hh=h(id+.5);
if(hh>.38){float c=s.x*mix(.35,.65,h(id+7.));if(f.x>c){f.x-=c;id.x+=.37;s.x-=c;}else s.x=c;}
if(h(id+2.3)>.6){float c=s.y*mix(.4,.6,h(id+5.));if(f.y>c){f.y-=c;id.y+=.41;s.y-=c;}else s.y=c;}
vec2 ed=min(f,s-f);float te0=(n(p*6.)-.5)*.10+(n(p*21.)-.5)*.03,e=min(ed.x,ed.y)+te0;
float k=h(id+11.7),k2=h(id+3.1);int t=int(k*10.);
vec2 dir=k2>.62?vec2(1,.05):k2>.3?vec2(.05,1):normalize(vec2(1,k2*6.-.6));
vec2 w=vec2(dot(dir,q),dot(vec2(-dir.y,dir.x),q));w.x+=(n(q*.9)-.5)*.5+.22*sin(w.y*.55+k*30.);
// a cada siembra su dibujo
vec3 c,c2;float m=0.,oj=0.;vec3 co=ink;
if(t==0){c=vec3(.86,.64,.24);c2=vec3(.93,.76,.38);float r=floor(w.x*7.),y=w.y*3.2+h(vec2(r,1.));m=ra(fract(w.x*7.)-.5+(fract(y)-.5)*.35,.20)*step(fract(y),.62);co=vec3(.55,.35,.12);}
else if(t==1){c=vec3(.47,.55,.24);c2=vec3(.58,.62,.28);vec2 g=w*2.3,i=floor(g);float d=length(fract(g)-.5+(vec2(h(i),h(i+3.))-.5)*.35);oj=smoothstep(.36,.31,d+.05*sin(atan(fract(g).y-.5,fract(g).x-.5)*9.));m=smoothstep(.15,.11,d);co=vec3(.30,.17,.10);}
else if(t==2){c=vec3(.45,.57,.27);c2=vec3(.62,.69,.32);float y=fract(w.y*2.4),x=fract(w.x*3.2)-.5;m=ra(abs(x)-(1.-y)*.42,.09);co=vec3(.20,.31,.14);}
else if(t==3){c=vec3(.63,.70,.60);c2=vec3(.55,.63,.45);vec2 g=w*4.6,i=floor(g);oj=smoothstep(.30,.2,length(fract(g)-.5+(vec2(h(i),h(i+3.))-.5)*.5))*step(.22,h(i+9.));m=0.;}
else if(t==4){c=vec3(.56,.62,.28);c2=vec3(.66,.70,.36);vec2 g=vec2(w.x*3.,w.y*3.6);g.y+=step(1.,mod(g.x,2.))*.5;float d=length(fract(g)-.5);m=ra(d-.31,.09)*step(fract(g).y,.62);oj=smoothstep(.31,.24,d)*.55;co=vec3(.24,.32,.13);}
else if(t==5){c=vec3(.60,.34,.22);c2=vec3(.71,.44,.28);float x=w.x+.30*sin(w.y*.9);m=ra(fract(x*3.6)-.5,.17)*(.45+.55*step(.3,n(vec2(floor(x*3.6)*3.,w.y*1.8))));co=vec3(.32,.16,.11);}
else if(t==7){c=vec3(.90,.79,.55);c2=vec3(.83,.67,.40);vec2 g=w*2.8,i=floor(g);float a=h(i)*3.14;vec2 z=ro(a)*(fract(g)-.5);m=ra(z.y,.07)*step(abs(z.x),.34)*step(.25,h(i+5.));co=vec3(.55,.38,.18);}
else if(t==8){c=vec3(.44,.58,.36);c2=vec3(.55,.66,.38);vec2 g=w*3.6,i=floor(g);float d=length(fract(g)-.5+(vec2(h(i),h(i+3.))-.5)*.4);oj=smoothstep(.26,.16,d)*step(.45,h(i+2.));m=ra(fract(g.x)-.5,.08)*step(fract(g.y),.4)*.8;co=vec3(.22,.33,.18);}
else{c=t==6?vec3(.68,.70,.36):vec3(.76,.70,.42);c2=t==6?vec3(.58,.63,.32):vec3(.66,.62,.34);vec2 g=p*vec2(2.,2.6),i=floor(g);vec2 z=fract(g)-.5+(vec2(h(i),h(i+3.))-.5)*.5;float on=step(.42,h(i+5.));m=max(ra(z.x+z.y*.6,.05),max(ra(z.x-z.y*.6,.05),ra(z.x,.05)))*step(abs(z.y+.02),.16)*on;oj=smoothstep(.11,.07,length(z-.25))*step(.86,h(i+8.));co=vec3(.34,.36,.16);}
vec3 fl=t==1?vec3(.96,.75,.20):t==3?vec3(.45,.53,.80):t==4?vec3(.43,.52,.22):t==8?vec3(.56,.42,.68):vec3(.97,.93,.80);
c=mix(c,c2,smoothstep(.42,.62,n(vec2(w.x*2.2,w.y*.5)+k*30.)));
c=mix(c,fl,oj*mix(.45,1.,fi));c=mix(c,co,m*mix(.22,.72,fi));
// témpera: pinceladas a lo largo del surco y papel que asoma
float br1=n(vec2(w.x*15.,w.y*.9)+k*50.),br2=n(vec2(w.x*31.,w.y*1.7)+k*9.);
c*=.90+.18*br1;c=mix(c,pap,smoothstep(.70,.84,br2)*.42*(.4+.6*fi));
c=mix(c,c*c2*1.7,smoothstep(.5,.8,fb(p*.5+3.))*.35);
float vi=fb(vec2(p.x*.55-T*.42,p.y*.9-T*.12));c*=1.+(smoothstep(.42,.72,vi)-.35)*.20;
// banquina de pasto, línea a pluma y alambrado
vec3 yu=mix(vec3(.50,.56,.27),vec3(.62,.62,.31),n(p*3.))*(.92+.16*n(p*vec2(9.,26.)));
c=mix(yu,c,smoothstep(.13,.16,e));
float lw=max(.020,px*.9);
c=mix(c,ink,ra(e-.155,lw*1.5)*(.55+.45*n(p*5.)));
float lg=ed.x<ed.y?f.y:f.x;c=mix(c,ink,ra(e-te0-.03,.018)*.55*fi);c=mix(c,vec3(.36,.24,.16),ra(fract(lg*1.6)-.5,.075)*smoothstep(.085,.06,e-te0)*fi);
// arroyo, lagunas
float cre=smoothstep(.5,1.,M),se=smoothstep(.5,0.,M),da=min(abs(q0.y-(10.6+2.4*sin(q0.x*.22)+1.1*sin(q0.x*.63))),abs(q0.y+(12.6+1.9*sin(q0.x*.27+2.)+.8*sin(q0.x*.71))));
float bo=n(p*.8+4.),dw=da+se*(.10+.16*smoothstep(.35,.65,n(vec2(q0.x*1.1,q0.y*.5))))-cre*(.14+.42*bo*bo);
for(int i=0;i<4;i++){vec4 l=Q[i];float mr=min(l.z,l.w),dl=(length((p-l.xy)/l.zw)-1.)*mr+.17;da=min(da,dl);dw=min(dw,dl+se*mr*(.52+.3*(bo-.5))-cre*(.32+.42*bo));}
// los bajos se encharcan cuando llueve
dw=min(dw,.2+(.93-cre*.37+se*.35-n(p*1.25+11.))*1.1+max(0.,da-1.5)*.7);
float le=da+te0*1.1;dw+=te0*1.1;
c=mix(c,mix(vec3(.55,.60,.32),vec3(.70,.63,.36),se*.8)*(.86+.24*n(p*vec2(22.,7.))),smoothstep(.72,.5,le+n(p*3.)*.3));
c=mix(c,vec3(.86,.76,.55),smoothstep(.31,.28,le));
// el lecho a la vista: barro que se cuartea
if(le<.23&&dw>.17){vec2 bg=p*4.2+vec2(n(p*3.),n(p*3.+5.))*.8,bi=floor(bg),bf=fract(bg);float b1=9.,b2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);float dd=length(o+vec2(h(bi+o),h(bi+o+7.))*.8+.1-bf);if(dd<b1){b2=b1;b1=dd;}else b2=min(b2,dd);}
vec3 ba=mix(vec3(.52,.42,.31),vec3(.77,.66,.49),se)*(.90+.2*n(p*vec2(12.,9.)));ba=mix(ba,vec3(.36,.25,.18),smoothstep(.10,.03,b2-b1)*.75*se*mix(.4,1.,fi));
c=mix(c,ba,smoothstep(.215,.18,le));}
c=mix(c,c*vec3(.66,.62,.58),smoothstep(.42,.26,dw)*(cre*.75+.12));
vec3 ag=mix(vec3(.44,.65,.71),vec3(.58,.76,.79),smoothstep(.4,.6,n(vec2(p.x*2.,p.y*9.))));ag=mix(ag,vec3(.60,.60,.48),cre*.34);ag*=1.-.16*smoothstep(.2,-.5,dw);
vec2 rg=vec2(p.x*1.6-T*.10,p.y*4.4);float rp=ra(fract(rg.y+.10*sin(rg.x*5.))-.5,.10)*step(.62,h(floor(rg)));ag=mix(ag,vec3(.95,.95,.88),rp*fi);
// gotas que abren círculos
if(L>.02){vec2 gp=p*3.,go=floor(gp);float gt=fract(T*1.1+h(go)*7.),gr0=length(fract(gp)-.5+(vec2(h(go+3.),h(go+9.))-.5)*.4);ag=mix(ag,vec3(.93,.95,.92),ra(gr0-gt*.34,.03)*(1.-gt)*L*fi*step(.3,h(go+floor(T*1.1+h(go)*7.))));}
float ori=(dw-.2)/clamp(fwidth(dw)/px*.8,.12,1.4);c=mix(c,ag,smoothstep(.205,.18,dw));c=mix(c,ink,ra(ori,lw*1.5)*.8);
// huellas de tierra
float ca=min(abs(q0.y+sin(q0.x*.25)*.9),abs(q0.x-sin(q0.y*.3)*1.3));ca=min(ca,abs((q0.x-q0.y)*.72+sin(q0.x*.4)*.8));
ca=min(ca,abs(db-14.6));float cw=ca+te0*.6;
c=mix(c,vec3(.87,.75,.55)*(.92+.14*n(p*vec2(14.,5.))),smoothstep(.17,.145,cw));
c=mix(c,vec3(.70,.54,.36),ra(ca-.065,.028)*.7*step(.28,n(p*4.)));c=mix(c,ink,ra(cw-.165,lw*1.3)*.62*step(.3,n(p*2.7+8.)));
float ch=smoothstep(.70-.13*M,.72-.13*M,n(p*2.1+2.))*smoothstep(.13,.09,cw)*smoothstep(.55,.8,M);c=mix(c,ag*.96,ch);
// el pueblo: damero, veredas y patios
float to=step(dt,9.9)*step(.5,da);vec2 g=ro(.10)*p+.95;vec2 gi=floor(g/1.9),gf=g-gi*1.9;vec2 ge=min(gf,1.9-gf);float cal=min(ge.x,ge.y)+te0*.5;
vec3 lote=mix(vec3(.72,.68,.40),vec3(.85,.72,.50),step(.5,h(gi+4.)));lote=mix(lote,vec3(.60,.64,.34),step(.72,h(floor(gf*vec2(2.1,1.6))+gi*5.)));
vec3 u=lote*(.90+.18*n(vec2(p.x*9.,p.y*30.)));u=mix(u,ink,ra(fract(gf.x*1.58)-.5,.03)*.3*fi);
u=mix(u,vec3(.93,.85,.70),smoothstep(.27,.25,cal));u=mix(u,ink,ra(cal-.25,lw)*.5);
u=mix(u,ink,ra(fract((ge.x<ge.y?gf.y:gf.x)*7.)-.5,.06)*step(cal,.24)*.28*fi);
u=mix(u,vec3(.80,.68,.53)*(.92+.16*n(p*vec2(11.,11.))),smoothstep(.155,.135,cal));u=mix(u,ink,ra(cal-.15,lw*1.3)*.75);
if(gi==vec2(0)){vec2 mm=gf-.95;vec3 v=vec3(.57,.65,.33)*(.9+.2*n(vec2(p.x*8.,p.y*26.)));float dg=min(min(abs(mm.x-mm.y)*.7,abs(mm.x+mm.y)*.7),min(abs(mm.x),abs(mm.y)));v=mix(v,vec3(.92,.80,.60),smoothstep(.055,.04,dg));v=mix(v,ink,ra(dg-.055,lw)*.5);float dr=length(mm)-.26;v=mix(v,vec3(.92,.80,.60),smoothstep(.02,0.,dr));v=mix(v,ink,ra(dr,lw)*.6);u=mix(u,v,smoothstep(.25,.27,cal));}
c=mix(c,u,to);
// la vía
float dv=dot(W.xy,p)-W.z,av=abs(dv),lv=dot(vec2(-W.y,W.x),p);
// dormida: el pasto le ganó al balasto, faltan durmientes y el riel está oxidado
float yv=smoothstep(.40,.58,n(p*1.5+3.)*.65+n(p*5.)*.35);vec3 pv=mix(vec3(.55,.58,.30),vec3(.70,.65,.36),n(p*4.+1.))*(.84+.3*n(p*vec2(24.,9.)));
c=mix(c,mix(vec3(.66,.56,.43)*(.86+.28*n(p*26.)),pv,yv*.9),smoothstep(.27,.22,av+te0*1.6));
c=mix(c,vec3(.45,.34,.25),ra(fract(lv*5.)-.5,.17)*smoothstep(.17,.15,av)*mix(.5,1.,fi)*(1.-yv*.85)*step(.24,h(vec2(floor(lv*5.),2.))));
c=mix(c,vec3(.44,.21,.13),ra(av-.095,max(.016,px*.8))*(1.-.72*yv));
// nubes: sombras de trama, como en un grabado
float nu=smoothstep(.50,.62,fb(p*.15+vec2(-T*.035,T*.012)));float tr=ra(fract((p.x+p.y*.8)*4.2+te0*2.)-.5,.24);c*=1.-nu*D*(.10+.16*tr*fi);
c*=mix(vec3(1.),vec3(1.20,.93,.70),G);
vec3 no=c*vec3(.20,.25,.42)+vec3(.012,.018,.04);
float gl1=exp(-length(ge-vec2(.2))*4.)*to;no+=vec3(1.,.62,.25)*gl1*.55*(.9+.1*sin(T*1.7+h(gi)*40.));
c=mix(no,c,D);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.82,.92,1.02)*.86,L*.5);
// lo que falta recorrer: lápiz sobre papel
vec3 pa=vec3(.905,.875,.80)*(.955+.06*n(p*40.)+.035*fb(p*2.)-.03*n(p*vec2(3.,90.)));vec3 lp=pa;
lp=mix(lp,lp*mix(c2,vec3(1.),.42),hatch(q,k2*3.)*smoothstep(1.1,.05,e+n(p*1.7)*.5)*.7*(1.-to));
float gr=max(ra(e-.15,lw*1.4)*smoothstep(.22,.5,n(p*2.3)),ra(e-.21,lw)*.4);gr=max(gr,m*.30*fi*smoothstep(.45,.6,n(p*.8+5.)));
gr=max(gr,ra(dw-.2,lw*1.6)*.8);lp=mix(lp,lp*vec3(.62,.80,.86),smoothstep(.2,.17,dw)*.8);gr=max(gr,ra(cw-.16,lw*1.5)*.7);
gr=mix(gr,max(ra(cal-.15,lw*1.5),ra(cal-.25,lw)*.5),to);gr=max(gr,ra(av-.095,lw*1.2)*.8);gr=max(gr,ra(fract(lv*5.)-.5,.12)*step(av,.15)*.5*fi);
lp=mix(lp,vec3(.20,.18,.18),gr*.75*(.6+.4*n(p*30.)));
lp*=mix(vec3(.30,.34,.48),mix(vec3(1.),vec3(1.05,.95,.84),G),D*.86+.14);
vec2 vu=(p*100.+vec2(3400.,2500.))/vec2(6800.,5000.);
float re=texture(V,vu).r;re=smoothstep(.44,.50,re+(fb(p*1.9)-.5)*.42+(fb(p*.48+7.)-.5)*.75+(n(p*vec2(3.,16.))-.5)*.16);
c=mix(lp,c,re);
// bruma y viñeta
vec2 v=uv/R-.5;float vg=dot(v,v);
float br=F*(.30+.75*fb(p*.35+vec2(-T*.06,T*.02)))*(.55+1.1*vg);
vec3 bc=mix(vec3(.10,.13,.20),mix(vec3(.84,.86,.86),vec3(.98,.80,.62),G),D);c=mix(c,bc,clamp(br,0.,.9));
c*=1.-vg*.38;c+=(hg(uv+fract(T)*61.)-.5)*.05;
o=vec4(pow(max(c,0.),vec3(.94)),1.);}`;
const VF=`#version 300 es
precision highp float;in vec2 a;in vec4 i;in vec4 j;uniform vec2 R,C;uniform float Z,T;uniform sampler2D V;flat out vec4 tn;out vec2 t;out float re;out vec2 sc;out vec2 pw;
const vec3 P[13]=vec3[13](vec3(0.),vec3(.95,.92,.85),vec3(.69,.26,.17),vec3(.33,.47,.65),vec3(.40,.52,.27),vec3(.87,.65,.25),vec3(.22,.18,.17),vec3(.53,.71,.78),vec3(.86,.56,.50),vec3(.61,.30,.17),vec3(.88,.80,.66),vec3(.62,.66,.66),vec3(.42,.25,.15));
void main(){vec2 k=a*.5+.5;float w=i.z,cel=i.w;vec2 o;
if(j.z>0.){float g=T*j.z*2.+j.w*9.,cs=cos(g),sn=sin(g);o=mat2(cs,sn,-sn,cs)*(a*.5*w);}
else{o=vec2(a.x*.5*w,(k.y-.953)*w);if(j.y<-.5){float cs=cos(j.w),sn=sin(j.w);o=mat2(cs,sn,-sn,cs)*o;}else o.x+=j.y*(1.-k.y)*w*(.035*sin(T*1.3+i.x*.011+j.w*2.)+.018*sin(T*2.9+j.w*9.));}
vec2 p=i.xy+o;pw=p/100.;t=vec2(j.x<0.?1.-k.x:k.x,k.y);t=(vec2(mod(cel,8.),floor(cel/8.+.001))+clamp(t,.008,.992))/vec2(8.,12.);tn=j.y<-.5?vec4(P[int(-j.y+.5)],1.):vec4(0.);
re=textureLod(V,(i.xy+vec2(3400.,2500.))/vec2(6800.,5000.),0.).r;
vec2 s=(p-C)*Z/R*2.;sc=s*.5;gl_Position=vec4(s.x,-s.y,0.,1.);}`;
const FF=`#version 300 es
precision highp float;flat in vec4 tn;in vec2 t;in float re;in vec2 sc;in vec2 pw;uniform float D,G,F,L,T;uniform sampler2D A;out vec4 o;
void main(){vec4 q=texture(A,t,-.6);if(q.a<.02)discard;vec3 c=q.rgb/q.a;if(tn.a>0.)c=clamp(c+clamp((min(c.r,c.b)-c.g)/.502,0.,1.)*(tn.rgb-vec3(.847,.345,.847)),0.,1.);
float lu=smoothstep(.0,.10,min(c.r-.86,min(c.g-.66,.56-c.b)));
vec3 di=mix(c,vec3(.24,.25,.25),lu*D);
di*=mix(vec3(1.),vec3(1.18,.94,.74),G);vec3 no=c*vec3(.24,.29,.46)+vec3(.012,.018,.04);no=mix(no,vec3(1.,.74,.34),lu);
vec3 x=mix(no,di,D);x=mix(x,vec3(dot(x,vec3(.33)))*vec3(.82,.92,1.02)*.9,L*.45);
float v=smoothstep(.40,.54,re);float ti=smoothstep(.42,.20,dot(c,vec3(.33)));
vec3 pe=mix(vec3(.90,.87,.80),vec3(.27,.25,.25),ti)*mix(vec3(.30,.34,.48),vec3(1.),D*.86+.14);float ap=mix(ti*.62+.10,1.,v);
x=mix(pe,x,v);float vg=dot(sc,sc);vec3 bc=mix(vec3(.10,.13,.20),mix(vec3(.84,.86,.86),vec3(.98,.80,.62),G),D);
x=mix(x,bc,clamp(F*.62*(.55+1.1*vg),0.,.9));x*=1.-vg*.38;x=pow(max(x,0.),vec3(.94));float al=q.a*ap;o=vec4(x*al,al);}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
const pr=(v,f)=>{const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,v));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));const u={},c=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){const n=gl.getActiveUniform(P,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(P,n)}return{P,u}};
const via=[-.33,.944,4.35],lagunas=[[-24.5,-8.2,1.9,1.0],[13.2,17.6,2.3,1.1],[29.5,1.6,1.3,2.0],[-6.8,-19.6,2.0,.9]];
const S1=pr(VS,FS);const tri=gl.createVertexArray();gl.bindVertexArray(tri);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
gl.useProgram(S1.P);gl.uniform3fv(S1.u.W,via);gl.uniform4fv(S1.u.Q,lagunas.flat());
{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,256,256,0,gl.RED,gl.FLOAT,window.Ruido);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));gl.uniform1i(S1.u.RU,2);gl.activeTexture(gl.TEXTURE0)}
const tv=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tv);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
const vc=document.createElement('canvas');vc.width=340;vc.height=250;const v=vc.getContext('2d');v.fillStyle='#000';v.fillRect(0,0,340,250);let suc=true;
// las figuras: una lámina dibujada una sola vez y repetida con su lugar, su tamaño y su viento
let S2=null,fig=null,vf,bi,ord,ta;
const poblar=O=>{try{fig=Figuras(O,{via,lagunas});S2=pr(VF,FF);ta=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ta);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fig.cv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MAX_LEVEL,5],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));fig.cv.width=1;gl.activeTexture(gl.TEXTURE0);
vf=gl.createVertexArray();gl.bindVertexArray(vf);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
bi=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bi);ord=new Float32Array((fig.I.length+fig.max)*8);gl.bufferData(gl.ARRAY_BUFFER,ord.byteLength,gl.DYNAMIC_DRAW);[['i',0],['j',16]].forEach(([n,o])=>{const l=gl.getAttribLocation(S2.P,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,o);gl.vertexAttribDivisor(l,1)});gl.bindVertexArray(null)}catch(e){console.error(e);S2=null;gl.activeTexture(gl.TEXTURE0)}};
const luz=(u,e,W,H)=>{gl.uniform2f(u.R,W,H);gl.uniform2f(u.C,e.x,e.y);gl.uniform1f(u.Z,e.z*e.esc);gl.uniform1f(u.T,e.t);gl.uniform1f(u.D,e.dia);gl.uniform1f(u.G,e.oro);gl.uniform1f(u.F,e.bruma);gl.uniform1f(u.L,e.lluvia);if(u.M)gl.uniform1f(u.M,e.agua)};let ult=0;
return{poblar,
pisar(x,y,r,a){x=(x+3400)/20;y=(y+2500)/20;r=r*1.3/20;const g=v.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.3,`rgba(255,255,255,${a*.88})`);g.addColorStop(.7,`rgba(255,255,255,${a*.36})`);g.addColorStop(1,'rgba(255,255,255,0)');v.globalCompositeOperation='lighten';v.fillStyle=g;v.fillRect(x-r,y-r,r*2,r*2);suc=true},
borrar(){v.globalCompositeOperation='source-over';v.fillStyle='#000';v.fillRect(0,0,340,250);suc=true},
pinta(e){const W=cv.width,H=cv.height;gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tv);
if(suc){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,vc);suc=false}
gl.useProgram(S1.P);luz(S1.u,e,W,H);gl.bindVertexArray(tri);gl.drawArrays(gl.TRIANGLES,0,3);
if(!S2)return;const z=e.z*e.esc,mx=W/2/z+130,my=H/2/z,tr=fig.mover(Math.min(.1,Math.max(0,e.t-ult)),e,mx,my);ult=e.t;let n=0,k=0;const mete=a=>{ord.set(a,n*8);n++};
for(const a of fig.I){while(k<tr.length&&tr[k][1]<a[1])mete(tr[k++]);if(Math.abs(a[0]-e.x)<mx&&a[1]>e.y-my-90&&a[1]<e.y+my+190)mete(a)}while(k<tr.length)mete(tr[k++]);
gl.bindVertexArray(vf);gl.bindBuffer(gl.ARRAY_BUFFER,bi);gl.bufferSubData(gl.ARRAY_BUFFER,0,ord,0,n*8);gl.useProgram(S2.P);luz(S2.u,e,W,H);gl.uniform1i(S2.u.V,0);gl.uniform1i(S2.u.A,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ta);
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.activeTexture(gl.TEXTURE0)}}};
