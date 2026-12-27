import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const executablePath = process.env.STREETMAP_BROWSER ||
  (process.platform === 'win32' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : undefined);
const browser = await chromium.launch({
  executablePath, headless: true, args: ['--enable-webgl', '--use-angle=swiftshader']
});
const base = process.env.STREETMAP_URL || 'http://localhost:3000';
try {
  for (const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844}]) {
    const page = await browser.newPage({viewport, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status()+' '+r.url()); });
    for (const route of ['/places','/features','/about','/install','/privacy','/contact','/project']) {
      await page.goto(base+route);
      await page.locator('h1').waitFor();
      assert.equal(await page.locator('h1').count(),1);
      await page.locator('img').evaluateAll(images => images.forEach(img => {img.loading='eager';}));
      await page.waitForFunction(() => [...document.images].every(img => img.complete));
      assert.deepEqual(await page.locator('img').evaluateAll(images => images.filter(img => !img.naturalWidth).map(img=>img.src)),[]);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),true,route+' overflow');
    }
    await page.goto(base+'/');
    await page.locator('canvas').waitFor({timeout:90000});
    await page.locator('#rotation-toggle').click();
    await page.locator('#rotation-toggle').click();
    if(viewport.width<=700) await page.getByRole('button',{name:'Open navigation'}).click();
    await page.getByRole('navigation').getByRole('link',{name:'Places',exact:true}).click();
    await page.getByRole('heading',{name:'Every neighbourhood has its own story.'}).waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Passed',viewport.width+'px');
  }
} finally { await browser.close(); }
