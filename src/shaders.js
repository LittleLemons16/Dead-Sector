// Every GLSL program used by the renderer.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
#define Z0 760.0
#define HMAX 128.0
`;
const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+3.7)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

// ---------------------------------------------------------------- tiling materials, drawn once per mission
export const FULL_VS = HEAD + `
out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

export const MAT_FS = HEAD + `
in vec2 vUv; uniform int uId; layout(location=0) out vec4 oC; layout(location=1) out vec4 oH;
float H(vec2 p,float P){ p=mod(p,P); p=fract(p*vec2(123.34,456.21)*.137); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float N(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(H(i,P),H(i+vec2(1,0),P),f.x),mix(H(i+vec2(0,1),P),H(i+vec2(1,1),P),f.x),f.y); }
float F(vec2 u,float P){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*N(u*P,P); u+=.137; P*=2.; a*=.5; } return s; }
// tiling cell noise: x = distance to nearest point, y = second nearest, z = id
vec3 V(vec2 u,float P){ vec2 p=u*P,i=floor(p),f=fract(p); vec3 r=vec3(9.,9.,0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float a=H(i+g,P),b=H(i+g+17.3,P); vec2 o=g+vec2(a,b)-f; float d=dot(o,o); if(d<r.x){ r.y=r.x; r.x=d; r.z=a; } else if(d<r.y) r.y=d; } return vec3(sqrt(r.xy),r.z); }
float crack(vec2 u,float P,float w){ vec3 v=V(u+.03*F(u,8.),P); return 1.-smoothstep(0.,w,v.y-v.x); }
void main(){
  vec2 u=vUv; vec3 c=vec3(.5); float h=.5,g=0.; float n=F(u,8.),m=F(u+.31,24.),k=F(u+.7,3.);
  if(uId==0){ // asphalt
    float s=N(u*220.,220.); c=vec3(.150,.152,.158)*(.75+.5*n); c+=smoothstep(.72,1.,s)*.07; h=.5+.18*(s-.5)+.25*(n-.5);
    float cr=crack(u,5.,.035)*smoothstep(.45,.62,k); c*=1.-.65*cr; h-=.35*cr; float p=smoothstep(.56,.6,F(u+.2,4.)); c*=mix(1.,.78,p); g=.16+.1*p;
  } else if(uId==1){ // concrete slabs
    vec2 q=u*4.,f=fract(q); float id=H(floor(q),4.); float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float jo=smoothstep(.0,.022,j);
    c=vec3(.355,.35,.335)*(.78+.34*n)*(.88+.2*id); c*=mix(.35,1.,jo); h=.3+.42*jo+.12*(m-.5); float cr=crack(u+id,7.,.03)*step(.62,id); c*=1.-.55*cr; h-=.3*cr; c*=.82+.3*smoothstep(.3,.7,k); g=.12;
  } else if(uId==2){ // mud
    c=mix(vec3(.17,.13,.095),vec3(.27,.215,.155),n); vec3 v=V(u,22.); float st=smoothstep(.3,.12,v.x)*step(.72,v.z); c=mix(c,vec3(.32,.30,.27)*(.7+v.z*.4),st); h=.35+.5*n+.25*st; g=.22*(1.-n);
  } else if(uId==3){ // grass
    float b=N(vec2(u.x*150.+6.*m,u.y*46.),1000.); float b2=N(vec2(u.x*46.,u.y*150.+6.*n),1000.); float bl=max(b*(.6+.5*m),b2*(.5+.5*n));
    c=mix(vec3(.075,.10,.05),vec3(.20,.235,.105),bl); c=mix(c,vec3(.25,.215,.12),smoothstep(.5,.75,k)*.55); h=.25+.65*bl; g=.05;
  } else if(uId==4){ // snow
    float d=F(u+.5,5.); float s=N(u*256.,256.); c=mix(vec3(.62,.69,.80),vec3(.86,.89,.94),d); c+=smoothstep(.93,1.,s)*.12; h=.3+.65*d+.05*s; g=.28;
  } else if(uId==5){ // lab tiles
    vec2 q=u*8.,f=fract(q); float id=H(floor(q)+3.,8.); float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float jo=smoothstep(.01,.04,j);
    c=mix(vec3(.47,.50,.49),vec3(.56,.585,.57),id); c*=.80+.32*n; float cr=crack(u+id*.3,9.,.028)*step(.80,id); c*=mix(.40,1.,jo)*(1.-.6*cr); c=mix(c,c*vec3(.62,.60,.50),smoothstep(.52,.75,k)*.8); h=.45+.25*jo-.25*cr+.03*id; g=.62*jo*(1.-cr);
  } else if(uId==6){ // tread plate
    vec2 q=u*4.,f=fract(q); float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float jo=smoothstep(.0,.014,j); vec2 d=fract(u*32.)-.5; vec2 id=floor(u*32.); float o=mod(id.x+id.y,2.); vec2 e=o>.5?d.xy:d.yx; e=vec2(e.x+e.y,e.x-e.y)*.707; float t=1.-smoothstep(.75,1.,length(e*vec2(2.6,7.5)));
    c=vec3(.24,.245,.255)*(.72+.5*n); c+=t*.05; c=mix(c,vec3(.28,.15,.08)*(.6+.7*m),smoothstep(.56,.72,k)*.7); c*=mix(.35,1.,jo); h=.35+.3*t+.2*jo; g=.6*(1.-smoothstep(.5,.72,k));
  } else if(uId==7){ // planks
    vec2 q=vec2(u.x*2.,u.y*12.); float row=floor(q.y); q.x+=H(vec2(row,3.),12.)*2.; vec2 id=vec2(mod(floor(q.x),2.),row); vec2 f=fract(q); float t=H(id+1.,12.); float j=min(smoothstep(0.,.05,min(f.y,1.-f.y)),smoothstep(0.,.008,min(f.x,1.-f.x))); float gr=N(vec2(u.x*14.+t*7.,u.y*190.),1000.);
    c=mix(vec3(.20,.13,.08),vec3(.35,.24,.15),t*.6+.4*gr)*(.75+.4*n); c*=mix(.22,1.,j); h=.3+.4*j+.13*gr; g=.2;
  } else if(uId==8){ // brick
    vec2 q=vec2(u.x*8.,u.y*16.); float row=floor(q.y); q.x+=.5*mod(row,2.); vec2 id=vec2(mod(floor(q.x),8.),row); vec2 f=fract(q); float t=H(id+2.,16.); float j=smoothstep(.02,.09,min(f.x*2.,2.-f.x*2.))*smoothstep(.03,.14,min(f.y,1.-f.y));
    c=mix(vec3(.30,.13,.095),vec3(.42,.22,.16),t)*(.65+.6*n); c=mix(vec3(.27,.26,.24)*(.6+.5*m),c,j); h=.25+.5*j+.12*m; g=.06;
  } else if(uId==9){ // cast concrete wall
    vec2 q=u*vec2(4.,2.),f=fract(q); float j=smoothstep(0.,.02,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); vec2 b=abs(fract(q)-.5)-vec2(.36); float bolt=1.-smoothstep(.02,.03,length(b*vec2(1.,2.)));
    c=vec3(.40,.40,.385)*(.62+.6*n); c*=mix(.4,1.,j)*(1.-.5*bolt); float st=N(vec2(u.x*40.,u.y*3.),1000.); c*=.72+.4*st; h=.35+.4*j-.25*bolt+.12*m; g=.08;
  } else if(uId==10){ // corrugated metal (neutral, tinted per wall)
    float w=.5+.5*sin(u.x*6.2831853*24.); w=smoothstep(.2,.8,w); float r=smoothstep(.55,.75,F(vec2(u.x,u.y*.5),6.)); c=vec3(.55)*(.7+.4*n)*(.8+.25*w); c=mix(c,vec3(.34,.18,.10)*(.7+.6*m),r*.85); h=.2+.6*w; g=.4*(1.-r);
  } else if(uId==11){ // tar roof
    float s=N(u*200.,200.); vec2 f=fract(u*vec2(2.,1.)); float j=smoothstep(0.,.012,min(f.x,1.-f.x)); c=vec3(.125,.125,.13)*(.7+.55*n)+.05*smoothstep(.75,1.,s); c*=mix(.6,1.,j); h=.4+.2*s+.12*j; g=.1;
  } else if(uId==12){ // rock
    vec3 v=V(u+.05*n,5.); vec3 v2=V(u+.04*m,13.); float e=smoothstep(0.,.16,v.y-v.x); c=mix(vec3(.21,.205,.21),vec3(.36,.35,.345),v.z)*(.55+.75*n)*mix(.55,1.,e); h=.15+.45*e*(.6+.4*v.z)+.25*smoothstep(0.,.3,v2.y-v2.x)+.15*m; g=.1;
  } else if(uId==13){ // painted metal, neutral; used on props
    float s=N(vec2(u.x*160.,u.y*160.),160.); float r=smoothstep(.60,.70,F(u+.4,9.)); c=vec3(.5)*(.82+.36*n); c+=.07*(s-.5); c=mix(c,vec3(.25,.15,.10)*(.8+.5*m),r*.8); h=.5-.22*r+.06*m; g=.55*(1.-r);
  } else if(uId==14){ // lab wall panel
    vec2 q=u*vec2(4.,2.),f=fract(q); float j=smoothstep(.0,.03,min(f.x,1.-f.x)); c=vec3(.50,.53,.53)*(.75+.35*n)*mix(.4,1.,j); float bnd=step(.30,f.y)*step(f.y,.40); c=mix(c,vec3(.45,.13,.09)*(.7+.4*n),bnd*.9); c*=1.-.35*smoothstep(.5,.75,F(u*vec2(1.,1.),5.)); h=.4+.35*j; g=.35;
  } else if(uId==15){ // gravel
    vec3 v=V(u,30.); vec3 w=V(u+.4,54.); c=mix(vec3(.23,.22,.21),vec3(.43,.41,.38),v.z)*(.6+.5*n)*mix(.55,1.,smoothstep(.75,.2,v.x)); h=.3+.3*smoothstep(.65,.1,v.x)+.1*(1.-w.x); g=.1;
  } else if(uId==16){ // bark / wood, neutral brown
    float gr=N(vec2(u.x*70.,u.y*12.),1000.); c=vec3(.5)*(.55+.8*gr)*(.8+.3*n); h=.2+.7*gr; g=.03;
  } else if(uId==17){ // carpet
    float s=N(u*256.,256.); vec2 f=fract(u*8.); float d=smoothstep(.46,.5,max(abs(f.x-.5),abs(f.y-.5))); c=mix(vec3(.20,.09,.085),vec3(.27,.20,.12),d*.7)*(.7+.35*s)*(.75+.45*n); h=.5+.2*s; g=.0;
  } else if(uId==18){ // ice
    float d=F(u+.2,4.); c=mix(vec3(.24,.40,.50),vec3(.50,.66,.74),d*.9); vec3 v=V(u+.05*n,4.); float e=1.-smoothstep(0.,.03,v.y-v.x), e2=crack(u+.4,9.,.022)*step(.5,k); c=mix(c,vec3(.78,.87,.92),max(e*.7,e2*.45)); float s=smoothstep(.55,.72,F(u+.6,6.)); c=mix(c,vec3(.74,.80,.87),s*.75); h=.4+.12*s-.12*e+.04*m; g=.9*(1.-s*.7);
  } else { c=vec3(.5)*(.85+.3*n); h=.5+.1*m; g=.1; }
  h=clamp(h,0.,1.); float H8=floor(h*255.); oC=vec4(clamp(c,0.,1.),1.); oH=vec4(clamp(g,0.,1.),H8/255.,fract(h*255.),1.);
}`;

export const MATN_FS = HEAD + `
in vec2 vUv; uniform sampler2D uC,uH; uniform float uStr; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
float H(ivec2 p){ ivec2 s=textureSize(uH,0); p=(p+s)%s; vec3 t=texelFetch(uH,p,0).rgb; return (t.g*255.+t.b)/255.; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(uH,p,0);
  float dx=H(p+ivec2(1,0))-H(p-ivec2(1,0)), dy=H(p+ivec2(0,1))-H(p-ivec2(0,1));
  vec3 n=normalize(vec3(-dx*uStr,-dy*uStr,1.)); oC=vec4(texelFetch(uC,p,0).rgb,1.); oN=vec4(n.xy*.5+.5,a.r,a.g); }`;

// ---------------------------------------------------------------- g-buffer: ground
export const GROUND_VS = HEAD + `
uniform vec4 uCam; out vec2 vW; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; vW=uCam.xy+vec2(p.x,-p.y)/uCam.zw; gl_Position=vec4(p,1.,1.); }`;
export const GROUND_FS = HEAD + NOISE + `
in vec2 vW; layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;
uniform sampler2DArray uMatC,uMatN; uniform sampler2D uSplat,uAO,uDecal; uniform vec4 uLay,uMap; uniform vec4 uWet; uniform float uT; uniform float uSea; uniform vec3 uSeaC; uniform vec3 uGoo;
float wave(vec2 p){ return vn(p+vec2(uT*.35,uT*.16))+.55*vn(p*2.3+vec2(-uT*.5,uT*.38))+.3*vn(p*5.1+vec2(uT*.7,-uT*.9)); }
void main(){
  vec2 m=(vW-uMap.xy)/uMap.zw; vec2 u=vW/160.; vec4 w=texture(uSplat,m); 
  vec4 n0=texture(uMatN,vec3(u,uLay.x)),n1=texture(uMatN,vec3(u*1.07+.3,uLay.y)),n2=texture(uMatN,vec3(u,uLay.z)),n3=texture(uMatN,vec3(u*.93+.6,uLay.w));
  vec4 hh=vec4(n0.a,n1.a,n2.a,n3.a); vec4 k=w*(.35+hh)+w*w*.8; float mx=max(max(k.x,k.y),max(k.z,k.w)); k=max(k-(mx-.16),0.); k/=dot(k,vec4(1.))+1e-5;
  vec3 c=texture(uMatC,vec3(u,uLay.x)).rgb*k.x+texture(uMatC,vec3(u*1.07+.3,uLay.y)).rgb*k.y+texture(uMatC,vec3(u,uLay.z)).rgb*k.z+texture(uMatC,vec3(u*.93+.6,uLay.w)).rgb*k.w;
  vec4 nn=n0*k.x+n1*k.y+n2*k.z+n3*k.w; vec2 n=nn.xy*2.-1.; float g=nn.z,h=dot(hh,k);
  float big=vn(vW*.006)*.5+vn(vW*.021+9.)*.5; c*=.72+.56*big;
  // open water: dark, slow swell, and a pale line where it meets the quay
  float sea=uSea>0.?smoothstep(.45,.6,w.w):0.;
  if(sea>0.){ vec2 q=vW*.026; float e=.12,a=wave(q); vec2 d=vec2(wave(q+vec2(e,0.))-a,wave(q+vec2(0.,e))-a)/e; float f=smoothstep(.98,.62,w.w+.10*(a-.9)); c=mix(c,mix(vec3(.024,.074,.092),vec3(.055,.15,.165),smoothstep(.7,1.35,a))*uSeaC+vec3(.16,.2,.2)*f*smoothstep(.55,1.2,vn(vW*.12+uT*.4)+f*.4),sea); g=mix(g,.93,sea); n=mix(n,-d*.42,sea); }
  // puddles
  if(uWet.x>0.){ float p=smoothstep(.56,.66,fbm(vW*.011+uWet.zw)+(.5-h)*.22-.10*(1.-uWet.x)); p*=1.-sea; g=mix(g+.22*uWet.x,1.,p); c*=mix(1.-.22*uWet.x,.36,p); n*=1.-p; p=max(p,sea*.8);
    if(p>.05&&uWet.y>0.){ vec2 q=vW*.085,i=floor(q); vec2 r=vec2(0.); for(int a=0;a<2;a++){ vec2 e=i+float(a)*.5; vec2 o=h22(floor(q+float(a)*.5)+float(a)*19.); float t=fract(uT*1.3+o.x*7.); vec2 d=fract(q+float(a)*.5)-.5-(o-.5)*.5; float l=length(d); r+=d/(l+.01)*sin((l-t*.5)*48.)*smoothstep(.07,.0,abs(l-t*.5))*(1.-t); } n+=r*.55*p*uWet.y; } }
  // blood, scorch and goo that stay for the whole mission
  vec4 d=texture(uDecal,m); vec2 px=1./vec2(textureSize(uDecal,0)); float dn=(vn(vW*.45)-.5)*.16+(h-.5)*.18;
  float b=smoothstep(.20,.30,d.r+dn*step(.02,d.r)), s=smoothstep(.0,.9,d.g), o=smoothstep(.2,.32,d.b+dn*step(.02,d.b));
  b*=1.-sea*.86; s*=1.-sea; o*=1.-sea;
  c=mix(c,c*vec3(.16,.14,.13),s*.93); g*=1.-s*.7;
  vec3 bc=mix(vec3(.17,.010,.009),vec3(.055,.004,.005),smoothstep(.25,.85,d.r)); float dry=smoothstep(.04,.24,d.g); bc=mix(bc,vec3(.060,.016,.012),dry); c=mix(c,bc*(.8+.5*big),b*(.94-.22*dry)); g=mix(g,.72-.5*dry,b*.85); 
  if(b>.01){ float dx=texture(uDecal,m+vec2(px.x,0.)).r-d.r,dy=texture(uDecal,m+vec2(0.,px.y)).r-d.r; n=mix(n,n*.4-vec2(dx,dy)*3.,b); }
  c=mix(c,uGoo*.45,o*.9); g=mix(g,1.,o);
  float ao=texture(uAO,m).r; c*=mix(.26,1.,ao);
  oA=vec4(c,clamp(g,0.,1.)); oN=vec4(clamp(n,-1.,1.)*.5+.5,0.,1.);
}`;

// ---------------------------------------------------------------- g-buffer: static geometry (walls, cars, trees...)
export const MESH_VS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in float aM;
uniform vec4 uCam; uniform vec4 uObj; uniform float uObjZ; out vec3 vW,vN,vL; out vec4 vC; flat out float vM;
void main(){ float c=cos(uObj.z),s=sin(uObj.z); vec3 p=aP; p.xy=mat2(c,s,-s,c)*(p.xy*uObj.w)+uObj.xy; p.z=p.z*uObj.w+uObjZ; vN=aN; vN.xy=mat2(c,s,-s,c)*aN.xy; vW=p; vL=aP; vC=aC; vM=aM;
  float w=1.-p.z/Z0; vec2 q=(p.xy-uCam.xy)*uCam.zw; gl_Position=vec4(q.x,-q.y,(1.-p.z/128.)*w,w); }`;
export const MESH_FS = HEAD + `
in vec3 vW,vN,vL; in vec4 vC; flat in float vM; layout(location=0) out vec4 oA; layout(location=1) out vec4 oN; uniform sampler2DArray uMatC,uMatN; uniform vec4 uTint;
void main(){ vec3 N=normalize(vN),A=abs(N); vec3 c=vC.rgb; float g=vC.a; float lay=floor(vM), str=1.;
  if(lay<63.5){ vec2 u; vec3 T,B; vec3 P=vL; if(A.z>.6){ u=P.xy/160.; T=vec3(1,0,0); B=vec3(0,1,0); } else if(A.x>A.y){ u=vec2(P.y,P.z)/120.; T=vec3(0,1,0); B=vec3(0,0,1); } else { u=vec2(P.x,P.z)/120.; T=vec3(1,0,0); B=vec3(0,0,1); }
    bool gr=lay<3.5; if(gr) u=lay<.5?u:lay<1.5?u*1.07+.3:lay<2.5?u:u*.93+.6; /* pieces of the ground itself line up with it */ vec4 n=texture(uMatN,vec3(u,lay)); c*=texture(uMatC,vec3(u,lay)).rgb*(gr?1.:2.); g*=n.z*1.6; vec2 t=n.xy*2.-1.; N=normalize(N+(T*t.x+B*t.y)*.9); }
  if(A.z<.5) c*=mix(.42,1.,smoothstep(0.,34.,vW.z)); // walls darken towards the floor
  c*=uTint.rgb; oA=vec4(c,clamp(g,0.,1.)); oN=vec4(N.xy*.5+.5,clamp(vW.z/HMAX,0.,1.),1.); }`;

// Baking: the same meshes drawn straight down into a sprite, with cloth noise and grime.
export const BAKE_VS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in float aM;
uniform vec4 uView; uniform int uSide; out vec3 vP,vN; out vec4 vC; flat out float vM;
void main(){ vP=aP; vN=aN; vC=aC; vM=aM; if(uSide==1){ vN=vec3(aN.x,aN.z,aN.y); gl_Position=vec4((aP.x-uView.x)*uView.z,(aP.z-uView.y)*uView.w,-aP.y/120.,1.); } else gl_Position=vec4((aP.x-uView.x)*uView.z,(aP.y-uView.y)*uView.w,-aP.z/100.,1.); }`;
export const BAKE_FS = HEAD + NOISE + `
in vec3 vP,vN; in vec4 vC; flat in float vM; layout(location=0) out vec4 oA; layout(location=1) out vec4 oN; uniform vec4 uGrime; uniform int uSide;
float n3(vec3 p){ return vn(p.xy+p.z*1.7)*.5+vn(p.yz*1.1+p.x*1.3+4.)*.5; }
void main(){ vec3 c=vC.rgb; vec3 N=normalize(vN); vec3 q=vP+uGrime.w*13.; float id=1.;
  float f=n3(q*.9),e=n3(q*.33+7.),k=n3(q*2.3);
  if(vM<1.3){ float a=n3(q*vec3(.42,.16,.24)+3.),b=n3(q*vec3(.16,.40,.24)+17.);                                                     // cloth: soft folds, weave, dirt
    if(vM>1.1){ float a2=n3(q*.23+11.),b2=n3(q*.31+29.); c=mix(c,c*vec3(.50,.52,.50),smoothstep(.50,.53,a2)); c=mix(c,c*vec3(1.42,1.30,1.05)+.015,smoothstep(.55,.58,b2)); }
    c*=.84+.22*f+.10*(k-.5)+.05*sin(q.x*9.)*sin((q.y+q.z)*9.); c*=1.-.22*smoothstep(.10,.0,abs(a-.46)); c=mix(c,c*vec3(.58,.50,.42),smoothstep(.50,.74,e)*.6*uGrime.z); N=normalize(N+vec3((a-.5)*.9+(f-.5)*.35,(b-.5)*.9+(k-.5)*.2,0.)*.55); }
  else if(vM<1.55){ c*=.62+.75*vn(vec2(q.x*.5+q.z*.4,q.y*2.6+q.z*1.3)); }                                                         // hair
  else if(vM<1.9){ float w=vn(vec2(q.x*.10,q.z*.42+q.y*.3))*6.+q.z*.55+q.y*.35; float r=abs(fract(w)-.5)*2.; float g=vn(vec2(q.x*.5,(q.z+q.y*.6)*5.5)); // wood: rings and pores, oiled
    c*=mix(.62,1.16,smoothstep(.0,.75,r)); c*=.86+.26*g; N=normalize(N+vec3(0.,(g-.5)*.10,(g-.5)*.10)); }
  else if(vM<2.5){ float v=abs(n3(q*vec3(.42,.42,.3)+19.)-.5); float big=n3(q*.15+31.);                                             // skin: blotches, veins, pores
    c=mix(c,c*vec3(.70,.55,.60),smoothstep(.48,.74,e)*.60*max(uGrime.z,.25)); c=mix(c,c*vec3(.74,.84,.62),smoothstep(.5,.7,big)*.6*uGrime.z); c*=1.-.26*(1.-smoothstep(.0,.028,v))*uGrime.z; c*=.88+.20*f+.10*(k-.5); N=normalize(N+vec3(e-.5,f-.5,0.)*.24+vec3(k-.5,f-.5,0.)*.10); }
  else if(vM<3.15){ float s=vn(vec2(q.x*.35,(q.y+q.z)*7.)); c*=.92+.10*f+.06*(e-.5); c*=1.+.10*smoothstep(.80,.96,s)*uGrime.y; c=mix(c,c*vec3(.72,.68,.62),smoothstep(.56,.78,e)*.45*uGrime.y); N=normalize(N+vec3(k-.5,f-.5,0.)*.035); id=.98; } // painted metal: faint wear
  else if(vM<3.5){ float s=vn(vec2(q.x*.16,(q.y+q.z)*11.)); c*=.88+.20*s+.08*(f-.5); N=normalize(N+vec3(0.,s-.5,s-.5)*.06); id=.96; }                                     // bare steel: brushed
  else if(vC.a<.02) id=.94;
  if(vM<2.5||vM>3.5&&vC.a>.02){ float w=n3(q*.13+3.)*.66+n3(q*.5+8.)*.34; float b=smoothstep(uGrime.x+.07,uGrime.x+.02,w); float sp=smoothstep(uGrime.x+.16,uGrime.x+.05,w)*smoothstep(.30,.25,n3(q*1.3+5.)); b=max(b,sp); c=mix(c,mix(vec3(.060,.010,.009),vec3(.150,.016,.012),f),b*uGrime.z*.90); }
  oA=vec4(c,id); oN=vec4(N.xy*.5+.5,clamp((uSide==1?20.+vP.y:vP.z)/64.,0.,1.),vC.a); }`;
// Shrinks a baked cell. On the way it works out, from height and slope alone: shade in the hollows, light on the edges, dark
// lines where one part lies over another, and a dark rim. uLit: x, y of the cell, pixels per unit, 1 picture | -1 soldier | 0 the rest
export const BAKE_DOWN_FS = HEAD + `
in vec2 vUv; uniform sampler2D uA,uN; uniform vec4 uLit; uniform int uSS; layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;
void main(){ ivec2 b=ivec2(gl_FragCoord.xy-uLit.xy)*uSS, mx=textureSize(uA,0)-1; vec4 a=vec4(0.),n=vec4(0.); float cov=0.,met=0.,bare=0.,glow=0.;
  for(int y=0;y<uSS;y++)for(int x=0;x<uSS;x++){ ivec2 p=b+ivec2(x,y); vec4 s=texelFetch(uA,p,0); if(s.a<.5) continue; vec4 t=texelFetch(uN,p,0); a.rgb+=s.rgb; n+=t; cov+=1.; if(s.a<.95) glow+=1.; else if(s.a<.97) bare+=1.; else if(s.a<.99) met+=1.; }
  if(cov<.5){ oA=vec4(0.); oN=vec4(.5,.5,0.,0.); return; } a.rgb/=cov; n/=cov; met/=cov; bare/=cov; glow/=cov; vec2 nx=n.xy*2.-1.; float h=n.b*64.,oc=0.,ed=0.,cu=0.,ln=0.; ivec2 m=b+uSS/2; float F=float(uSS);
  for(int i=0;i<24;i++){ float an=float(i)*2.399; float r=1.2+float(i)*.62; vec2 o=vec2(cos(an),sin(an))*r; ivec2 p=clamp(m+ivec2(o*uLit.z*.55),ivec2(0),mx); vec4 s=texelFetch(uA,p,0); if(s.a>.5){ float d=texelFetch(uN,p,0).b*64.-h; oc+=clamp((d-.5-r*.10)/(1.5+r*.5),0.,1.); } }
  for(int i=0;i<8;i++){ float an=float(i)*.7854; vec2 o=vec2(cos(an),sin(an)); ivec2 p=clamp(m+ivec2(round(o*F*1.25)),ivec2(0),mx); vec4 s=texelFetch(uA,p,0); if(s.a<.5){ ed+=1.; continue; } vec4 t=texelFetch(uN,p,0); float d=t.b*64.-h; if(abs(d)<2.2) cu+=dot((t.xy*2.-1.)-nx,o); else if(d>0.) ln+=min(1.,(d-2.2)/3.); }
  float lit=1.-glow, wear=met+bare; cu/=8.; ln/=8.; oc=min(oc/24.*1.75,.80);
  a.rgb*=1.-oc*lit; a.rgb*=1.-min(.62,ln*1.5)*lit; a.rgb*=1.-smoothstep(.0,.55,ed/8.)*(uLit.w>.5?.30:.52)*lit;
  a.rgb*=1.-clamp(-cu*1.5,0.,.42)*lit; float hi=clamp(cu*1.25-.05,0.,1.)*lit; a.rgb+=a.rgb*hi*mix(.42,.80,wear)+vec3(.075,.078,.080)*hi*wear;
  vec3 N=vec3(nx,0.); N.z=sqrt(max(0.,1.-dot(nx,nx)));
  if(uLit.w<.5){ float so=uLit.w<-.5?1.:0.; a.rgb*=mix(1.,mix(mix(.46,.30,so),mix(1.04,.92,so),smoothstep(.12,.96,N.z)),lit); a.rgb*=mix(1.,mix(mix(.70,.62,so),1.,smoothstep(6.,34.,h)),lit); a.rgb=max(vec3(0.),mix(vec3(dot(a.rgb,vec3(.3,.6,.1))),a.rgb,1.18)); }
  else { vec3 L=normalize(vec3(-.42,.78,.62)),L2=normalize(vec3(.85,-.10,.45)),V=vec3(0.,0.,1.); float d=max(dot(N,L),0.),d2=max(dot(N,L2),0.); vec3 R=reflect(-V,N); // pictures: a lamp above, a cool one from the side, and a room to mirror
    float sky=smoothstep(-.15,.55,R.y)*.75+.55*smoothstep(.62,.78,R.y)*smoothstep(.98,.86,R.y)+.45*smoothstep(.25,.55,-R.x)*smoothstep(.95,.70,-R.x), flo=smoothstep(-.25,-.9,R.y)*.22; vec3 env=vec3(.92,.97,1.)*sky+vec3(1.,.86,.70)*flo; float sp=pow(max(dot(N,normalize(L+V)),0.),mix(12.,46.,n.a))*n.a, rim=pow(1.-N.z,3.);
    vec3 dif=a.rgb*(vec3(.30,.32,.35)+vec3(1.22,1.18,1.10)*d+vec3(.20,.26,.34)*d2); vec3 c=dif+vec3(sp)*(.35+.45*wear)*(1.-oc)+rim*vec3(.11,.14,.17)*(1.-oc); c=mix(c,a.rgb*.34+dif*.40+(a.rgb*.95+.05)*env*.95+sp*.42,bare); c+=env*n.a*met*.14*(1.-oc);
    a.rgb=mix(pow(clamp(c,0.,1.),vec3(.80)),min(vec3(1.),a.rgb*1.15+.06),glow); }
  oA=vec4(a.rgb,cov/(F*F)); oN=vec4(n.xyz,1.); }`;

// ---------------------------------------------------------------- g-buffer: sprites
export const SPRITE_VS = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aPos; layout(location=2) in vec4 aUv; layout(location=3) in vec4 aTint; layout(location=4) in vec4 aEx;
uniform vec4 uCam; out vec3 vUv; out vec4 vT,vE; flat out vec2 vR; out vec2 vQ;
// aPos: x,y,z,rot  aUv: u,v,size(uv),layer  aTint: rgb,alpha  aEx: world size, flash, frost, char
void main(){ float c=cos(aPos.w),s=sin(aPos.w); vR=vec2(c,s); vec2 q=aQ*aEx.x; vec2 p=mat2(c,s,-s,c)*q+aPos.xy; vUv=vec3(aUv.xy+(aQ+.5)*aUv.z,aUv.w); vT=aTint; vE=vec4(aEx.yzw,aPos.z); vQ=aQ;
  float w=1.-aPos.z/Z0; vec2 o=(p-uCam.xy)*uCam.zw; gl_Position=vec4(o.x,-o.y,0.,w); }`;
export const SPRITE_FS = HEAD + NOISE + `
in vec3 vUv; in vec4 vT,vE; flat in vec2 vR; in vec2 vQ; layout(location=0) out vec4 oA; layout(location=1) out vec4 oN; uniform sampler2DArray uA,uN;
void main(){ vec4 a=texture(uA,vUv); if(a.a<.02) discard; vec4 n=texture(uN,vUv); vec2 m=n.xy*2.-1.; m=mat2(vR.x,vR.y,-vR.y,vR.x)*m; vec3 c=a.rgb*vT.rgb;
  float k=vn(vUv.xy*700.); c=mix(c,vec3(.55,.75,.95)*(.5+.7*k),vE.y*.75); c=mix(c,vec3(.03,.025,.02),vE.z*(.6+.4*k)); c=mix(c,vec3(1.),vE.x);
  float al=a.a*vT.a; oA=vec4(c,al); oN=vec4(clamp(m,-1.,1.)*.5+.5,clamp((n.b*64.+vE.w)/HMAX,0.,1.),al); }`;

// ---------------------------------------------------------------- lights
export const LIGHT_VS = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aC; layout(location=3) in vec4 aD; layout(location=4) in vec4 aS;
uniform vec4 uCam; flat out vec4 vP,vC,vD,vS; void main(){ vP=aP; vC=aC; vD=aD; vS=aS; vec2 p=aP.xy+aQ*2.*(aP.w*1.06+14.); vec2 q=(p-uCam.xy)*uCam.zw; gl_Position=vec4(q.x,-q.y,0.,1.); }`;
export const LIGHT_FS = HEAD + `
flat in vec4 vP,vC,vD,vS; out vec4 o; uniform sampler2D uAl,uNr,uSh; uniform vec4 uCam; uniform vec2 uRes; uniform float uHalf; uniform int uTaps;
// vP: x,y,z,radius  vC: rgb, spec  vD: dir, cos-half-angle inner/outer (outer<-1 = round)  vS: shadow row, start angle, rays per radian, softness
vec2 sh(float r){ return texelFetch(uSh,ivec2(int(clamp(r,0.,511.)),int(vS.x)),0).rg; }
void main(){ vec2 uv=gl_FragCoord.xy/uRes; vec4 n=texture(uNr,uv); float h=n.b*HMAX; float w=1.-h/Z0; vec2 nd=uv*2.-1.; vec2 P=uCam.xy+vec2(nd.x,-nd.y)*w/uCam.zw;
  vec2 d=P-vP.xy; float r=length(d); if(r>vP.w) discard; float a=1.-r/vP.w; float q0=r/vP.w; float f=a*a*(3.-2.*a)/(1.+2.4*q0*q0); 
  vec2 dn=d/max(r,.001); float ang=0.;
  if(vD.w>-1.5){ float ca=dot(dn,vec2(cos(vD.x),sin(vD.x))); f*=smoothstep(vD.w,vD.z,ca)*(.8+.4*smoothstep(vD.z,1.,ca))*smoothstep(16.,120.,r); if(f<.002) discard; }
  float s=1.;
  if(vS.x>=0.){ float an=atan(dn.y,dn.x)-vS.y; an-=6.2831853*floor(an/6.2831853); float ray=an*vS.z-.5; bool top=h>44.&&length(n.xy*2.-1.)<.7; float bias=3.5+r*3./vS.z+(top?34.:0.); 
    float soft=vS.w; float wl=0.,lo=0.; int T=uTaps; for(int i=0;i<T;i++){ float o2=(float(i)-float(T-1)*.5)*soft; vec2 q=sh(ray+o2); float dw=r-bias-q.x; wl+=top?smoothstep(0.,-34.,dw)*step(dw,0.):step(dw,0.); lo+=1.-smoothstep(0.,10.,r-q.y); }
    wl/=float(T); lo/=float(T); float low=1.-smoothstep(5.,15.,h); s=wl*mix(1.,mix(lo,1.,smoothstep(.0,1.,r/vP.w)*.25),low*.86); if(s<.004) discard; }
  vec3 N=vec3(n.xy*2.-1.,0.); N.z=sqrt(max(.0,1.-dot(N.xy,N.xy))); vec3 L=normalize(vec3(-d,max(vP.z-h,10.)*1.35)); float df=max(dot(N,L),0.); df=mix(df,df*.5+.5,.22);
  float g=texture(uAl,uv).a; g=max(g,step(3.,h)*.14); float sp=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),mix(10.,70.,g))*g*g*vC.a;
  o=vec4(vC.rgb*f*s*df,sp*f*s*dot(vC.rgb,vec3(.33)))*uHalf; }`;

// ---------------------------------------------------------------- combine
export const COMP_FS = HEAD + NOISE + `
in vec2 vUv; out vec4 o; uniform sampler2D uAl,uNr,uLi; uniform vec4 uCam; uniform vec3 uAmb,uMoon,uFogC; uniform vec4 uFog; uniform float uT,uInv,uFlash;
void main(){ vec4 a=texture(uAl,vUv),n=texture(uNr,vUv),l=texture(uLi,vUv)*uInv; vec3 N=vec3(n.xy*2.-1.,0.); N.z=sqrt(max(0.,1.-dot(N.xy,N.xy))); float h=n.b*HMAX;
  float m=max(dot(N,normalize(vec3(-.5,-.6,.62))),0.); vec3 am=uAmb*(.55+.45*N.z)+uMoon*m*(1.+3.*uFlash)+vec3(.55,.62,.8)*uFlash*m; 
  vec3 c=a.rgb*(am+l.rgb); vec3 lc=l.rgb/(max(l.r,max(l.g,l.b))+.02); c+=lc*l.a*.9+uMoon*a.a*a.a*.10*pow(max(dot(N,normalize(vec3(-.25,-.3,1.))),0.),24.);
  if(uFog.x>0.){ vec2 nd=vUv*2.-1.; vec2 P=uCam.xy+vec2(nd.x,-nd.y)/uCam.zw; float f=fbm(P*.0042+uFog.yz*uT)*.75+fbm(P*.011-uFog.yz*uT*1.7)*.4; f=smoothstep(.28,.95,f)*uFog.x; f*=1.-smoothstep(20.,70.,h)*.4; c=mix(c,uFogC*(uAmb*1.8+uMoon*.7+l.rgb*.62+uFlash*.5),f); }
  // the ground never gets as bright as what stands on it, so nobody disappears on snow or under a lamp
  float q=max(c.r,max(c.g,c.b)),lo=1.-smoothstep(2.,9.,h); if(q>.28&&lo>0.) c*=mix(1.,(.28+.35*(1.-exp((.28-q)/.35)))/q,lo);
  o=vec4(c,1.); }`;

// ---------------------------------------------------------------- particles, tracers, numbers
export const PART_VS = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aPos; layout(location=2) in vec4 aUv; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aEx;
uniform vec4 uCam; out vec2 vUv; out vec4 vC; flat out vec2 vE; out vec2 vS;
// aPos: x,y,z,rot  aUv: rect in atlas  aEx: width,height,additive,lit
void main(){ float c=cos(aPos.w),s=sin(aPos.w); vec2 p=mat2(c,s,-s,c)*(aQ*aEx.xy)+aPos.xy; vUv=aUv.xy+(aQ+.5)*aUv.zw; vC=aCol; vE=aEx.zw; float w=1.-aPos.z/Z0; vec2 o=(p-uCam.xy)*uCam.zw; gl_Position=vec4(o.x,-o.y,0.,w); vS=vec2(o.x,-o.y)/w*.5+.5; }`;
export const PART_FS = HEAD + `
in vec2 vUv; in vec4 vC; flat in vec2 vE; in vec2 vS; out vec4 o; uniform sampler2D uTex,uLi; uniform vec3 uAmb; uniform float uInv;
void main(){ vec4 t=texture(uTex,vUv); vec3 c=t.rgb*vC.rgb; float a=t.a*vC.a; if(vE.y>0.){ vec3 l=texture(uLi,vS).rgb*uInv; c*=mix(vec3(1.),uAmb*1.8+l*.9,vE.y); } o=vec4(c*a,a*(1.-vE.x)); }`;

// Decal stamps: density added into the persistent map texture.
export const STAMP_VS = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aPos; layout(location=2) in vec4 aUv; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aEx; uniform vec4 uMap; out vec2 vUv; out vec4 vC;
void main(){ float c=cos(aPos.w),s=sin(aPos.w); vec2 p=mat2(c,s,-s,c)*(aQ*aEx.xy)+aPos.xy; vUv=aUv.xy+(aQ+.5)*aUv.zw; vC=aCol; vec2 q=(p-uMap.xy)/uMap.zw*2.-1.; gl_Position=vec4(q,0.,1.); }`;
export const STAMP_FS = HEAD + `in vec2 vUv; in vec4 vC; out vec4 o; uniform sampler2D uTex; void main(){ float t=texture(uTex,vUv).a; o=vec4(vC.rgb*t*vC.a,1.); }`;

export const FADE_FS = HEAD + `out vec4 o; uniform vec4 uGoo; void main(){ o=uGoo; }`;

// ---------------------------------------------------------------- bloom + final
export const DOWN_FS = HEAD + `in vec2 vUv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uTh;
void main(){ vec3 c=texture(uS,vUv).rgb*4.; c+=texture(uS,vUv+uPx).rgb+texture(uS,vUv-uPx).rgb+texture(uS,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uS,vUv+vec2(-uPx.x,uPx.y)).rgb; c/=8.; if(uTh>0.){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(uTh,uTh*2.2,m); c=min(c,vec3(6.)); } o=vec4(c,1.); }`;
export const UP_FS = HEAD + `in vec2 vUv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c=texture(uS,vUv+vec2(-uPx.x*2.,0.)).rgb+texture(uS,vUv+vec2(uPx.x*2.,0.)).rgb+texture(uS,vUv+vec2(0.,uPx.y*2.)).rgb+texture(uS,vUv+vec2(0.,-uPx.y*2.)).rgb; c+=(texture(uS,vUv+uPx).rgb+texture(uS,vUv-uPx).rgb+texture(uS,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uS,vUv+vec2(-uPx.x,uPx.y)).rgb)*2.; o=vec4(c/12.*uK,1.); }`;
export const FINAL_FS = HEAD + NOISE + `
in vec2 vUv; out vec4 o; uniform sampler2D uS,uB; uniform vec2 uPx; uniform float uT,uHurt,uExp,uAb; uniform vec3 uGrade; uniform vec4 uShock;
vec3 tone(vec3 x){ x*=uExp; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vUv,c=u-.5; if(uShock.w>0.){ vec2 d=u-uShock.xy; d.x*=uPx.y/uPx.x; float l=length(d); float k=smoothstep(.07,.0,abs(l-uShock.z))*uShock.w; u-=normalize(d+1e-4)*k*.018; }
  float ab=uAb*dot(c,c)+.0003; vec3 s; s.g=texture(uS,u).g; s.r=texture(uS,u+c*ab).r; s.b=texture(uS,u-c*ab).b;
  vec3 e=texture(uS,u+vec2(uPx.x,0.)).rgb+texture(uS,u-vec2(uPx.x,0.)).rgb+texture(uS,u+vec2(0.,uPx.y)).rgb+texture(uS,u-vec2(0.,uPx.y)).rgb; s=max(s+(s-e*.25)*.32,0.);
  s+=texture(uB,u).rgb*.34; s=tone(s); float l=dot(s,vec3(.3,.59,.11)); s=mix(vec3(l),s,1.10); s=mix(s*uGrade,s,smoothstep(.0,.65,l)); 
  float v=dot(c*vec2(1.,.92),c*vec2(1.,.92)); s*=1.-smoothstep(.14,.66,v)*.34; s=mix(s,vec3(.42,.0,.0)*(l*.8+.25),clamp(smoothstep(.10,.50,v)*uHurt,0.,.9));
  s+=(h21(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022; o=vec4(pow(max(s,0.),vec3(.90)),1.); }`;
