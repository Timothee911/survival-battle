precision highp float;
uniform vec2 R; uniform float MODE; uniform vec4 CAM; uniform vec2 OFF; uniform vec2 FULL;
// ---------- bruit ----------
float hash1(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec3 noised(vec2 x){ vec2 p=floor(x), f=fract(x); vec2 u=f*f*f*(f*(f*6.-15.)+10.); vec2 du=30.*f*f*(f*(f-2.)+1.);
  float a=hash1(p),b=hash1(p+vec2(1,0)),c=hash1(p+vec2(0,1)),d=hash1(p+vec2(1,1));
  float k1=b-a,k2=c-a,k4=a-b-c+d; return vec3(a+k1*u.x+k2*u.y+k4*u.x*u.y, du*vec2(k1+k4*u.y,k2+k4*u.x)); }
float noise(vec2 x){ return noised(x).x; }
const mat2 m2=mat2(0.8,-0.6,0.6,0.8);
float fbm(vec2 p){ float a=0.,b=0.5; for(int i=0;i<6;i++){ a+=b*noise(p); b*=0.5; p=m2*p*2.02; } return a; }
// ---------- terrain ----------
float SC=0.0014, HT=300.;
float volcano(vec2 x){ if(MODE<2.5) return 0.; float d=length(x-vec2(0.,1400.)); return 520.*exp(-d*0.0022)-160.*exp(-d*d*0.00004); }
float terrain(vec2 x, int oct){ vec2 p=x*SC; float a=0.,b=1.; vec2 d=vec2(0); for(int i=0;i<14;i++){ if(i>=oct) break; vec3 n=noised(p); d+=n.yz; a+=b*n.x/(1.+dot(d,d)); b*=0.5; p=m2*p*2.; }
  float h=HT*a; if(MODE<0.5) h=h*1.1-95.; if(MODE>0.5&&MODE<1.5) h=h*0.85-70.; if(MODE>2.5) h=h*0.7+volcano(x); return h; }
vec3 calcNormal(vec3 p, float t){ vec2 e=vec2(0.002*t+0.05,0.); return normalize(vec3(terrain(p.xz-e.xy,12)-terrain(p.xz+e.xy,12), 2.*e.x, terrain(p.xz-e.yx,12)-terrain(p.xz+e.yx,12))); }
float march(vec3 ro, vec3 rd, float tmax){ float t=1.; for(int i=0;i<420;i++){ vec3 p=ro+t*rd; float h=p.y-terrain(p.xz,8); if(abs(h)<0.0015*t||t>tmax) break; t+=0.45*h; } return t; }
float shadow(vec3 ro, vec3 rd){ float res=1., t=2.; for(int i=0;i<64;i++){ vec3 p=ro+t*rd; float h=p.y-terrain(p.xz,6); res=min(res,16.*h/t); t+=clamp(h,4.,60.); if(res<0.001||p.y>600.) break; } return clamp(res,0.,1.); }
// ---------- paramètres par décor ----------
vec3 SUN; vec3 SUNC; vec3 SKYZ; vec3 SKYH; float WL; float FOGD; vec3 FOGC;
void setup(){
  if(MODE<0.5){ SUN=normalize(vec3(-0.45,0.06,0.9)); SUNC=vec3(1.0,0.5,0.22)*8.; SKYZ=vec3(0.07,0.10,0.26); SKYH=vec3(1.0,0.48,0.25); WL=0.; FOGD=0.00022; FOGC=vec3(0.62,0.36,0.30); }
  else if(MODE<1.5){ SUN=normalize(vec3(-0.5,0.32,0.75)); SUNC=vec3(1.0,0.92,0.80)*7.; SKYZ=vec3(0.18,0.38,0.75); SKYH=vec3(0.70,0.82,0.95); WL=0.; FOGD=0.0002; FOGC=vec3(0.62,0.72,0.85); }
  else { SUN=normalize(vec3(0.3,0.12,0.9)); SUNC=vec3(1.0,0.35,0.12)*3.; SKYZ=vec3(0.06,0.02,0.02); SKYH=vec3(0.55,0.16,0.06); WL=30.; FOGD=0.0006; FOGC=vec3(0.35,0.10,0.05); }
}
vec3 sky(vec3 rd){
  float y=max(rd.y,0.); vec3 col=mix(SKYH,SKYZ,pow(y,0.45));
  float s=max(dot(rd,SUN),0.);
  if(MODE<2.5){ col+=SUNC*0.12*pow(s,8.)+SUNC*0.06*pow(s,2.); col+=SUNC*3.*smoothstep(0.99965,0.99985,s); }
  // nuages
  if(rd.y>0.){ vec2 cp=rd.xz/(rd.y+0.06)*500.; float cov=MODE<0.5?0.47:(MODE<1.5?0.5:0.38);
    vec2 q=cp*0.0016+vec2(3.,1.); float d1=fbm(q+0.25*vec2(fbm(q*1.7),fbm(q*1.7+3.1))); float c=smoothstep(cov,cov+0.28,d1);
    float d2=fbm(q+0.25*vec2(fbm(q*1.7),fbm(q*1.7+3.1))+SUN.xz*0.05); float lit=clamp((d1-d2)*6.+0.45,0.,1.);
    vec3 dark= MODE<0.5? vec3(0.16,0.10,0.18): (MODE<1.5? vec3(0.55,0.60,0.70): vec3(0.05,0.03,0.03));
    vec3 brt = MODE<0.5? vec3(1.0,0.55,0.32)*1.4: (MODE<1.5? vec3(1.15,1.12,1.05): vec3(0.8,0.3,0.1));
    vec3 cc=mix(dark,brt,lit)*(1.+ (MODE<1.5? 1.5*pow(s,6.):0.));
    col=mix(col,cc,c*smoothstep(0.,0.12,rd.y)*0.97); }
  if(MODE>2.5){ // panache de cendres + lueur du volcan
    float g=exp(-abs(rd.x+0.0)*7.)*smoothstep(0.0,0.35,rd.y); float ash=fbm(vec2(rd.x*6.,rd.y*4.-0.)*1.5);
    col=mix(col, mix(vec3(0.05,0.03,0.03),vec3(0.7,0.25,0.08),pow(1.-rd.y,6.)*0.9), smoothstep(0.35,0.75,ash+g*0.6)*0.9);
    col+=vec3(1.0,0.35,0.08)*0.5*exp(-(rd.y*rd.y)*60.); }
  return col;
}
vec3 fogApply(vec3 col, vec3 rd, float t){ float f=1.-exp(-t*FOGD); float s=max(dot(rd,SUN),0.); vec3 fc=FOGC+ (MODE<2.5? SUNC*0.05*pow(s,6.) : vec3(0.)); return mix(col,fc,f); }
vec3 shade(vec3 ro, vec3 rd, float t){
  vec3 p=ro+t*rd; vec3 n=calcNormal(p,t);
  float slope=n.y; float h=p.y;
  vec3 rock=vec3(0.09,0.075,0.065)*(0.7+0.6*fbm(p.xz*0.02));
  vec3 grass= MODE<0.5? vec3(0.05,0.07,0.02): vec3(0.055,0.085,0.025);
  vec3 col=rock;
  if(MODE<2.5){ float g=smoothstep(0.72,0.86,slope)*smoothstep(240.,140.,h); col=mix(col,grass*(0.7+0.6*fbm(p.xz*0.05)),g);
    float sn=smoothstep(230.,280.,h+fbm(p.xz*0.01)*60.)*smoothstep(0.55,0.75,slope); col=mix(col,vec3(0.9,0.92,0.95)*0.6,sn);
    col=mix(col,vec3(0.12,0.10,0.07),smoothstep(WL+6.,WL,h)); }
  else { col=vec3(0.05,0.04,0.035)*(0.6+0.8*fbm(p.xz*0.03)); }
  float dif=clamp(dot(n,SUN),0.,1.); float sh= dif>0.001? shadow(p+n*1.,SUN):0.;
  float amb=clamp(0.5+0.5*n.y,0.,1.); float bac=clamp(dot(n,normalize(vec3(-SUN.x,0.,-SUN.z))),0.,1.);
  vec3 lin=dif*sh*SUNC*0.55 + amb*SKYZ*1.6 + bac*SUNC*0.03;
  col*=lin;
  if(MODE>2.5){ // lave : dans les creux + coulées du volcan
    float lv=smoothstep(WL+18.,WL,h); float cr=fbm(p.xz*0.03); float glow=lv*(0.6+0.8*smoothstep(0.35,0.65,cr));
    float flow=smoothstep(0.035,0.0,abs(fbm(p.xz*0.004+vec2(7.,2.))-0.5))*smoothstep(80.,200.,volcano(p.xz));
    float crust=smoothstep(0.42,0.62,fbm(p.xz*0.09)); vec3 lavaC=mix(vec3(1.4,0.18,0.02),vec3(1.8,0.75,0.12),fbm(p.xz*0.05+3.)); col+=lavaC*(glow+flow*1.2)*(1.-0.85*crust)*0.9; col+=vec3(1.0,0.3,0.05)*0.15*exp(-max(h-WL,0.)*0.02); }
  return fogApply(col,rd,t);
}
vec3 render(vec3 ro, vec3 rd){
  float tmax=5000.; float t=march(ro,rd,tmax); vec3 col;
  float tw=(WL-ro.y)/rd.y; bool water = MODE<2.5 && rd.y<0. && tw>0. && tw<t;
  if(water){
    vec3 p=ro+tw*rd; vec2 wn=vec2(fbm(p.xz*0.08)-0.5,fbm(p.xz*0.08+5.)-0.5)*0.06; vec3 n=normalize(vec3(wn.x,1.,wn.y));
    vec3 rr=reflect(rd,n); float t2=march(p+vec3(0,0.5,0),rr,3000.); vec3 rc = t2<3000.? shade(p,rr,t2) : sky(rr);
    float fre=0.04+0.96*pow(1.-max(dot(-rd,n),0.),5.);
    vec3 deep= MODE<0.5? vec3(0.03,0.04,0.06): vec3(0.02,0.06,0.07);
    col=mix(deep,rc,clamp(fre*1.4,0.,1.)); col+=SUNC*0.4*pow(max(dot(rr,SUN),0.),300.);
    col=fogApply(col,rd,tw);
  } else if(t<tmax){ col=shade(ro,rd,t); } else { col=sky(rd); }
  return col;
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
void main(){
  setup();
  vec2 fc=gl_FragCoord.xy+OFF; vec2 uv=(2.*fc-FULL)/FULL.y;
  vec3 ro=vec3(CAM.x,0.,CAM.y); ro.y=max(terrain(ro.xz,8),WL)+CAM.z; float yaw=CAM.w;
  vec3 ta=ro+vec3(sin(yaw),-0.12*(CAM.z/80.),cos(yaw))*100.;
  if(MODE>2.5) ta=vec3(0.,300.,1400.);
  vec3 ww=normalize(ta-ro), uu=normalize(cross(ww,vec3(0,1,0))), vv=cross(uu,ww);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+1.8*ww);
  vec3 col=render(ro,rd);
  col=aces(col*1.1); col=pow(col,vec3(1./2.2));
  col=col*col*(3.-2.*col)*0.35+col*0.65; // contraste doux
  vec2 q=fc/FULL; col*=0.6+0.4*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),0.18);
  gl_FragColor=vec4(col,1.);
}
