precision highp float;
uniform vec2 R; uniform float MODE; uniform vec4 CAM; uniform vec2 OFF; uniform vec2 FULL;
float hash1(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 x){ vec2 p=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(hash1(p),hash1(p+vec2(1,0)),f.x),mix(hash1(p+vec2(0,1)),hash1(p+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.,b=0.5; for(int i=0;i<5;i++){ a+=b*noise(p); b*=0.5; p*=2.03; } return a; }
const float CS=34.;
float bh(vec2 c){ float r=hash1(c); float d=length(c-vec2(0.,14.)); if(abs(c.x)<0.5) return -1.; // avenue centrale
  return 10.+ 40.*r*r + 300.*pow(hash1(c+11.),3.)*exp(-d*0.07); }
vec2 bs(vec2 c){ return vec2(9.+5.*hash1(c+7.), 9.+5.*hash1(c+3.)); }
float boxD(vec3 p, vec3 b){ vec3 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.); }
float map(vec3 p){ vec2 c=floor(p.xz/CS); vec2 l=mod(p.xz,CS)-CS*0.5; float h=bh(c); float d=p.y; if(h>0.){ vec2 s=bs(c); d=min(d, boxD(vec3(l.x,p.y-h*0.5,l.y), vec3(s.x,h*0.5,s.y))); } return d; }
vec3 nor(vec3 p){ vec2 e=vec2(0.02,0); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
float march(vec3 ro, vec3 rd, float tmax){ float t=0.5; bool hit=false; for(int i=0;i<700;i++){ vec3 p=ro+t*rd; float d=map(p);
  vec2 l=mod(p.xz,CS); vec2 tb=vec2(rd.x>0.?(CS-l.x)/rd.x:-l.x/rd.x, rd.z>0.?(CS-l.y)/rd.z:-l.y/rd.z); float edge=min(abs(tb.x),abs(tb.y))+0.05;
  float dm=map(p); if(dm<0.003*t){ hit=true; break; } if(t>tmax) break; t+=min(dm,edge); } return hit? t : tmax+1.; }
vec3 SKYC(vec3 rd){ float y=max(rd.y,0.); vec3 c=mix(vec3(0.09,0.035,0.085),vec3(0.004,0.004,0.014),pow(y,0.3)); c+=vec3(0.8,0.2,0.45)*0.25*exp(-y*18.);
  vec2 cp=rd.xz/(rd.y+0.05); float cl=smoothstep(0.45,0.85,fbm(cp*1.3)); c=mix(c,vec3(0.10,0.035,0.09)*(1.+2.*exp(-y*6.)),cl*0.85*smoothstep(0.,0.2,y));
  float st=step(0.9975,hash1(floor(rd.xy*900.)))*smoothstep(0.1,0.4,y); c+=st*0.7;
  vec3 mo=normalize(vec3(0.5,0.35,1.)); float m=dot(rd,mo); c+=vec3(0.9,0.9,1.)*smoothstep(0.99975,0.99988,m)*1.6 + vec3(0.4,0.4,0.6)*0.15*pow(max(m,0.),40.);
  return c; }
vec3 shadeB(vec3 p, vec3 n, vec3 rd){
  vec2 c=floor(p.xz/CS); float h=bh(c); vec3 col=vec3(0.012,0.013,0.018)*(0.7+0.6*hash1(c+2.));
  if(p.y<0.05){ // rue mouillée
    vec2 l=mod(p.xz,CS); vec3 g=vec3(0.008,0.008,0.012);
    for(int k=0;k<2;k++){ vec2 ll= k==0? l : l.yx; float ax= k==0? p.z : p.x;
      float lamp=0.; lamp+=exp(-40.*dot(vec2(ll.x-2.6, mod(ll.y,7.)-3.5),vec2(ll.x-2.6, mod(ll.y,7.)-3.5)));
      lamp+=exp(-40.*dot(vec2(ll.x-(CS-2.6), mod(ll.y,7.)-3.5),vec2(ll.x-(CS-2.6), mod(ll.y,7.)-3.5)));
      g+=vec3(1.0,0.55,0.2)*lamp*3.;
      float car=step(0.55,hash1(vec2(floor(ax/11.),k==0?c.x:c.y)))*smoothstep(0.35,0.,abs(ll.x-0.9))*smoothstep(4.,0.,abs(mod(ax,11.)-5.5));
      float car2=step(0.55,hash1(vec2(floor(ax/13.)+3.,k==0?c.x:c.y)))*smoothstep(0.35,0.,abs(ll.x-(CS-0.9)))*smoothstep(4.,0.,abs(mod(ax,13.)-6.5));
      g+=vec3(1.2,0.1,0.08)*car*2.+vec3(1.0,0.95,0.8)*car2*2.; }
    return g; }
  if(n.y>0.5){ col=vec3(0.03,0.03,0.04); if(hash1(c+1.)>0.6){ col+=vec3(1.,0.1,0.1)*smoothstep(0.6,0.,length(mod(p.xz,CS)-CS*0.5-bs(c)*0.6))*2.; } return col; }
  vec2 uv = vec2(abs(n.x)>0.5? p.z : p.x, p.y);
  col*=0.8+0.4*step(0.5,fract(uv.x/2.6)); vec2 w = uv/vec2(1.3,2.1); vec2 wi=floor(w); vec2 wf=fract(w);
  float win=step(0.18,wf.x)*step(wf.x,0.82)*step(0.2,wf.y)*step(wf.y,0.8);
  float floorLit=step(0.25,hash1(vec2(wi.y,c.x+c.y*7.))); float lit=step(0.62,hash1(wi+c*13.1+(abs(n.x)>0.5?7.:0.)))*floorLit;
  vec3 wc= hash1(wi+c)>0.7? vec3(0.55,0.75,1.1): vec3(1.15,0.72,0.38);
  col+= win*lit*wc*1.4*(0.5+0.9*hash1(wi*3.1+c));
  col+= win*(1.-lit)*vec3(0.02,0.03,0.05);
  // enseignes néon
  float ns=hash1(c+21.); if(ns>0.55){ float y0=h*(0.35+0.5*hash1(c+5.)); float band=smoothstep(2.2,0.,abs(p.y-y0)); vec3 nc= ns>0.85? vec3(0.1,0.9,1.0): (ns>0.7? vec3(1.0,0.15,0.6): vec3(1.0,0.7,0.1)); col+=band*nc*3.; }
  if(p.y>h-0.6 && hash1(c+9.)>0.5) col+=vec3(1.,0.15,0.1)*2.;
  return col;
}
vec3 fog(vec3 col, vec3 rd, float t){ float f=1.-exp(-t*0.0016); vec3 fc=mix(vec3(0.04,0.017,0.045),vec3(0.012,0.008,0.022),clamp(rd.y*5.,0.,1.)); return mix(col,fc,f); }
vec3 scene(vec3 ro, vec3 rd, out float tOut, out vec3 pOut, out vec3 nOut){
  float t=march(ro,rd,2500.); tOut=t; vec3 p=ro+t*rd; pOut=p; vec3 n=vec3(0,1,0);
  if(t>2500.) return SKYC(rd); n=nor(p); nOut=n; vec3 col=shadeB(p,n,rd); return fog(col,rd,t); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
void main(){
  vec2 fc=gl_FragCoord.xy+OFF; vec2 uv=(2.*fc-FULL)/FULL.y;
  vec3 ro=vec3(CAM.x,CAM.z,CAM.y); float yaw=CAM.w; vec3 ta=ro+vec3(sin(yaw),-0.16,cos(yaw))*100.;
  vec3 ww=normalize(ta-ro), uu=normalize(cross(ww,vec3(0,1,0))), vv=cross(uu,ww); vec3 rd=normalize(uv.x*uu+uv.y*vv+1.7*ww);
  float t; vec3 p, n; vec3 col=scene(ro,rd,t,p,n);
  if(t<2500. && p.y<0.05){ // reflet sur la chaussée mouillée
    vec2 rip=vec2(fbm(p.xz*0.25),fbm(p.xz*0.25+4.))-0.5; vec3 rn=normalize(vec3(rip.x*0.08,1.,rip.y*0.08)); vec3 rr=reflect(rd,rn);
    float t2; vec3 p2,n2; vec3 rc=scene(p+vec3(0,0.05,0),rr,t2,p2,n2); float fre=0.15+0.85*pow(1.-max(dot(-rd,rn),0.),4.);
    vec2 l=mod(p.xz,CS); float lamp=0.; vec3 base=vec3(0.012,0.01,0.016);
    col=mix(base,rc,clamp(fre*0.9,0.,1.)); col=fog(col,rd,t); }
  col=aces(col*1.05); col=pow(col,vec3(1./2.2));
  vec2 q=fc/FULL; col*=0.55+0.45*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),0.2);
  gl_FragColor=vec4(col,1.);
}
