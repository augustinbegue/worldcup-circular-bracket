import puppeteer, { type Browser, type Page } from 'puppeteer-core';

const CHROME_PATHS = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean) as string[];

// Derived at launch from the real browser UA with the Headless marker stripped,
// so client-hint headers stay consistent with the claimed version.
let ua: string | null = null;
export async function getUa(b: Browser): Promise<string> {
  if (!ua) ua = (await b.userAgent()).replace('HeadlessChrome', 'Chrome');
  return ua;
}

let browser: Browser | null = null;

async function findExecutable(): Promise<string> {
  for (const p of CHROME_PATHS) {
    if (await Bun.file(p).exists()) return p;
  }
  throw new Error(
    `No Chromium executable found. Set PUPPETEER_EXECUTABLE_PATH. Tried: ${CHROME_PATHS.join(', ')}`,
  );
}

export async function getBrowser(): Promise<Browser> {
  if (browser?.connected) return browser;
  browser = await puppeteer.launch({
    executablePath: await findExecutable(),
    headless: process.env.HEADLESS !== '0',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-blink-features=AutomationControlled',
      '--lang=en-US,en',
    ],
    defaultViewport: { width: 1920, height: 1080 },
  });
  return browser;
}

export async function preparePage(page: Page) {
  await page.setUserAgent(await getUa(await getBrowser()));
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    // @ts-expect-error page context
    if (!window.chrome) window.chrome = { runtime: {} };
  });
}

export async function closeBrowser() {
  if (browser) {
    await browser.close().catch(() => {});
    browser = null;
  }
}

async function closeBanners(page: Page) {
  await page
    .evaluate(() => {
      const btn = document.querySelector<HTMLButtonElement>('#onetrust-accept-btn-handler');
      btn?.click();
    })
    .catch(() => {});
}

/** Click the "show more matches" link until the full table is loaded. */
export async function loadFullTable(page: Page) {
  for (let i = 0; i < 20; i++) {
    const clicked = await page.evaluate(() => {
      const candidates = document.querySelectorAll<HTMLElement>(
        'a.event__more, a[class*="event__more"], [data-testid="wcl-section-footer"] button[data-testid="wcl-buttonLink"]',
      );
      let n = 0;
      for (const el of candidates) {
        if (el.offsetParent !== null && /show more/i.test(el.textContent ?? '')) {
          el.click();
          n++;
        }
      }
      return n;
    });
    if (!clicked) return;
    await new Promise((r) => setTimeout(r, 2000));
  }
}

export async function withPage<T>(url: string, fn: (page: Page) => Promise<T>): Promise<T> {
  const b = await getBrowser();
  const page = await b.newPage();
  try {
    await preparePage(page);
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60_000 });
    await closeBanners(page);
    // Match lists render asynchronously after network idle; wait for content.
    await page
      .waitForSelector(
        '.event__match, [class*="event__match"], [data-testid*="matchRow"], .draw__brackets, [class*="bracket"]',
        { timeout: 20_000 },
      )
      .catch(() => {});
    return await fn(page);
  } finally {
    await page.close().catch(() => {});
  }
}
