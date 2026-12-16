import type { AppState, Goal, Section, Task } from './types';

/**
 * Akshay's XAT plan, 16 Dec 2026 → exam on 3 Jan 2027.
 * Loaded once with one tap. Every id is fixed, so loading on two devices (or twice) never duplicates anything,
 * and a goal or task deleted afterwards is not brought back.
 */
export const XAT_EXAM_DATE = '2027-01-03';
export const XAT_START = '2026-12-16';
export const XAT_REST_DAYS = ['2026-12-18', '2026-12-19'];
export const XAT_PAPERS_GOAL = 'xat:papers';

type GoalSpec = Omit<Goal, 'updatedAt' | 'order'>;

export const XAT_GOALS: GoalSpec[] = [
  { id: 'xat:geo', label: 'Geometry theory', unit: 'days', total: 6, section: 'QA', xpPerUnit: 40, step: 1, finishBefore: 11 },
  { id: 'xat:geo-q', label: 'Geometry questions', unit: 'hrs', total: 11.5, section: 'QA', xpPerUnit: 30, step: 0.5, finishBefore: 8 },
  { id: 'xat:arith', label: 'Arithmetic · 4 days + 2 revision', unit: 'days', total: 6, section: 'QA', xpPerUnit: 40, step: 1, finishBefore: 6 },
  { id: 'xat:modern', label: 'Modern Math', unit: 'days', total: 4, section: 'QA', xpPerUnit: 40, step: 1, finishBefore: 6 },
  { id: 'xat:di', label: 'DI sets', unit: 'sets', total: 10, section: 'QA', xpPerUnit: 25, step: 1, finishBefore: 10 },
  { id: 'xat:dm', label: 'Decision Making', unit: 'hrs', total: 4, section: 'DILR', xpPerUnit: 30, step: 1, finishBefore: 7 },
  { id: 'xat:eng', label: 'English', unit: 'hrs', total: 6, section: 'VARC', xpPerUnit: 30, step: 1, finishBefore: 6 }
];

interface TaskSpec {
  slug: string;
  title: string;
  goal: string | null;
  section: Section;
  target: number;
  unit: string;
}

const geo = (n: number): TaskSpec => ({ slug: 'geo', title: `Geometry theory · 1 hr (day ${n} of 6)`, goal: 'xat:geo', section: 'QA', target: 1, unit: 'day' });
const geoQ = (h: number): TaskSpec => ({ slug: 'geo-q', title: `Geometry questions · ${h} ${h === 1 ? 'hr' : 'hrs'}`, goal: 'xat:geo-q', section: 'QA', target: h, unit: 'hrs' });
const arith = (n: number, hrs?: number): TaskSpec => ({ slug: 'arith', title: `Arithmetic${hrs ? ` · ${hrs} hrs` : ''} (day ${n} of 4)`, goal: 'xat:arith', section: 'QA', target: 1, unit: 'day' });
const arithRev = (n: number): TaskSpec => ({ slug: 'arith', title: `Arithmetic revision (day ${n} of 2)`, goal: 'xat:arith', section: 'QA', target: 1, unit: 'day' });
const modern = (n: number): TaskSpec => ({ slug: 'modern', title: `Modern Math (day ${n} of 4)`, goal: 'xat:modern', section: 'QA', target: 1, unit: 'day' });
const di = (n = 2): TaskSpec => ({ slug: 'di', title: 'DI sets', goal: 'xat:di', section: 'QA', target: n, unit: 'sets' });
const dm = (h: number): TaskSpec => ({ slug: 'dm', title: `Decision Making · ${h} ${h === 1 ? 'hr' : 'hrs'}`, goal: 'xat:dm', section: 'DILR', target: h, unit: 'hrs' });
const eng = (h: number): TaskSpec => ({ slug: 'eng', title: `English · ${h} ${h === 1 ? 'hr' : 'hrs'}`, goal: 'xat:eng', section: 'VARC', target: h, unit: 'hrs' });
const paper: TaskSpec = { slug: 'paper', title: 'Attempt an XAT past paper', goal: XAT_PAPERS_GOAL, section: 'ALL', target: 1, unit: 'paper' };

export const XAT_DAYS: Record<string, TaskSpec[]> = {
  '2026-12-16': [
    geo(1),
    { slug: 'pyq-di', title: 'Finish the XAT past-paper DI sets', goal: null, section: 'QA', target: 1, unit: 'done' },
    { slug: 'pyq-eng', title: 'English: XAT past-paper questions', goal: null, section: 'VARC', target: 1, unit: 'done' }
  ],
  '2026-12-17': [geo(2), { slug: 'geo-rev', title: 'Revise geometry questions', goal: null, section: 'QA', target: 1, unit: 'done' }],
  '2026-12-20': [geo(3), geoQ(1), arith(1, 2), di()],
  '2026-12-21': [geo(4), geoQ(1), arith(2), di(), dm(1)],
  '2026-12-22': [geo(5), geoQ(1), arith(3), di(), eng(1)],
  '2026-12-23': [geo(6), geoQ(1), arith(4), di(), dm(1)],
  '2026-12-24': [geoQ(2.5), modern(1), di(), eng(1)],
  '2026-12-25': [geoQ(2.5), modern(2)],
  '2026-12-26': [geoQ(2.5), modern(3)],
  '2026-12-27': [dm(2), eng(2), arithRev(1)],
  '2026-12-28': [modern(4), eng(2), arithRev(2)],
  '2026-12-29': [paper],
  '2026-12-30': [paper],
  '2026-12-31': [paper],
  '2027-01-01': [paper],
  '2027-01-02': [paper]
};

export const xatPlanLoaded = (s: AppState) => !!s.settings.xatPlan;

/**
 * Switches the app to the XAT plan without losing anything:
 *  - exam date, start date and rest days are set for XAT
 *  - the mocks total becomes "XAT past papers" (5); other CAT totals are archived, so their progress and XP stay
 *  - the plan's totals and daily goals are added (only ones that don't exist yet)
 */
export function loadXatPlan(s: AppState, now = Date.now()): AppState {
  const existingGoal = new Set(s.goals.map(g => g.id));
  const existingTask = new Set(s.tasks.map(t => t.id));

  const mocksGoal = s.goals.find(g => !g.deleted && g.fromMocks);
  const papersId = mocksGoal?.id ?? XAT_PAPERS_GOAL;

  let order = 0;
  const goals: Goal[] = s.goals.map(g => {
    if (g.deleted) return g;
    if (g.id === mocksGoal?.id) return { ...g, label: 'XAT past papers', unit: 'papers', total: 5, finishBefore: 1, archived: false, order: order++, updatedAt: now };
    if (!g.id.startsWith('xat:') && !g.archived) return { ...g, archived: true, updatedAt: now };
    return g;
  });
  if (!mocksGoal && !existingGoal.has(XAT_PAPERS_GOAL))
    goals.push({ id: XAT_PAPERS_GOAL, label: 'XAT past papers', unit: 'papers', total: 5, section: 'ALL', xpPerUnit: 0, step: 1, fromMocks: true, finishBefore: 1, order: order++, updatedAt: now });
  for (const g of XAT_GOALS) if (!existingGoal.has(g.id)) goals.push({ ...g, order: order++, updatedAt: now });

  const tasks: Task[] = [...s.tasks];
  for (const [key, specs] of Object.entries(XAT_DAYS)) {
    for (const t of specs) {
      const id = `xat:${key}:${t.slug}`;
      if (existingTask.has(id)) continue;
      const goalId = t.goal === XAT_PAPERS_GOAL ? papersId : t.goal;
      tasks.push({ id, scope: 'day', key, title: t.title, goalId, section: t.section, target: t.target, unit: t.unit, updatedAt: now });
    }
  }

  return {
    ...s,
    goals,
    tasks,
    settings: {
      ...s.settings,
      examDate: XAT_EXAM_DATE,
      startDate: XAT_START,
      restDays: [...new Set([...(s.settings.restDays ?? []), ...XAT_REST_DAYS])],
      xatPlan: now,
      updatedAt: now
    }
  };
}
