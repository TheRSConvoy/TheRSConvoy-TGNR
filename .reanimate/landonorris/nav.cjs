const {chromium} = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist']}); const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:4173/');
 await page.locator('[data-nav-ham]').click({timeout:60000,noWaitAfter:true});
 await page.locator('a[href="/on-track"]:visible').first().click({timeout:30000,noWaitAfter:true});
 await page.waitForURL('**/on-track',{timeout:15000});
 await page.waitForFunction(()=>document.title.includes('On-Track'));
 await page.mouse.wheel(0,1300); await page.waitForTimeout(1000);
 console.log('Menu opened On Track:',page.url(),await page.title(),'scroll position',await page.evaluate(()=>scrollY));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

