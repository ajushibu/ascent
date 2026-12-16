import type { Task } from '../types';
import { useStore } from '../store';
import { allGoalsOf, fmtNum, taskDone, taskProgress } from '../logic';
import { I } from './icons';
import { colorVar, sectionColor } from './ui';

export function TaskRow({ task, onEdit }: { task: Task; onEdit?: (t: Task) => void }) {
  const { state, logProgress, undoProgress } = useStore();
  const goal = allGoalsOf(state).find(g => g.id === task.goalId);
  const prog = taskProgress(state, task);
  const done = taskDone(state, task);
  const step = goal?.step ?? 1;
  const unitStep = task.target <= 1 ? 1 : step;
  const auto = !!goal?.fromMocks && task.scope === 'week'; // weekly mocks fill from logged mocks; a daily one can be ticked by hand

  return (
    <div className="task" style={colorVar(sectionColor(task.section))}>
      <button
        type="button"
        className={`check ${done ? 'done' : prog > 0 ? 'part' : ''}`}
        aria-label={done ? 'Undo' : 'Mark progress'}
        disabled={auto}
        onClick={() => { if (auto) return; if (done) undoProgress(task); else logProgress(task, unitStep); }}
      >
        <I.Check size={20} />
      </button>
      <button type="button" style={{ flex: 1, textAlign: 'left', minWidth: 0 }} onClick={() => onEdit?.(task)} aria-label={`Edit ${task.title}`}>
        <div className={`t ${done ? 'done' : ''}`}>{task.title}</div>
        <div className="s">
          {fmtNum(prog)} / {fmtNum(task.target)} {task.unit}
          {auto ? ' · fills when you log a mock' : goal?.fromMocks ? ' · log it on the Mocks tab too' : task.scope === 'week' && task.goalId ? ' · auto from daily work' : ''}
        </div>
      </button>
      {!auto && task.target > 1 && !done && (
        <button type="button" className="mini-btn" aria-label={`Add ${fmtNum(unitStep)}`} onClick={() => logProgress(task, unitStep)}><I.Plus size={20} /></button>
      )}
      {!auto && prog > 0 && task.target > 1 && (
        <button type="button" className="mini-btn plain" aria-label="Undo last" onClick={() => undoProgress(task)}><I.Undo size={20} /></button>
      )}
    </div>
  );
}
