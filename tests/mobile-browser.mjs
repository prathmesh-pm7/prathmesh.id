import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const sourceRoot=resolve('.');
const root=process.env.PUBLIC_BUILD==='1'?resolve(sourceRoot,'dist'):sourceRoot;
const config=JSON.parse(await readFile(resolve(sourceRoot,'vercel.json'),'utf8'));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.vcf':'text/vcard'};
const common=Object.fromEntries(config.headers.filter(x=>x.source!=='/sw.js').flatMap(x=>x.headers).map(({key,value})=>[key,value]));
const worker=Object.fromEntries(config.headers.filter(x=>x.source==='/(.*)'||x.source==='/sw.js').flatMap(x=>x.headers).map(({key,value})=>[key,value]));
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=resolve(root,pathname==='/'?'index.html':decodeURIComponent(pathname.slice(1)));
 if(!file.startsWith(root+'/')){res.writeHead(404).end();return;}
 try{
  const headers=pathname==='/sw.js'?worker:common;
  for(const [key,value] of Object.entries(headers))res.setHeader(key,value);
  res.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1366,height:900}]){
  const mobile=viewport.width<=390;
  const context=await browser.newContext({viewport,hasTouch:mobile,acceptDownloads:true});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&/Content Security Policy|violates the following/i.test(message.text()))errors.push(message.text())});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value)=>{window.copied=value;}}});
  });
  const response=await page.goto(base);
  assert.equal(response.status(),200);
  assert.match(response.headers()['content-security-policy'],/connect-src 'none'/);
  const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  const target=async(locator,label)=>{const box=await locator.boundingBox();assert(box, label+' invisible');assert(box.height>=44&&box.width>=44,label+' touch target '+JSON.stringify(box));return box;};
  assert(await noOverflow(),viewport.width+' overflow at initial load');
  const save=page.getByRole('link',{name:'Save contact'});
  assert.equal(await page.getByRole('heading',{level:1,name:'Prathmesh Masurkar'}).count(),1);
  // Visual split must preserve contact-first sequential keyboard navigation.
  await save.focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),'Portfolio');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'copy-card');
  await page.keyboard.press('Tab');
  assert.match(await page.evaluate(()=>document.activeElement.getAttribute('href')),/^mailto:/);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Copy email address');
  const focus=await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle);
  assert.notEqual(focus,'none');
  const bounds=await page.locator('.profile-card').boundingBox();
  assert(bounds.width<=viewport.width);

  await target(save,'Save contact');
  const [download]=await Promise.all([page.waitForEvent('download'),save.click()]);
  assert.match(download.suggestedFilename(),/\.vcf$/i);
  const path=await download.path();
  assert.match(await readFile(path,'utf8'),/BEGIN:VCARD/);
  const copy=page.getByRole('button',{name:'Copy card link'});
  await target(copy,'Copy link');
  await copy.click();
  await page.getByText('Card link copied.',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.copied),'https://prathmesh-id.vercel.app/');
  const emailCopy=page.getByRole('button',{name:'Copy email address'});
  await target(emailCopy,'Copy email');
  await emailCopy.click();assert.equal(await page.evaluate(()=>window.copied),'prathmeshmasurkar07@gmail.com');
  await page.getByRole('button',{name:'Copy phone number'}).click();assert.equal(await page.evaluate(()=>window.copied),'+919136473229');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));
  await emailCopy.click();assert.equal(await page.getByLabel('Copy contact detail').inputValue(),'prathmeshmasurkar07@gmail.com');
  await copy.click();
  assert.equal(await page.getByLabel('Card link').inputValue(),'https://prathmesh-id.vercel.app/');
  const qr=page.getByRole('link',{name:'Enlarge portfolio QR code'});
  assert.equal(await qr.getAttribute('href'),'portfolio-qr.png');
  await target(qr,'QR');
  for(const a of await page.locator('.contact-details a, .social-actions a').all())await target(a,'Contact action');
  const native=await context.newPage();
  await native.addInitScript(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async(value)=>{window.shared=value;}}));
  await native.goto(base);
  const share=native.getByRole('button',{name:'Share card',exact:true});
  await target(share,'Share card');
  await share.click();
  assert.equal(await native.evaluate(()=>window.shared?.url),'https://prathmesh-id.vercel.app/');
  assert(await native.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.getByText('Card available offline',{exact:true}).waitFor();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link',{name:'Save contact'}).waitFor();
  const [offlineDownload]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Save contact'}).click()]);
  assert.match(await readFile(await offlineDownload.path(),'utf8'),/BEGIN:VCARD/);
  assert(await page.locator('.qr-image img').evaluate(img=>img.complete&&img.naturalWidth>0));
  await context.setOffline(false);
  if(viewport.width===390){
    const days=process.env.REGRESSION_4Y==='1'?1461:2922;
     let networking=0, offline=0, share=0, qrIntent=0, resume=0;
     // Synthetic occasional networking, not visitor analytics or delivered messages.
     for(let day=0;day<days;day++){
       if(day%11===0){networking++;assert.equal(await save.getAttribute('href'),'prathmesh-masurkar.vcf');}
       if(day%37===0){offline++;assert.equal(await qr.getAttribute('href'),'portfolio-qr.png');}
       if(day%17===0){share++;assert.equal(await copy.count(),1);}
       if(day%23===0){qrIntent++;assert.equal(await qr.count(),1);}
       if(day%61===0){resume++;assert.equal(await page.locator('.card-actions').count(),1);}
     }
     console.log(JSON.stringify({days,networkingIntents:networking,offlineScenarioChecks:offline,shareIntents:share,qrIntents:qrIntent,returnVisitIntents:resume}));
  }
  assert(await noOverflow(),viewport.width+' overflow after actions');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Verified '+viewport.width+'px '+'contact download, copy fallback, QR and native share');
 }
}finally{if(browser)await browser.close();server.close();}
