import { expect, it } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';

const scope = text => analyseFast(text).rows.find(row => row.id === 'scope');

it.each([
  'Let librarians assign books to readers and review returns',
  'Require login and a quarterly usage report',
  'Show open invoices on a dashboard and send overdue alerts',
  'Add a calendar for workshops and automated reminders',
  'Enable checkout and digital receipts',
])('keeps both requirements in the original quote for %s', request => {
  const text = 'For our city archive, the deliverable is a web app. ' + request + ', budget ₹30,000.';
  expect(scope(text)).toMatchObject({status:'confirmed',quote:request});
});

it.each([
  'Maybe add a calendar and reminders later.',
  'No calendar and reminders.',
  'If approved, show a dashboard and send alerts.',
  'For our city archive, the deliverable is a web app.',
])('does not confirm tentative, excluded or introductory text: %s', text => {
  expect(scope(text).status).not.toBe('confirmed');
});
