// QA harness: scrolls the page and captures frames + console errors.
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const outDir = process.argv[2] || '/tmp/shots';
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];

  async function run(name, viewport) {
    const page = await browser.newPage({ viewport });
    page.on('console', m => { if (m.type() === 'error') errors.push(`[${name}] ${m.text()}`); });
    page.on('pageerror', e => errors.push(`[${name}] PAGEERROR ${e.message}`));
    await page.goto('http://localhost:8130/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2200);

    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    const stops = [0, .09, .18, .27, .36, .45, .54, .63, .72, .81, .9, 1];
    for (let i = 0; i < stops.length; i++) {
      await page.evaluate(y => window.scrollTo(0, y), Math.round(stops[i] * (H - viewport.height)));
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${outDir}/${name}-${String(i).padStart(2, '0')}.png` });
    }
    // horizontal overflow check
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 1) errors.push(`[${name}] HORIZONTAL OVERFLOW: ${overflow}px`);
    await page.close();
  }

  await run('desk', { width: 1440, height: 900 });
  await run('mob', { width: 390, height: 844 });

  await browser.close();
  fs.writeFileSync(`${outDir}/errors.txt`, errors.join('\n') || 'CLEAN');
  console.log(errors.length ? errors.join('\n') : 'CLEAN — no console errors, no overflow');
})();
