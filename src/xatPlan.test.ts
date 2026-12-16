import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './merge.ts';
import { reconcile } from './reconcile.ts';
import { computeStreak, dayTasks, goalDone, goalsOf, xpTotal } from './logic.ts';
import { XAT_DAYS, XAT_GOALS, loadXatPlan } from './xatPlan.ts';
import type { AppState } from './types';

/** A CAT-era state like the real one: a mocks goal, a DI goal with logged work, a quant goal. */
function catState(): AppState {
  const s = emptyState();
  s.settings = { ...s.settings, setupDone: true, examDate: '2026-11-29', startDate: '2026-10-23', updatedAt: 1 };
  s.goals = [
    { id: 'g-mock', label: 'Mocks', unit: 'mocks', total: 20, section: 'ALL', xpPerUnit: 0, step: 1, order: 0, fromMocks: true, updatedAt: 1 },
    { id: 'g-di', label: 'DI sets', unit: 'sets', total: 50, section: 'DILR', xpPerUnit: 25, step: 1, order: 1, updatedAt: 1 },
    { id: 'g-q', label: 'Notion Quant Revision', unit: 'pages', total: 24, section: 'QA', xpPerUnit: 20, step: 1, order: 2, updatedAt: 1 }
  ];
  s.tasks = [{ id: 'old', scope: 'day', key: '2026-11-01', title: 'DI sets', goalId: 'g-di', section: 'DILR', target: 3, unit: 'sets', updatedAt: 1 }];
  s.entries = [{ id: 'e1', dateKey: '2026-11-01', goalId: 'g-di', taskId: 'old', amount: 3, ts: 1, updatedAt: 1 }];
  return reconcile(s, 1).state;
}

test('loading the XAT plan keeps CAT history and its XP', () => {
  const before = catState();
  const xpBefore = xpTotal(before);
  const after = reconcile(loadXatPlan(before, 10), 10).state;
  assert.equal(xpTotal(after), xpBefore, 'XP from CAT work is not revoked');
  assert.equal(goalDone(after, 'g-di'), 3, 'CAT progress stays');
  assert.ok(after.tasks.some(t => t.id === 'old' && !t.deleted), 'old tasks stay');
  assert.ok(after.goals.find(g => g.id === 'g-di')!.archived, 'CAT totals are archived, not deleted');
  assert.ok(!after.goals.some(g => g.deleted));
});

test('loading the XAT plan sets dates, totals and every planned day', () => {
  const s = loadXatPlan(catState(), 10);
  assert.equal(s.settings.examDate, '2027-01-03');
  assert.equal(s.settings.startDate, '2026-12-16');
  assert.deepEqual(s.settings.restDays, ['2026-12-18', '2026-12-19']);
  const active = goalsOf(s);
  assert.equal(active[0].label, 'XAT past papers');
  assert.equal(active[0].total, 5);
  assert.equal(active.length, 1 + XAT_GOALS.length);
  for (const [day, specs] of Object.entries(XAT_DAYS)) assert.equal(dayTasks(s, day).length, specs.length, day);
  assert.equal(dayTasks(s, '2026-12-18').length, 0);
  assert.equal(dayTasks(s, '2026-12-20').length, 4);
  // past papers feed the existing mocks total
  assert.equal(dayTasks(s, '2026-12-29')[0].goalId, 'g-mock');
});

test('plan totals add up to the daily goals that feed them', () => {
  const s = loadXatPlan(catState(), 10);
  for (const g of XAT_GOALS) {
    const sum = s.tasks.filter(t => t.goalId === g.id).reduce((a, t) => a + t.target, 0);
    assert.equal(sum, g.total, g.label);
  }
});

test('loading twice (or on two devices) does not duplicate', () => {
  const once = loadXatPlan(catState(), 10);
  const twice = loadXatPlan(once, 20);
  assert.equal(twice.tasks.length, once.tasks.length);
  assert.equal(twice.goals.length, once.goals.length);
});

test('a deleted planned goal is not brought back', () => {
  const once = loadXatPlan(catState(), 10);
  once.tasks = once.tasks.map(t => (t.id === 'xat:2026-12-20:di' ? { ...t, deleted: true, updatedAt: 11 } : t));
  const again = loadXatPlan(once, 20);
  assert.equal(again.tasks.find(t => t.id === 'xat:2026-12-20:di')!.deleted, true);
});

test('planned rest days do not break the streak', () => {
  const counted = new Set(['2026-12-16', '2026-12-17', '2026-12-20']);
  assert.equal(computeStreak(counted, '2026-12-20', 1, ['2026-12-18', '2026-12-19']).current, 3);
  // without them, two missed days in one week break it
  assert.equal(computeStreak(counted, '2026-12-20', 1, []).current, 1);
});
