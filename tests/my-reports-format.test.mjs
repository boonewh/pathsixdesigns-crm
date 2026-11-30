import { test } from 'node:test';
import assert from 'node:assert/strict';
import { myReportQuery, myReportErrorMessage, lastSevenDays, activityRangeProblem, parseStaleDays,
  recordPath, statusLabel, interactionTypeLabel, directionLabel, valueNote } from '../src/lib/myReportsFormat.ts';

test('query adds user_id only when an admin names someone', () => {
  assert.equal(myReportQuery({ start_date: '2026-01-01', end_date: '2026-01-07', tz: 'America/Chicago', page: 2 }),
    'start_date=2026-01-01&end_date=2026-01-07&tz=America%2FChicago&page=2');
  assert.equal(myReportQuery({ tz: 'UTC', user_id: null }), 'tz=UTC');
  assert.equal(myReportQuery({ tz: 'UTC', stale_days: 30, user_id: 7 }), 'tz=UTC&stale_days=30&user_id=7');
});

test('400 and 403 become readable messages', () => {
  assert.match(myReportErrorMessage(400), /366 days/);
  assert.equal(myReportErrorMessage(403), 'You can only see your own reports.');
  assert.match(myReportErrorMessage(0), /retry/);
});

test('last 7 days includes today and crosses month ends', () => {
  assert.deepEqual(lastSevenDays(new Date(2026, 2, 3, 12)), { start: '2026-02-25', end: '2026-03-03' });
});

test('activity range needs both dates, in order, at most 366 days', () => {
  assert.match(activityRangeProblem('', '2026-01-07'), /start and end/);
  assert.match(activityRangeProblem('2026-01-08', '2026-01-07'), /on or before/);
  assert.equal(activityRangeProblem('2026-01-01', '2027-01-01'), null); // 366 days
  assert.match(activityRangeProblem('2026-01-01', '2027-01-02'), /366/);
});

test('stale days accepts whole numbers from 1 to 365', () => {
  assert.equal(parseStaleDays('14'), 14);
  assert.equal(parseStaleDays(' 365 '), 365);
  for (const bad of ['0', '366', '1.5', '', '-3', 'abc']) assert.equal(parseStaleDays(bad), null);
});

test('records link to their pages where a route exists', () => {
  assert.equal(recordPath('lead', 4), '/leads/4');
  assert.equal(recordPath('client', 5), '/clients/5');
  assert.equal(recordPath('project', 6), '/projects/6');
  assert.equal(recordPath('interaction', 7), null);
  assert.equal(recordPath('lead', null), null);
});

test('labels are plain English', () => {
  assert.equal(statusLabel('active'), 'Active (prospect)');
  assert.equal(statusLabel(null), 'None');
  assert.equal(interactionTypeLabel('not_recorded'), 'Type not recorded');
  assert.equal(directionLabel('converted', 'lead', 'Account'), 'Converted to account (counts as won)');
  assert.equal(directionLabel('marked_won', 'lead'), 'Marked won (counts only once converted)');
  assert.equal(directionLabel('lost', 'project'), 'Lost or cancelled');
  assert.equal(directionLabel('something', 'lead'), 'Other status change');
});

test('value note appears only when some outcomes now belong to someone else', () => {
  assert.equal(valueNote(3, 3, true), null);
  assert.equal(valueNote(3, 1, true), 'value shown for 1 still yours');
  assert.equal(valueNote(3, 1, false), 'value shown for 1 still theirs');
});
