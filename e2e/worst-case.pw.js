import { test, expect } from '@playwright/test';

const MODES = ['demo', 'worst', 'empty', 'one', 'huge'];
const VIEWPORTS = [
  { width: 320, height: 600, name: 'mobile' },
  { width: 768, height: 900, name: 'tablet' },
  { width: 1280, height: 800, name: 'desktop' },
  { width: 1920, height: 1080, name: 'wide' },
];

const ZOOM_LEVELS = [1, 2]; // 100%, 200%

for (const mode of MODES) {
  for (const vp of VIEWPORTS) {
    for (const zoom of ZOOM_LEVELS) {
      test(`worst-case: mode=${mode} viewport=${vp.name} zoom=${zoom * 100}%`, async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (msg) => {
          if (msg.type() === 'error') errors.push(msg.text());
        });

        await page.setViewportSize({ width: vp.width, height: vp.height });
        if (zoom > 1) {
          await page.evaluate((z) => {
            document.body.style.transform = `scale(${1 / z})`;
            document.body.style.transformOrigin = 'top left';
            document.body.style.width = `${z * 100}%`;
            document.body.style.height = `${z * 100}%`;
          }, zoom);
        }

        await page.goto(`/demo.html?data=${mode}`, { waitUntil: 'networkidle' });

        // Check for horizontal overflow
        const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
        const viewportWidth = await page.evaluate(() => window.innerWidth);
        if (bodyWidth > viewportWidth + 10) { // Allow small tolerance
          console.log(`HORIZONTAL OVERFLOW: mode=${mode} viewport=${vp.name} bodyWidth=${bodyWidth} viewportWidth=${viewportWidth}`);
        }

        // Check for text clipping in key components
        const components = [
          'section[aria-labelledby="evidence-title"]', // AnnotatedRequest
          'section[aria-labelledby="decisions-title"]', // DecisionTable
          'section[aria-labelledby="questions-title"]', // QuestionList
          'section[aria-labelledby="reply-title"]', // ReplyLoop
          'section[aria-labelledby="brief-title"]', // ClientBrief
          'section[aria-labelledby="scope-title"]', // ScopePanel
          'section[aria-labelledby="details-title"]', // Details
        ];

        for (const selector of components) {
          const el = page.locator(selector).first();
          if (await el.isVisible({ timeout: 1000 }).catch(() => false)) {
            const box = await el.boundingBox();
            if (box && box.width > vp.width + 10) {
              console.log(`COMPONENT OVERFLOW: ${selector} mode=${mode} viewport=${vp.name} width=${box.width}`);
            }
          }
        }

        // Check tabs don't overflow
        const tablist = page.locator('[role="tablist"]').first();
        if (await tablist.isVisible({ timeout: 1000 }).catch(() => false)) {
          const box = await tablist.boundingBox();
          if (box && box.width > vp.width + 10) {
            console.log(`TAB OVERFLOW: mode=${mode} viewport=${vp.name} width=${box.width}`);
          }
        }

        // Check for missing alt text on images
        const images = await page.locator('img').all();
        for (const img of images) {
          const alt = await img.getAttribute('alt');
          if (!alt) {
            console.log(`MISSING ALT: mode=${mode} viewport=${vp.name}`);
          }
        }

        // Check for buttons with no accessible name
        const buttons = await page.locator('button').all();
        for (const btn of buttons) {
          const name = await btn.getAttribute('aria-label') || (await btn.textContent())?.trim();
          if (!name) {
            console.log(`BUTTON NO NAME: mode=${mode} viewport=${vp.name}`);
          }
        }

        // Take screenshot for visual comparison
        await page.screenshot({
          path: `screenshots/worst-case/${mode}-${vp.name}-${zoom}x.png`,
          fullPage: true,
          animations: 'disabled',
        });

        // Fail if there are console errors
        expect(errors).toEqual([]);
      });
    }
  }
}

// Test RTL
test('worst-case: RTL mode', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/demo.html?data=worst', { waitUntil: 'networkidle' });

  // Add RTL to body
  await page.evaluate(() => {
    document.body.dir = 'rtl';
  });

  // Check for horizontal overflow
  const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  if (bodyWidth > viewportWidth + 10) {
    console.log(`RTL HORIZONTAL OVERFLOW: bodyWidth=${bodyWidth} viewportWidth=${viewportWidth}`);
  }

  await page.screenshot({
    path: 'screenshots/worst-case/worst-rtl.png',
    fullPage: true,
    animations: 'disabled',
  });

  expect(errors).toEqual([]);
});

// Test dark mode
test('worst-case: dark mode', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/demo.html?data=worst', { waitUntil: 'networkidle' });

  // Add dark mode
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
  });

  await page.screenshot({
    path: 'screenshots/worst-case/worst-dark.png',
    fullPage: true,
    animations: 'disabled',
  });

  expect(errors).toEqual([]);
});