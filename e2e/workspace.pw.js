import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const REQUEST = 'Build a website with 5 pages and a dark theme.';

async function start(page, text = REQUEST) {
  await page.getByLabel('Client request', { exact: true }).fill(text);
  await page.getByRole('button', { name: 'Analyze request' }).click();
  await expect(page.getByRole('region', { name: 'Summary' })).toBeVisible();
}

for (const width of [390, 1280]) test('complete brief workflow at ' + width + 'px', async ({ page }, testInfo) => {
  const errors = [];
  await page.setViewportSize({ width, height: 900 });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (text) => { window.copiedQuestions = text; },
    } });
  });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to client request' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Client request', { exact: true })).toBeFocused();
  await start(page);
  await expect(page.locator('#results')).toBeFocused();
  await expect(page.getByRole('rowheader')).toHaveCount(7);
  await expect(page.getByRole('row', { name: /Scope/ })).toContainText('5 pages');
  await page.getByRole('row', { name: /Scope/ }).getByRole('button', { name: 'Why?' }).click();
  await expect(page.locator('#why-scope')).toBeVisible();
  const screenshot = await page.screenshot();
  await testInfo.attach('workspace', { body: screenshot, contentType: 'image/png' });
  await page.screenshot({ path: `test-results/captures/results-${width}.png` });

  await page.getByRole('tab', { name: 'Scope' }).click();
  await page.getByRole('textbox', { name: 'Scope', exact: true }).fill('Five approved pages');
  await page.getByRole('checkbox', { name: 'Mark Scope as checked' }).check();
  await page.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: /^Questions/ })).toBeFocused();
  await page.getByRole('button', { name: 'Copy all' }).click();
  await expect(page.getByRole('status').getByText('Copied all questions.')).toBeVisible();
  const all = await page.evaluate(() => window.copiedQuestions);
  expect(all).toContain('Budget:');
  await page.getByRole('button', { name: 'Copy P1 only' }).click();
  const important = await page.evaluate(() => window.copiedQuestions);
  expect(important).toContain('Budget:');
  expect(important.length).toBeLessThan(all.length);
  const before = await page.getByRole('region', { name: 'Summary' }).innerText();
  await page.getByLabel('Client reply', { exact: true }).fill('Budget £1,250. Launch by 15 March. Actually 7 pages.');
  await page.getByRole('button', { name: 'Update from reply' }).click();
  await expect(page.getByText('Audit trail', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Summary' })).not.toHaveText(before);
  await page.getByRole('button', { name: /Undo:.*Budget/ }).click();
  await expect(page.getByRole('button', { name: /Redo:.*Budget/ })).toBeVisible();
  await page.getByRole('button', { name: /Redo:.*Budget/ }).click();

  const scopeInput = page.getByRole('textbox', { name: /^Scope/ });
  const scopeCheck = page.getByRole('checkbox', { name: 'Mark Scope as checked' });
  await page.getByRole('tab', { name: 'Scope' }).click();
  await expect(scopeInput).toHaveValue('7 pages');
  await expect(scopeCheck).not.toBeChecked();
  await page.getByRole('tab', { name: /^Questions/ }).click();
  await page.getByRole('button', { name: /Undo:.*Scope/ }).click();
  await page.getByRole('tab', { name: 'Scope' }).click();
  await expect(scopeInput).toHaveValue('Five approved pages');
  await expect(scopeCheck).toBeChecked();
  await page.getByRole('tab', { name: /^Brief/ }).click();
  for (const [label, name] of [['Download Markdown', 'briefready-brief.md'], ['Download text', 'briefready-brief.txt']]) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: label, exact: true }).click()]);
    expect(file.suggestedFilename()).toBe(name);
    const contents = await readFile(await file.path(), 'utf8');
    expect(contents).toContain('Five approved pages');
    expect(contents).toContain('£1,250');
    expect(contents).toContain('Reply 1');
  }
  const [clientBrief] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download client Markdown' }).click(),
  ]);
  expect(clientBrief.suggestedFilename()).toBe('briefready-client-brief.md');
  await page.evaluate(() => {
    window.print = () => { window.printed = Boolean(document.querySelector('#client-brief')); };
    URL.createObjectURL = () => { throw new Error('Browser rejected blob'); };
  });
  await page.getByRole('button', { name: 'Save as PDF' }).click();
  expect(await page.evaluate(() => window.printed)).toBe(true);
  await page.getByRole('button', { name: 'Download text', exact: true }).click();
  await expect(page.getByText(/Could not start the download/)).toBeVisible();
  await page.getByRole('tab', { name: 'Details' }).click();
  await expect(page.getByText('Two readings of the gaps')).toBeVisible();
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'Start new' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Start new' }).click();
  await expect(page.getByLabel('Client request', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Client request', { exact: true })).toBeFocused();
  expect(errors).toEqual([]);
});

test('judge journey: vague request, three replies, undo, exports and reset', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await start(page, 'Build a modern website quickly.');
  await expect(page.getByRole('rowheader')).toHaveCount(7);
  await page.getByRole('tab', { name: /^Questions/ }).click();
  await page.getByLabel('Client reply', { exact: true }).fill('Budget ₹50,000. Launch within six weeks. I need five pages and a contact form.');
  await page.getByRole('button', { name: 'Update from reply' }).click();
  await expect(page.getByText(/Budget: Missing → Confirmed/)).toBeVisible();
  await page.getByLabel('Client reply', { exact: true }).fill('Also add payments and an admin dashboard.');
  await page.getByRole('button', { name: 'Update from reply' }).click();
  await expect(page.getByText(/New scope: Online payments/)).toBeVisible();
  await expect(page.getByRole('tab', { name: /^Overview/ })).toBeVisible();
  await page.getByLabel('Client reply', { exact: true }).fill('Actually, the budget is ₹40,000. Payments can wait until phase two.');
  await page.getByRole('button', { name: 'Update from reply' }).click();
  await expect(page.getByText(/Budget changed from "Budget ₹50,000" to "budget is ₹40,000"/)).toBeVisible();
  await expect(page.getByText(/Possible future scope, not counted: Online payments/)).toBeVisible();
  const undoBudget = page.getByRole('button', { name: /Undo:.*Budget/ }).last();
  await undoBudget.click();
  await expect(page.getByRole('button', { name: /Redo:.*Budget/ })).toBeVisible();
  await page.getByRole('tab', { name: /^Brief/ }).click();
  await expect(page.getByText(/Online payments: "Payments"/)).toBeVisible();
  await page.screenshot({ path: 'test-results/captures/client-brief-1280.png' });
  for (const [label, filename] of [['Download Markdown', 'briefready-brief.md'], ['Download text', 'briefready-brief.txt']]) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: label, exact: true }).click()]);
    expect(file.suggestedFilename()).toBe(filename);
  }
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Start new' }).click();
  await expect(page.getByLabel('Client request', { exact: true })).toHaveValue('');
});

test('invalid input, single submission, replacement failure and clipboard failure', async ({ page }) => {
  let calls = 0;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('denied'); } } });
  });
  await page.route('**/api/extract', async (route) => {
    calls++;
    if (calls === 1) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      await route.abort('failed');
    } else if (calls === 2) {
      await route.fulfill({ status: 429, json: { error: 'Try again shortly.' } });
    } else {
      await route.fulfill({ status: 504, json: { error: 'Provider timed out.' } });
    }
  });
  await page.goto('/');
  const input = page.getByLabel('Client request', { exact: true });
  const submit = page.getByRole('button', { name: 'Analyze request' });
  await expect(submit).toBeDisabled();
  await input.fill('    ');
  await expect(submit).toBeDisabled();
  await input.fill('x'.repeat(4001));
  await expect(submit).toBeDisabled();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await input.fill(REQUEST + ' <example>');
  await submit.click();
  await expect(page.locator('example')).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'AI read was not available' })).toBeVisible();
  expect(calls).toBe(1);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Summary' })).toBeVisible();
  await page.getByRole('tab', { name: /^Questions/ }).click();
  await page.getByRole('button', { name: 'Copy all' }).click();
  await expect(page.getByText(/Copy was blocked/)).toBeVisible();
});

test('all work areas fit the responsive width matrix', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  const landing = await page.screenshot();
  await testInfo.attach('landing-320', { body: landing, contentType: 'image/png' });
  await page.screenshot({ path: 'test-results/captures/landing-320.png' });
  await start(page, 'Need a dark theme, 5 pages. ' + '超'.repeat(600));
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width === 768 ? 430 : 900 });
    for (const tab of [/^Overview/, /^Questions/, /^Brief/, /^Scope/, /^Evidence/, /^Feasibility/, /^Changes/, /^Details/]) {
      await page.getByRole('tab', { name: tab }).click();
      const overflow = await page.evaluate(() => [...document.querySelectorAll('body *')].map((el) => {
        const r = el.getBoundingClientRect();
        return { tag: el.tagName, id: el.id, className: typeof el.className === 'string' ? el.className : '', right: Math.round(r.right), width: Math.round(r.width), text: el.textContent?.trim().slice(0, 50) };
      }).filter((el) => el.right > innerWidth + 1).slice(0, 8));
      expect(await page.evaluate(() => document.documentElement.scrollWidth), JSON.stringify(overflow)).toBeLessThanOrEqual(width);
    }
  }
});

test('automatic AI analysis shows a Waiting state, then AI results, without a Refine step', async ({ page }) => {
  let release;
  await page.route('**/api/extract', async (route) => {
    await new Promise((resolve) => { release = resolve; });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [{ decision: 'budget', status: 'confirmed', quote: 'Budget ₹50,000' }] }),
    });
  });
  await page.goto('/');
  await page.getByLabel('Client request', { exact: true }).fill('Build an online store. Budget ₹50,000.');
  await page.getByRole('button', { name: 'Analyze request' }).click();
  await expect(page.getByRole('heading', { name: /Analysing request/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Summary' })).toHaveCount(0);
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await expect(page.getByText('Missing', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reading request…' })).toBeDisabled();
  release();
  await expect(page.getByRole('region', { name: 'Summary' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Read by AI' })).toBeVisible();
  await expect(page.getByRole('row', { name: /Budget/ })).toContainText('50,000');
  await expect(page.getByRole('button', { name: /Refine/i })).toHaveCount(0);
});

test('cancelling an analysis restores the editable request and ignores late responses', async ({ page }) => {
  const pending = [];
  await page.route('**/api/extract', (route) => { pending.push(route); });
  await page.goto('/');
  const input = page.getByLabel('Client request', { exact: true });
  await input.fill('First alpha request.');
  await page.getByRole('button', { name: 'Analyze request' }).click();
  await expect(page.getByRole('heading', { name: /Analysing request/ })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel analysis' }).click();
  await expect(input).toHaveValue('First alpha request.');
  await expect(input).not.toHaveAttribute('readonly');
  await expect(page.getByRole('region', { name: 'Summary' })).toHaveCount(0);
  await input.fill('Second beta request.');
  await page.getByRole('button', { name: 'Analyze request' }).click();
  await expect(page.getByRole('heading', { name: /Analysing request/ })).toBeVisible();
  await pending[1].fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [] }) });
  await expect(page.getByRole('region', { name: 'Summary' })).toBeVisible();
  await expect(page.locator('main > header')).not.toContainText('First alpha request');
  if (pending[0]) await pending[0].fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [{ decision: 'budget', status: 'confirmed', quote: 'First alpha request' }] }) }).catch(() => {});
  await expect(page.locator('#panel-overview')).not.toContainText('First alpha request');
});

test('conflict resolution separates certain scope additions from future ideas', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Build a portfolio website. Finish within two weeks.');
  await page.getByRole('tab', { name: /^Questions/ }).click();
  await page.getByLabel('Client reply', { exact: true }).fill('We can finish in six weeks. Maybe add a blog later, but add payment integration now.');
  await page.getByRole('button', { name: 'Update from reply' }).click();
  await expect(page.getByText('Reply 1 · Possible future scope, not counted: Blog')).toBeVisible();
  await expect(page.getByText('Reply 1 · New scope: Online payments')).toBeVisible();
  await page.getByRole('button', { name: /Use the new value:.*Deadline/ }).click();
  await expect(page.getByText(/Deadline changed from "within two weeks" to "in six weeks"/)).toBeVisible();
});
