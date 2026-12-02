import { useState } from 'react';
import { X, Check, Plus, CheckSquare } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { LicheeTask, TaskPriority, WorkspaceName } from '@/types/lichee';

const WORKSPACES: WorkspaceName[] = [
  'College',
  'ThirdEye',
  'Karmaveon Technologies',
  'Personal',
  'Other',
];

export function TaskPopOutModal({
  task,
  onClose,
}: {
  task: LicheeTask | null;
  onClose: () => void;
}) {
  const { updateTask, completeTask } = useLicheeData();
  const [newSubtask, setNewSubtask] = useState('');

  if (!task) return null;

  const toggleSubtask = (subId: string) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
    });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: `st-${Date.now()}`, title: newSubtask.trim(), done: false },
      ],
    });
    setNewSubtask('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <div
        className="lichee-card w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{task.workspace}</Badge>
            <Badge tone={task.kanban_status === 'completed' ? 'sage' : 'amber'}>
              {task.kanban_status.replace('_', ' ')}
            </Badge>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close task pop-out"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          type="text"
          value={task.title}
          onChange={(e) => updateTask(task.id, { title: e.target.value })}
          className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-base font-semibold"
        />

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Priority</span>
            <select
              value={task.priority}
              onChange={(e) => updateTask(task.id, { priority: e.target.value as TaskPriority })}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 capitalize"
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Workspace</span>
            <select
              value={task.workspace}
              onChange={(e) => updateTask(task.id, { workspace: e.target.value as WorkspaceName })}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5"
            >
              {WORKSPACES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="text-[var(--text-secondary)]">Task Notes / Description</span>
          <textarea
            rows={3}
            placeholder="Add details, links, or notes for this task..."
            value={task.description ?? ''}
            onChange={(e) => updateTask(task.id, { description: e.target.value })}
            className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs"
          />
        </label>

        {/* Subtasks */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--text-secondary)]">Subtasks</div>
          <div className="space-y-1.5">
            {task.subtasks.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => toggleSubtask(st.id)}
                className="lichee-elevated w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs cursor-pointer"
              >
                <CheckSquare
                  className={`w-3.5 h-3.5 shrink-0 ${
                    st.done ? 'text-[var(--accent-sage)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span className={st.done ? 'line-through text-[var(--text-muted)]' : ''}>
                  {st.title}
                </span>
              </button>
            ))}
          </div>
          <form onSubmit={handleAddSubtask} className="flex gap-2">
            <input
              type="text"
              placeholder="Add subtask..."
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              className="flex-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs"
            />
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="w-3.5 h-3.5" />
              Add
            </Button>
          </form>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
          {task.kanban_status !== 'completed' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                completeTask(task.id);
                onClose();
              }}
            >
              <Check className="w-3.5 h-3.5" />
              Mark Done
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
