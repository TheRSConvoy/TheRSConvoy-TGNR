const fs = require('node:fs');
const {chromium} = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist']});
 const dir='.reanimate/convoy-refinement/';
 for (const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('.transition-w').style.visibility==='hidden',null,{timeout:35000});
  if(width===1440){
   const log=await page.evaluate(async()=>{
    const nav=document.querySelector('[data-nav-theme]');
    const logo=document.querySelector('.convoy-monogram'),word=document.querySelector('.convoy-wordmark');
    const before=[getComputedStyle(logo).color,getComputedStyle(word).color],theme=nav.dataset.navTheme;
    const next=new Promise(resolve=>{
     const observer=new MutationObserver(()=>{if(nav.dataset.navTheme!==theme){observer.disconnect();resolve(true)}});
     observer.observe(nav,{attributes:true,attributeFilter:['data-nav-theme']});
     setTimeout(()=>{observer.disconnect();resolve(false)},3000);
    });
    const target=document.querySelectorAll('[data-nav-theme-target="light"]')[0];
    const dest=target.getBoundingClientRect().top+scrollY+80;
    if(window.lenis)window.lenis.scrollTo(dest,{immediate:true,force:true});else scrollTo(0,dest);
    const changed=await next,samples=[];
    for (const ms of [0,190,240,480]){
     await new Promise(resolve=>setTimeout(resolve,ms));
     samples.push([getComputedStyle(logo).color,getComputedStyle(word).color]);
    }
    return {changed,before,samples,scrollY};
   });
   console.log(JSON.stringify(log));
   await page.evaluate(()=>window.lenis?.scrollTo(0,{immediate:true,force:true})??scrollTo(0,0));
   await page.waitForTimeout(800);
   await page.mouse.move(450,530);await page.mouse.move(1000,530,{steps:20});
   await page.screenshot({path:dir+'cursor.png'});
  }else await page.screenshot({path:dir+'mobile.png'});
  console.log(width,'errors',errors);
  await page.close();
 }
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
