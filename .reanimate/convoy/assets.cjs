const fs = require('node:fs');
const { chromium } = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/playwright');
const { PNG } = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/pngjs');
const dir = 'assets/convoy/';
for (const [file, name] of [['TheRS Convoy.png','wordmark'],['TRS.png','trs']]) {
  const img = PNG.sync.read(fs.readFileSync(file));
  let x0=img.width,y0=img.height,x1=0,y1=0;
  for(let y=0;y<img.height;y++) for(let x=0;x<img.width;x++){
    const i=4*(y*img.width+x), lum=img.data[i+1];
    if(lum<125){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  }
  const out=new PNG({width:x1-x0+5,height:y1-y0+5});
  for(let y=0;y<out.height;y++) for(let x=0;x<out.width;x++){
    const i=(y*out.width+x)*4,j=((y+y0-2)*img.width+x+x0-2)*4;
    out.data[i]=33;out.data[i+1]=38;out.data[i+2]=32;
    out.data[i+3]=Math.round(255*Math.max(0,Math.min(1,(205-img.data[j+1])/164)));
  }
  fs.writeFileSync(dir+name+'.png', PNG.sync.write(out));
}
(async()=>{
 const browser=await chromium.launch();
 const page=await browser.newPage();
 const jpeg=p=>'data:image/jpeg;base64,'+fs.readFileSync('.reanimate/convoy/'+p+'-input.jpg').toString('base64');
 const frames=await page.evaluate(async inputs=>{
  const [base,engine]=await Promise.all(inputs.map(async src=>{const im=new Image();im.src=src;await im.decode();return im;}));
  const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=1200;
  const c=canvas.getContext('2d');c.scale(2.5,2.5);
  const outline=new Path2D(`M91 422 Q84 400 88 311 L90 263 Q90 239 97 226 Q110 202 128 191 Q129 183 166 183 Q181 182 190 166 L205 136 Q214 114 237 110 L240 104 L242 103 L245 109 L262 106 L262 102 L115 102 L113 119 Q103 122 99 114 Q95 95 100 54 Q101 49 105 50 L106 67 L260 67 L261 59 Q265 48 268 58 L270 67 L441 67 L441 60 Q444 50 447 57 L450 67 L604 67 L606 53 Q610 49 612 55 L615 106 Q614 121 601 123 L598 120 L599 103 L449 103 L449 106 L465 108 L466 104 L470 103 L475 111 Q491 114 501 132 L521 166 Q529 183 548 185 Q574 185 589 199 Q607 215 616 238 L620 259 L619 269 Q624 293 623 353 Q624 402 617 424 Q616 433 603 432 L535 432 Q524 432 519 425 Q512 413 513 400 Q463 419 411 418 Q351 431 292 419 Q242 415 197 401 L195 425 Q194 431 185 431 L106 430 Q95 430 91 422 Z
 M111 78 L258 79 L258 86 L109 86 Z M271 78 L439 79 L439 86 L271 86 Z M451 78 L601 78 L602 86 L451 86 Z
 M271 102 L325 102 Q297 103 271 106 Z M388 102 L440 102 L440 105 Z`);
  c.clip(outline,'evenodd');c.drawImage(base,0,0,720,480);
  const body=canvas.toDataURL('image/webp',.94);
  c.save();
  c.clip(new Path2D('M90 263 Q112 197 205 186 Q250 173 356 174 Q460 172 503 184 Q588 190 619 254 L620 399 L512 416 L195 416 L90 398 Z'));
  c.drawImage(engine,0,0,720,480);c.restore();
  return [body,canvas.toDataURL('image/webp',.94)];
 },[jpeg('car'),jpeg('cutaway')]);
 for(const [i,name] of ['gt3rs','gt3rs-engine'].entries())fs.writeFileSync(dir+name+'.webp',Buffer.from(frames[i].split(',')[1],'base64'));
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
