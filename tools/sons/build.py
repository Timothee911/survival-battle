# Fabrique assets/sons/*.mp3 : découpe et mixe les bruitages, compose la musique et les ambiances.
# python build.py <dossier smokeem/src/audio/samples> <dossier @fastmotion/sfx/sounds> <zombie.wav> <sortie>
import sys, os, subprocess, glob, warnings, numpy as np, scipy.io.wavfile as wav, scipy.signal as sg
warnings.filterwarnings('ignore'); SM,FM,ZO,OUT=sys.argv[1:5]; SR=44100; rng=np.random.default_rng(7); os.makedirs(OUT,exist_ok=True)
def load(p):
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(raw,'<f4').astype(float)
sm=lambda n:load(f'{SM}/{n}.wav')
def fm(n):
    p=[f for f in glob.glob(FM+'/**/*',recursive=True) if os.path.splitext(os.path.basename(f))[0]==n]; assert p,n; return load(p[0])
def filt(x,kind,f,o=2): return sg.sosfilt(sg.butter(o,f,kind,fs=SR,output='sos'),x)
def pitch(x,k): return np.interp(np.arange(0,len(x)-1,k),np.arange(len(x)),x)
def mix(*l):
    n=max(len(a)+int(d*SR) for a,d,g in l); o=np.zeros(n)
    for a,d,g in l: i=int(d*SR); o[i:i+len(a)]+=a*g
    return o
def fade(x,a=.004,b=.05):
    x=x.copy(); na,nb=int(a*SR),min(len(x),int(b*SR)); x[:na]*=np.linspace(0,1,na); x[-nb:]*=np.linspace(1,0,nb); return x
def boum(f0=90,f1=32,d=.5): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*(f1*t+(f0-f1)/9*(1-np.exp(-9*t))))*np.exp(-t*6/d)
def ir(d,seed,lp): r=np.random.default_rng(seed); n=int(d*SR); return filt(r.standard_normal(n)*np.exp(-np.linspace(0,7,n)),'low',lp)
def salle(x,w=.25,d=1.2,lp=3500): h=ir(d,3,lp); h/=np.sqrt((h**2).sum()); y=np.zeros(len(x)+len(h)); y[:len(x)]=x; return y+w*sg.fftconvolve(y,h)[:len(y)]
def save(n,x,peak=.9,q='80k'):
    x=x/np.abs(x).max()*peak; ch=1 if x.ndim==1 else 2
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',q,f'{OUT}/{n}.mp3'],input=x.astype('<f4').tobytes(),check=True)
sat=lambda x,k:np.tanh(x*k)/np.tanh(k)
# ---- armes : vrais enregistrements + coup de grave + queue de réverbération
for i in range(1,5): save(f'carabine{i}',fade(salle(sat(mix((sm(f'shot-{i}'),0,1),(boum(120,45,.16),0,.45)),1.6),.10,.7),b=.3))
for i in (1,2): save(f'pompe{i}',fade(salle(sat(mix((sm(f'shotgun-{i}'),0,1),(boum(100,34,.3),0,.7)),1.7),.16,1.),b=.4))
save('pompe_arme',fade(sm('pump'))); save('roquette',fade(salle(mix((sm('launch'),0,1),(boum(85,30,.5),0,.6)),.14,1.),b=.4))
save('tourelle1',fade(filt(sm('smg-1'),'high',180))); save('tourelle2',fade(filt(sm('smg-2'),'high',180)))
save('recharge_carabine',fade(sm('reload'))); save('recharge_pompe',fade(mix((sm('shell-1'),0,1),(sm('shell-2'),.42,1),(sm('shell-1'),.84,.9),(sm('pump'),1.2,1))))
save('recharge_roquette',fade(mix((pitch(sm('reloadPistol'),.72),0,1),(fm('mechanical-latch-heavy'),1.5,.8)))); save('change_arme',fade(sm('swap')))
save('vide',fade(fm('mechanical-switch-light')))
for i in (1,2): save(f'explosion{i}',fade(salle(sat(mix((sm(f'boom-{i}'),0,1),(boum(75,24,1.1),0,1.1),(filt(rng.standard_normal(int(1.6*SR)),'low',420)*np.exp(-np.linspace(0,6,int(1.6*SR))),.03,1.4)),1.5),.3,2.2,1800),b=.9))
# ---- zombies
z=load(ZO); z/=np.abs(z).max(); cut=lambda a,b:fade(z[int(a*SR):int(b*SR)],.01,.12)
for n,a,b in [('zombie1',.58,1.4),('zombie2',2.7,4.3),('zombie3',5.3,6.2),('zombie4',7.64,9.15),('zombie_cri',10.06,11.4),('zombie_mort1',12.22,14.5),('zombie_mort2',15.8,16.45)]: save(n,cut(a,b))
g=cut(5.3,6.2); save('zombie_mort3',fade(pitch(g,.8)*np.linspace(1,.2,len(pitch(g,.8))),b=.3))
roar=cut(17.3,20.2); save('boss_cri',fade(salle(sat(mix((pitch(roar,.78),0,1),(roar,0,.5),(boum(60,26,2.),.05,.8)),1.5),.35,2.5,2200),b=1.))
save('boss_tir',fade(salle(mix((fm('whoosh-medium-hard'),0,.7),(boum(110,36,.5),.04,1)),.2)))
# ---- coups, pas, objets
chair=lambda k:filt(rng.standard_normal(int(.12*SR)),'low',1500*k)*np.exp(-np.linspace(0,8,int(.12*SR)))
for i,k in ((1,1),(2,.8),(3,1.25)): save(f'impact{i}',fade(mix((pitch(fm('impact-light-firm'),k),0,.6),(chair(k),0,.9),(boum(150*k,60,.1),0,.7))))
save('critique',fade(mix((fm('impact-medium-hard'),0,1),(chair(1.2),0,.8))))
save('blesse',fade(salle(mix((fm('impact-heavy-firm'),0,1),(boum(80,34,.35),0,.9)),.12)))
save('base',fade(filt(mix((fm('impact-medium-soft'),0,1),(sm('stepDirt-2'),.01,.8)),'low',2600)))
for z_,src in (('terre','stepDirt'),('cyber','stepMetal'),('magma','step')):
    for i in (1,2,3): save(f'pas_{z_}{i}',fade(filt(sm(f'{src}-{i}'),'low',5200)),.8)
save('esquive',fade(fm('whoosh-fast-medium'))); save('adrenaline',fade(mix((fm('riser-1s-soft'),0,.5),(boum(70,40,.25),.1,1),(boum(70,40,.25),.32,.8),(boum(70,40,.25),.72,1),(boum(70,40,.25),.94,.8))))
save('onde',fade(salle(sat(mix((fm('boom-hit-strong'),0,1),(boum(90,22,1.4),0,1.2),(fm('whoosh-fast-hard'),0,.5)),1.4),.3,1.8,2000),b=.7))
save('pose_tourelle',fade(mix((fm('mechanical-lock-heavy'),0,1),(fm('mechanical-ratchet-light'),.28,.7),(fm('mechanical-latch-heavy'),.75,.9))))
save('soin',fade(mix((fm('props-zip'),0,.8),(fm('foley-fabric-touch'),.2,1)))); save('gilet',fade(mix((fm('foley-fabric-slide'),0,1),(fm('mechanical-latch-light'),.25,.9))))
save('brulure',fade(filt(rng.standard_normal(int(.5*SR))*(rng.random(int(.5*SR))>.985)*5+rng.standard_normal(int(.5*SR))*.25,'high',1200)*np.exp(-np.linspace(0,4,int(.5*SR)))),.7)
# ---- moments forts et menus
save('vague',fade(salle(mix((fm('cinematic-drum-big'),0,1),(boum(60,30,1.2),0,.7)),.3,2.2,2000),b=.7)); save('vague_finie',fade(salle(filt(fm('cinematic-metal-big'),'low',2200),.35,2.5,1800),b=1.),.7)
save('nuit',fade(salle(mix((pitch(cut(2.7,4.3),.62),0,1),(pitch(cut(7.64,9.15),.7),1.1,.7)),1.3,3.2,1300),b=1.2),.7)
save('passage',fade(salle(mix((fm('reverse-whoosh-medium-strong'),0,.8),(fm('bass-rumble-long'),.3,1)),.35,2.5),b=.8)); save('traverse',fade(salle(fm('cinematic-thunder-big'),.2,2.),b=.8))
save('defaite',fade(salle(mix((fm('cinematic-slam-massive'),0,1),(fm('faller-2s-soft'),.1,.5)),.4,3.,1500),b=1.2)); save('victoire',fade(salle(mix((fm('cinematic-drum-massive'),0,1),(fm('sting-bold-long'),.15,.8)),.25,2.5),b=1.))
save('jouer',fade(mix((fm('cinematic-slam-big'),0,1),(sm('swap'),0,.6)))); save('clic',fade(fm('click-latch-soft')),.6); save('choix',fade(mix((fm('mechanical-latch-light'),0,1),(boum(110,55,.14),0,.6))),.8)
save('achat',fade(mix((sm('swap'),0,1),(fm('mechanical-lock-light'),.18,.9)))); save('refus',fade(fm('mechanical-switch-heavy')),.6)
save('coeur',fade(mix((boum(62,38,.2),0,1),(boum(56,36,.2),.27,.75))),.9)

# ================= MUSIQUE ET AMBIANCES (boucles parfaites : tout est placé modulo la durée) =================
def boucle(n,L,x,peak,q):  # 0,3 s de marge de chaque côté ; le jeu boucle entre 0,15 et 0,15 + L
    m=int(.3*SR); save(n,np.vstack([x[-m:],x,x[:m]]) if x.ndim==2 else np.concatenate([x[-m:],x,x[:m]]),peak,q)
def circ(x,h): return np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(h,len(x)),len(x))
def rev(x,w,d,lp): # réverbération stéréo circulaire
    o=[]
    for s in (11,12): h=ir(d,s,lp); h/=np.sqrt((h**2).sum()); o.append(circ(x,h)*w)
    return np.stack(o,1)
def put(b,a,t,g):
    i=int(t*SR)%len(b); k=np.arange(i,i+len(a))%len(b); np.add.at(b,k,a*g)
def bruit(N,lo,hi,seed): # bruit en boucle, filtré dans le domaine fréquentiel
    F=np.fft.rfft(np.random.default_rng(seed).standard_normal(N)); f=np.fft.rfftfreq(N,1/SR); F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); y=np.fft.irfft(F,N); return y/y.std()
def lfo(N,c,p=0): return .5+.5*np.sin(2*np.pi*c*np.arange(N)/N+p)
def nappe(N,f,lp,seed): # nappe : dents de scie désaccordées, fréquences calées sur la boucle
    r=np.random.default_rng(seed); t=np.arange(N)/N; y=np.zeros(N)
    for d in (-.004,-.0015,0,.002,.0045):
        c=round(f*(1+d)*N/SR); ph=r.random()*6.28
        for h in range(1,14):
            if f*h>lp*3: break
            y+=np.sin(2*np.pi*c*h*t+ph*h)/h/(1+(f*h/lp)**2)
    return y/y.std()
def tambour(f=70,d=.7,k=.5): return boum(f*1.6,f*.55,d)+k*filt(rng.standard_normal(int(d*SR)),'low',900)*np.exp(-np.linspace(0,22,int(d*SR)))
def piano(f,d=5.):
    t=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f*h*np.sqrt(1+.0004*h*h)*t)*np.exp(-t*(.9+.5*h))/h**1.7 for h in range(1,8))*np.minimum(1,t*180)
D1,Eb,F_,A1=36.71,38.89,43.65,55.0
# lobby : nappe grave, vent, piano lointain
L=32.; N=int(L*SR); b=nappe(N,D1*2,260,1)*(.5+.5*lfo(N,2))*.5+nappe(N,A1*2,300,2)*lfo(N,3,1)*.3+nappe(N,D1*4,420,3)*lfo(N,2,3)*.22+nappe(N,F_*4,420,4)*lfo(N,1,4)*.18; b*=.5
p=np.zeros(N)
for t,f,g in [(1,293.66,1),(3.2,349.23,.8),(6.4,220,.9),(10,293.66,.8),(11.2,261.63,.7),(14.5,174.61,1),(18,349.23,.9),(19.4,329.63,.7),(22,220,.9),(25.6,233.08,.8),(28,220,.6)]: put(p,piano(f),t,g*.5)
v=bruit(N,150,520,5)*(.25+.75*lfo(N,3,2))*.10
m=b+p*.8+v; boucle('musique_lobby',L,np.stack([m+.0*m,m],1)+rev(b*.3+p*1.6+v,.55,4.5,2200),.8,'112k')
# combat : 90 à la minute, 12 mesures
L=32.; N=int(L*SR); bt=60/90; d=np.zeros(N); s=np.zeros(N); h=np.zeros(N)
for bar in range(12):
    o=bar*4*bt
    for k in range(8): # pulsation de basse
        f=D1*2 if bar%4<3 else Eb*2; n=int(.30*SR); t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*f*q*t)/q for q in range(1,9)); put(s,filt(y,'low',330 if k%4 else 620)*np.exp(-t*9)*np.minimum(1,t*300),o+k*bt/2,.5 if k%2 else .75)
    put(d,tambour(62,.9),o,1.); put(d,tambour(74,.6),o+2.5*bt,.55); 
    if bar%2: put(d,tambour(88,.4),o+3.25*bt,.45); put(d,tambour(88,.4),o+3.5*bt,.5)
    for k in range(16): put(h,filt(rng.standard_normal(int(.05*SR)),'high',5200)*np.exp(-np.linspace(0,9,int(.05*SR))),o+k*bt/4,(.10 if k%4 else .2)*(.6 if bar%4==0 else 1))
    if bar%4==3: put(h,filt(fm('cinematic-metal-big'),'low',2600),o+2*bt,.22)
c=(nappe(N,D1*4,500,6)*.5+nappe(N,Eb*4,500,7)*.4*lfo(N,3,1))*lfo(N,3,4.2)**1.5*.30+nappe(N,D1,150,8)*.28
boucle('musique_combat',L,np.stack([s*.8+d+h*.9+c]*2,1)+rev(d*.7+h*1.2+c*.8+s*.15,.35,2.6,2600),.85,'112k')
# couche boss, jouée exactement en même temps que le combat
x=np.zeros(N); q=np.zeros(N)
for bar in range(12):
    o=bar*4*bt
    for k in range(4): put(x,tambour(56,.8,.8),o+k*bt,.9 if k%2==0 else .6)
    for k in (.75,1.75,3.5,3.75): put(x,tambour(95,.3,.9),o+k*bt,.45)
    for t0,f in ((0,D1*2),(1.5,D1*2),(2.5,[Eb,F_,Eb,A1/1.06][bar%4]*2)):
        n=int(.75*SR); t=np.arange(n)/SR; y=sum(sum(np.sin(2*np.pi*f*z*(1+dd)*t)/z for z in range(1,20)) for dd in (-.006,0,.006)); put(q,sat(filt(y,'low',1100)/3,1.6)*np.exp(-t*4)*np.minimum(1,t*60),o+t0*bt,.5)
boucle('musique_boss',L,np.stack([x+q]*2,1)+rev(x*.6+q*.9,.4,2.4,2600),.85,'112k')
# ambiances
L=16.; N=int(L*SR); st=lambda f:np.stack([f(1),f(2)],1)
boucle('amb_terre',L,st(lambda k:bruit(N,120,480,20+k)*(.3+.7*lfo(N,2,k))*.5+bruit(N,900,2400,30+k)*lfo(N,3,k*2)**2*.10),.6,'72k')
def pluie(k):
    r=np.random.default_rng(40+k); y=bruit(N,900,7000,50+k)*.16+bruit(N,60,190,60+k)*.10
    for _ in range(420): n=int(.02*SR); put(y,np.sin(2*np.pi*r.uniform(1500,4200)*np.arange(n)/SR)*np.exp(-np.linspace(0,8,n)),r.uniform(0,L),r.uniform(.05,.3))
    return y+sum(np.sin(2*np.pi*round(50*j*L)*np.arange(N)/N)*a for j,a in ((1,.05),(2,.07),(4,.03)))
boucle('amb_cyber',L,st(pluie),.6,'72k')
def lave(k):
    r=np.random.default_rng(70+k); y=bruit(N,30,130,80+k)*(.6+.4*lfo(N,3,k))*.5+bruit(N,300,900,90+k)*.05
    for _ in range(300): n=int(r.uniform(.003,.012)*SR); put(y,r.standard_normal(n)*np.exp(-np.linspace(0,5,n)),r.uniform(0,L),r.uniform(.1,.7))
    for _ in range(26): put(y,boum(r.uniform(90,170),r.uniform(180,300),.14),r.uniform(0,L),r.uniform(.2,.5))
    return y
boucle('amb_magma',L,st(lave),.6,'72k')
print(len(os.listdir(OUT)),'fichiers')
