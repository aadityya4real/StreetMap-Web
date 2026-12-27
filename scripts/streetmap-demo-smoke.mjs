import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser=await chromium.launch({
  executablePath:process.env.STREETMAP_BROWSER||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined),
  headless:true,args:['--enable-webgl','--use-angle=swiftshader']
});
try {
  for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844}]){
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>requests.push(r.url()));
    await page.goto(process.env.STREETMAP_URL||'http://localhost:3000',{waitUntil:'domcontentloaded'});
    const demo=page.locator('.streetmap-demo');
    await demo.scrollIntoViewIfNeeded();
    await demo.locator('.leaflet-container').waitFor();
    assert.equal(await demo.locator('.leaflet-marker-icon').count(),6);
    await demo.getByLabel('Area').selectOption('Delhi');
    await demo.getByLabel('Category').selectOption('Shortcuts');
    assert.equal(await demo.locator('.leaflet-marker-icon').count(),2);
    await demo.locator('.demo-map-wrap').evaluate(el=>el.scrollIntoView({block:'center'}));
    await demo.locator('.leaflet-marker-icon').first().click();
    await demo.getByRole('button',{name:'Add private note'}).click();
    await demo.getByLabel('Note title').fill('Private test note');
    await demo.getByLabel('Description').fill('Only stored in this browser.');
    await demo.getByRole('button',{name:'Save privately'}).click();
    assert.equal(await demo.getByRole('status').filter({hasText:'Private note saved'}).count(),1);
    await page.reload({waitUntil:'domcontentloaded'});
    await demo.locator('.leaflet-container').waitFor();
    await demo.getByLabel('Area').selectOption('Delhi');
    await demo.locator('.demo-map-wrap').evaluate(el=>el.scrollIntoView({block:'center'}));
    await demo.locator('.leaflet-marker-icon').first().click();
    await demo.locator('summary').filter({hasText:'Private test note'}).click();
    await demo.getByRole('button',{name:'Delete private note'}).click();
    await demo.getByRole('button',{name:'Confirm delete'}).click();
    assert.equal(await demo.locator('summary').filter({hasText:'Private test note'}).count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.equal(requests.some(url=>url.includes('Private%20test%20note')||url.includes('Only%20stored')),false);
    assert.deepEqual(errors,[]);
    await page.close();console.log('Demo passed',viewport.width+'px');
  }
}finally{await browser.close();}
