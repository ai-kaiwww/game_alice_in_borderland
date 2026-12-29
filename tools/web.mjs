// Nối vào Chrome ẩn đang chạy (tools/cu/tools/browser.mjs), mở trang trong ngữ cảnh riêng và gom lỗi.
import puppeteer from 'puppeteer-core';
export const wait = (ms) => new Promise((f) => setTimeout(f, ms));
export async function open(url = 'http://127.0.0.1:5173/', vp = { width: 1600, height: 900, deviceScaleFactor: 1 }, sharp = true) {
  const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9333', defaultViewport: null }), c = await b.createBrowserContext(), page = await c.newPage(); await page.setViewport(vp); const errs = new Set();
  page.on('pageerror', (e) => errs.add((e.stack || e.message).slice(0, 900))); page.on('console', (m) => ['error', 'warn'].includes(m.type()) && errs.add(m.text().slice(0, 900))); await page.goto(url); await page.waitForFunction('window.app&&(app.last||app.dead)', { timeout: 60000, polling: 100 }); if (sharp) await page.waitForFunction('app.dead||app.skins.sharp', { timeout: 60000, polling: 100 });
  return { page, errs, ev: (s) => page.evaluate(s), report: () => console.log(errs.size ? '!! ' + [...errs].slice(0, 12).join('\n!! ') : 'không lỗi'), close: async () => { await c.close(); b.disconnect(); } };
}
