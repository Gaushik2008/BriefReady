import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

test('judge journey from evidence to restored client approval', async ({ page, browserName }) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(6000);
  await page.setViewportSize({width:1280,height:800});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const button = name => page.getByRole('button',{name,exact:true});
  const tab = name => page.getByRole('tab',{name}).click();
  const summary = pattern => page.locator('summary').filter({hasText:pattern});
  const projects = summary(/^Projects/);
  const history = summary(/^Version history/);
  async function capture(name, anchor) {
    await expect(anchor).toBeVisible();
    if (browserName !== 'chromium') return;
    await anchor.evaluate(el => window.scrollBy({top:el.getBoundingClientRect().top-8,behavior:'instant'}));
    await page.screenshot({path:'screenshots/round3/'+name+'.png',animations:'disabled'});
  }
  async function download(label) {
    const pending = page.waitForEvent('download');
    await button(label).click();
    return readFile(await (await pending).path(),'utf8');
  }
  async function reply(text) {
    await tab(/^Questions/);
    const input = page.getByLabel('Client reply',{exact:true});
    await input.fill(text);
    await button('Update from reply').click();
    await expect(input).toHaveValue('');
  }

  await page.goto('/');
  await page.getByLabel('Client request',{exact:true}).fill('Build a modern website quickly.');
  await button('Analyze request').click();
  await expect(page.getByRole('rowheader')).toHaveCount(7);
  await projects.click();
  await page.getByLabel('Project name').fill('Orchid Studio');
  await button('Save project').click();
  await expect(history).toContainText('· 1');
  await tab(/Changes/);
  await page.getByLabel(/^Status for/).first().selectOption('Deferred');
  await expect(summary(/Answered, deferred/)).toContainText('(1)');
  await reply('Budget ₹50,000. Launch within six weeks. I need five pages and a contact form.');
  await tab('Evidence');
  const budget = summary(/^Budget · confirmed · strong/i);
  await budget.click();
  await expect(page.locator('#panel-evidence mark:visible')).toContainText('50,000');
  await expect(page.locator('#panel-evidence')).toContainText('Client reply 1');
  await capture('evidence',page.getByRole('tablist'));

  await tab('Feasibility');
  await page.getByLabel('Currency').selectOption('INR');
  await page.getByLabel('Rate',{exact:true}).fill('900');
  await page.getByLabel('Approved by').fill('Demo reviewer');
  await button('Record approval').click();
  await expect(history).toContainText('· 2');
  await page.reload();
  await projects.click();
  await button('Resume').click();
  await tab('Feasibility');
  await expect(page.getByLabel('Rate',{exact:true})).toHaveValue('900');
  await reply('Also add payments and an admin dashboard.');
  await tab('Feasibility');
  await summary(/Online payments/).click();
  await expect(page.getByRole('checkbox',{name:/payment provider/i})).not.toBeChecked();
  const cards = page.locator('#panel-plan article');
  await expect(cards.first()).toContainText(/INR \d+–\d+/);
  await capture('feasibility',page.getByRole('tablist'));
  const reference = await cards.first().innerText();
  await page.getByLabel('Starting scope').selectOption('mvp');
  await page.getByLabel('Budget ceiling').fill('10000');
  await page.getByLabel('Working days available').fill('1');
  await expect(cards.last()).toContainText('Budget · Shortfall');
  await expect(cards.last()).toContainText('Timeline · Shortfall');
  expect(await cards.first().innerText()).toBe(reference);
  await capture('scenarios',cards.first());
  await page.getByLabel('Starting scope').selectOption('full');
  await page.getByLabel('Budget ceiling').clear();
  await page.getByLabel('Working days available').clear();
  await button('Save version').click();
  await expect(history).toContainText('· 3');
  await history.click();
  await expect(page.getByLabel('Compare version')).toHaveValue('2');
  await expect(page.getByLabel('Compare with')).toHaveValue('3');
  await expect(page.getByText(/· Changed/).first()).toBeVisible();
  await capture('history',history);
  await tab(/Changes/);
  await expect(page.locator('#panel-changes')).toContainText('Approved version 2 → Version 3');
  await capture('changes',page.getByRole('tablist'));
  const change = await download('Markdown');
  expect(change).toContain('Approved version 2');
  expect(change).toMatch(/payments/i);
  page.once('dialog', d => d.accept());
  await button('Restore v2').click();
  await expect(history).toContainText('· 4');
  const backup = await download('Export project');
  const {versions} = JSON.parse(backup);
  expect(versions).toHaveLength(4);
  expect(versions[3].restoredFrom).toBe(2);
  expect(versions[3].state).toEqual(versions[1].state);
  await page.reload();
  await projects.click();
  await page.locator('input[type=file]').setInputFiles({
    name:'Orchid.json',mimeType:'application/json',buffer:Buffer.from(backup)
  });
  await expect(button('Resume')).toHaveCount(2);
  await tab(/Changes/);
  await page.getByLabel('Document type').selectOption('Client approval');
  await capture('approval',page.getByRole('heading',{name:'Versioned documents'}));
  const approval = await download('Plain text');
  expect(approval).toContain('Orchid Studio · Version 4');
  expect(approval).toContain('Client approval');
  expect(approval).toContain('50,000');
  expect(approval).toContain('Pending review');
  expect(errors).toEqual([]);
});
