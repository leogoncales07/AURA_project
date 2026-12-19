import test from 'node:test';
import assert from 'node:assert/strict';
import { activityWindows, dailyCopy } from '../../frontend/src/lib/daily.mjs';

test('adjacent 7 and 30 day windows count distinct days including today across year boundaries', () => {
  const today = '2026-01-03';
  const entries = [0,0,6,7,13,14,29,30,59,60,-1].map(offset => ({
    day:new Date(Date.parse(today) - offset * 86400000).toISOString().slice(0,10)
  }));
  assert.deepEqual(activityWindows(entries,today), [
    {days:7, current:2, previous:2},
    {days:30, current:6, previous:2},
  ]);
});

test('daily labels and all sleep periods are present in every language', () => {
  for (const language of ['pt','en','es','fr','de']) {
    const labels = dailyCopy(language);
    assert.deepEqual(Object.keys(labels), Object.keys(dailyCopy('pt')));
    assert.ok(Object.values(labels).every(value => value.trim()));
    assert.equal(labels.periods.split(',').length, 4);
  }
  assert.equal(dailyCopy('unknown'), dailyCopy('pt'));
});
