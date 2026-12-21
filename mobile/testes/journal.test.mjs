import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { durationLabel, formatClockInput, moodWeek } from '../lib/journal.mjs';

test('mood week respects local calendar days, newest first and missing observations', () => {
    const rows = [
        { log_date:'2026-01-03', mood_score:9 },
        { log_date:'2026-01-03', mood_score:2 },
        { log_date:'2026-01-02', mood_score:null },
        { log_date:'2025-12-29', mood_score:6 },
        { log_date:'2025-12-27', mood_score:10 }
    ];
    const week = moodWeek(rows, new Date(2026,0,3));
    assert.deepEqual(week.map(day => day.value), [null,6,null,null,null,null,9]);
    assert.equal(week[0].key,'2025-12-28');
});
test('duration labels handle decimal hours and empty values', () => {
    assert.equal(durationLabel(7.5),'7 h 30 min');
    assert.equal(durationLabel(8),'8 h');
    assert.equal(durationLabel(null),'');
});
test('sleep clock supports number pads, paste and backspace', () => {
    assert.equal(formatClockInput('2330'),'23:30');
    assert.equal(formatClockInput('07:05'),'07:05');
    assert.equal(formatClockInput('07','07:'),'07');
});
test('the five locales cover every breathing phase and journal option', () => {
    let keys;
    for(const lang of ['pt','en','es','de','fr']){
        const dict=JSON.parse(readFileSync(new URL('../i18n/'+lang+'.json',import.meta.url)));
        for(const phase of ['inhale','hold','exhale','rest']) assert.ok(dict.meditations[phase]);
        keys ??= Object.keys(dict.journal);
        assert.deepEqual(Object.keys(dict.journal),keys);
    }
});
