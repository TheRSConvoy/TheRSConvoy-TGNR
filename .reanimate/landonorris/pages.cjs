const { chromium } = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/playwright');
const fs = require('fs');
(async()=>{
 const browser=await chromium.launch();
 const root='.reanimate/landonorris/pages';
 for(const path of ['/on-track','/off-track','/calendar','/legal/privacy-policy','/legal/terms-conditions','/partnerships']){
  for(const [name,host] of [['reference','https://landonorris.com'],['local','http://127.0.0.1:4173']]){
   const dir=root+'/'+path.slice(1).replace('/','-')+'/'+name;
   fs.mkdirSync(dir,{recursive:true});
   const page=await browser.newPage({viewport:{width:1280,height:800}});
   await page.goto(host+path,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('.transition-w')?.style.visibility==='hidden',null,{timeout:20000}).catch(()=>{});
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForTimeout(1200); await page.screenshot({path:dir+'/0000.png',timeout:15000});
   console.log(path,name); await page.close();
  }
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
