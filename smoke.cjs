const { chromium } = require('playwright');
const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  http = require('node:http');
const sample = require('./sample.json');
const server = http.createServer((req, res) => {
  const file = req.url === '/skyline/' ? 'dist/index.html' : 'dist/' + req.url.slice(9);
  if (!/^dist\/[a-zA-Z0-9_./-]+$/.test(file) || file.includes('..') || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('content-type', file.endsWith('.js') ? 'application/javascript' : 'text/html');
  res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    for (const width of [390, 1280, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.setDefaultTimeout(5500);
      let offline = true;
      await page.route('https://api.open-meteo.com/**', (r) => {
        if (offline) return r.abort();
        const value = structuredClone(sample);
        value.current.temperature_2m = r.request().url().includes('latitude=9.08') ? 16 : 30;
        return r.fulfill({ json: value, headers: { 'access-control-allow-origin': '*' } });
      });
      await page.goto('http://127.0.0.1:' + server.address().port + '/skyline/');
      const text = (x) => page.getByText(x, { exact: true }).first();
      await text('Retry').waitFor();
      await page.getByText(/Lagos example/).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      if (width === 390) await page.screenshot({ path: 'phone.png' });
      await text('Abuja').click();
      await page.getByText(/No saved forecast for Abuja/).waitFor();
      offline = false;
      await text('Retry').click();
      await text('16°').waitFor();
      await page.getByLabel('Switch to Fahrenheit').click();
      await text('61°').waitFor();
      await page
        .getByLabel(/WAT, .*rain/)
        .nth(3)
        .click();
      await text('Lagos').click();
      await text('86°').waitFor();
      offline = true;
      await text('Abuja').click();
      await page.getByText(/Connection failed.*Saved/).waitFor();
      await text('61°').waitFor();
      assert.deepEqual(errors, []);
      console.log(width, 'passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
