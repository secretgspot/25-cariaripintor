import { chromium } from 'playwright';

const OUT = 'C:/Users/PSS/AppData/Local/Temp/opencode';
const browser = await chromium.launch();

async function run({ name, width, height, dark = false, area = 140, paint = false }) {
	const context = await browser.newContext({
		viewport: { width, height },
		deviceScaleFactor: 1,
		colorScheme: dark ? 'dark' : 'light'
	});
	const page = await context.newPage();
	const log = [];
	page.on('console', (msg) => {
		if (msg.type() === 'error' || msg.type() === 'warning') log.push(`${msg.type()}: ${msg.text()}`);
	});
	page.on('pageerror', (err) => log.push(`pageerror: ${err.message}`));
	await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
	await page.waitForTimeout(2200);
	if (area !== 140) {
		await page.locator('input[type=range]').fill(String(area));
		await page.waitForTimeout(1800);
	}
	if (paint) {
		await page.locator('button.paint-toggle').click();
		await page.waitForTimeout(1600);
	}
	await page.locator('#section--home-hero').screenshot({ path: `${OUT}/${name}.png` });
	console.log(name, log.length ? log.slice(0, 6).join(' | ') : 'no console noise');
	await context.close();
}

await run({ name: 'd140', width: 1440, height: 900 });
await run({ name: 'd255', width: 1440, height: 900, area: 255 });
await run({ name: 'd378', width: 1440, height: 900, area: 378 });
await run({ name: 'd500', width: 1440, height: 900, area: 500 });
await run({ name: 'd255-dark', width: 1440, height: 900, area: 255, dark: true });
await run({ name: 'd140-painted', width: 1440, height: 900, area: 140, paint: true });
await run({ name: 'm140', width: 390, height: 844 });
await run({ name: 'm378-dark', width: 390, height: 844, area: 378, dark: true });

await browser.close();
