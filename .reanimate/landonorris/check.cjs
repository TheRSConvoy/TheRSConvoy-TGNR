const {chromium} = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/playwright');
(async () => {
  const browser = await chromium.launch();
  for (const [path, width] of [['/',1440],['/on-track',1440],['/off-track',1440],['/calendar',1440],['/legal/privacy-policy',1440],['/legal/terms-conditions',1440],['/partnerships',1440],['/',390]]) {
    const page = await browser.newPage({viewport:{width,height:width===390?844:900}});
    const errors = new Set();
    page.on('pageerror',e=>errors.add(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.add(r.status()+' '+r.url())});
    page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED') errors.add(r.failure()?.errorText+' '+r.url())});
    await page.goto('http://127.0.0.1:4173'+path, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('.transition-w')?.style.visibility==='hidden',{},{timeout:14000}).catch(()=>{});
    console.log(JSON.stringify({path,width,errors:[...errors].slice(0,15),...await page.evaluate(()=>({title:document.title,shown:document.querySelector('.transition-w')?.style.visibility,loaded:window.loadingComplete,gl:!!window.landoGL}))}));
    await page.close();
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
