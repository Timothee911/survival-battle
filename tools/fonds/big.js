const { chromium } = require('playwright'); const fs=require('fs');
const mode=+process.argv[2], out=process.argv[3], cam=JSON.parse(process.argv[4]), W=+(process.argv[5]||1920), H=+(process.argv[6]||1080);
(async () => { const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const p = await b.newPage();
  await p.goto('file://'+__dirname+'/render.html'); const src=fs.readFileSync(__dirname+'/'+(process.env.FRAG||'land.frag'),'utf8'); const t0=Date.now();
  const r = await p.evaluate(([s,m,c,W,H])=>renderMode(s,m,W,H,128,c),[src,mode,cam,W,H]); if(r.startsWith('ERR')){console.log(r);process.exit(1);}
  fs.writeFileSync(out, Buffer.from(r.split(',')[1],'base64')); console.log('ok',(Date.now()-t0)/1000); await b.close(); })();
