import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
console.log(await page.evaluate(() => {
	const d = document.querySelector('canvas.gl').__debug();
	return { env: d.env, shadow: d.shadow };
}));
await page.evaluate(() => document.querySelector('canvas.gl').__debug().shadowTest());
await page.waitForTimeout(400);
await page.locator('#section--home-hero').screenshot({ path: 'C:/Users/PSS/AppData/Local/Temp/opencode/shadowtest.png' });
await browser.close();
