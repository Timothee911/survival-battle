# Fonds d'écran réalistes

Les images `assets/bg_*.jpg` sont calculées par les shaders de ce dossier (rendu 3D par lancer de rayons :
relief fractal, lumière du soleil avec ombres, brouillard atmosphérique, eau avec reflets, nuages, lave, ville de nuit).

Pour les recalculer (Node.js + Playwright) :

```
node big.js 0 bg_lobby.jpg '[-300,-2500,180,0.1]' 3840 2160
node big.js 1 bg_terre.jpg '[-2500,1500,90,1.1]' 3840 2160
node big.js 3 bg_magma.jpg '[700,1500,90,3.0]' 3840 2160
FRAG=city.frag node big.js 2 bg_cyber.jpg '[17,-250,140,0.05]' 3840 2160
```

Le 4e paramètre est la caméra : `[x, z, hauteur au-dessus du sol, direction]`.
