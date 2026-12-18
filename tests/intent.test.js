import {expect,it} from 'vitest';
import {analyse,analyseFast} from '../src/engine/analyse.js';
import {detectProjectType} from '../src/engine/projectTypes.js';
import {featureSpan} from '../src/engine/intent.js';

it.each([
  ['Create a portal with a calendar and reminders, budget ₹15,000.', 'calendar and reminders'],
  ['Build a website with a calendar and a map, but no booking.', 'calendar and a map'],
  ['Create a website with doctor profiles and an appointment enquiry form.', 'doctor profiles'],
  ['Make a mobile app that shows arrivals and saved routes.', 'saved routes'],
  ['Build a backend service that processes invoices and sends receipts.', 'processes invoices'],
  ['Create a game with a lap timer and vehicle selection.', 'lap timer'],
])('keeps stated features: %s', (text, feature) => {
  const row = analyseFast(text).rows.find(r => r.id === 'scope');
  expect(row.status).toBe('confirmed');
  expect(row.quote).toContain(feature);
  expect(text).toContain(row.quote);
});
it.each(['Maybe add a map and a calendar later.', 'Build an app for parents and students.',
  'A website with no reviews and no ratings.', 'A website with a clean and modern style.',
  'We will supply all text and images.', 'Optional features: reminders and alerts.', 'Build a mobile app with a blue and white theme.', 'A website with dark and light mode.'])('does not infer scope: %s', text => {
  expect(featureSpan(text)).toBeNull();
});
it('ignores abandoned ideas', () => {
  expect(detectProjectType('We considered an online shop, but abandoned that plan. Build a landing page.').id).toBe('landing');
});
it('keeps the active request even if the model repeats the discarded example', async () => {
  const text = 'The sample brief says "build a mobile app"; that is NOT our request. Build a website with schedules and venue maps.';
  const result = await analyse(text,{fetchImpl:async()=>Response.json({items:[{decision:'type',status:'confirmed',quote:'mobile app'}]})});
  expect(result.rows.find(x=>x.id==='type').quote).toBe('website');
  expect(result.statuses.scope).toBe('confirmed');
});

it.each([
  ['budget', 'Our confirmed budget is €1,750. No delivery date has been agreed'],
  ['deadline', 'No budget yet. Launch by 10 April 2027'],
])('isolates %s from adjacent negative evidence', async (decision, quote) => {
  const result = await analyse(quote, {fetchImpl: async () => Response.json({items:[
    {decision, quote, status:'confirmed'}, {decision:'type',quote:'unrelated',status:'confirmed'}
  ]})});
  expect(result.statuses[decision]).toBe('confirmed');
});

it.each(['No payment gateway.', 'We do not need online payments.', 'Build without login.'])('keeps negative AI scope out of deliverables: %s',async quote=>{
  const r=await analyse('Need a website. Maybe add login later. '+quote,{fetchImpl:async()=>Response.json({items:[
    {decision:'type',quote:'website',status:'confirmed'}, {decision:'scope',quote,status:'confirmed'}
  ]})});
  expect(r.statuses.scope).not.toBe('confirmed');
});
