const { chromium }=require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/playwright');
(async()=>{
const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist']});
for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:width===1440?900:844}});
 p.on('pageerror',err=>console.log('error',err.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
 await p.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await p.screenshot({path:'.reanimate/convoy/load-'+width+'.png'});
 await p.waitForFunction(()=>document.querySelector('.transition-w').style.visibility==='hidden',null,{timeout:35000});
 await p.waitForTimeout(1400);
 await p.screenshot({path:'.reanimate/convoy/hero-'+width+'.png'});
 await p.mouse.move(width*.28,490);await p.mouse.move(width*.68,490,{steps:10});
 await p.screenshot({path:'.reanimate/convoy/hover-'+width+'.png'});
 console.log(width,await p.locator('.convoy-monogram').boundingBox(),await p.locator('.convoy-wordmark').boundingBox());
 if(width===1440){await p.locator('[data-nav-ham]').click();await p.locator('a[href="/on-track"]:visible').first().click();await p.waitForURL('**/on-track');await p.locator('.nav-brand-link').click();await p.waitForURL('**/');await p.waitForTimeout(1600);console.log('Menu round trip',p.url());}
 await p.close();
}
await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
