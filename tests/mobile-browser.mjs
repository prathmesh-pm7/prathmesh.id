import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=resolve('.');
const config=JSON.parse(await readFile(resolve(root,'vercel.json'),'utf8'));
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
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));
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
  assert(await noOverflow(),viewport.width+' overflow after actions');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Verified '+viewport.width+'px '+'contact download, copy fallback, QR and native share');
 }
}finally{if(browser)await browser.close();server.close();}
