import { useState } from 'react';
import { CheckSquare, Plus } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { TaskPopOutModal } from '@/components/TaskPopOutModal';
import type { KanbanStatus, TaskPriority, WorkspaceName } from '@/types/lichee';

const WORKSPACES: WorkspaceName[] = [
  'College',
  'ThirdEye',
  'Karmaveon Technologies',
  'Personal',
  'Other',
];

const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function TasksPage() {
  const { tasks, toggleTaskStatus, setTaskPriority, addTask } = useLicheeData();
  const [workspaceFilter, setWorkspaceFilter] = useState<WorkspaceName | 'All'>('All');
  const [viewMode, setViewMode] = useState<'checklist' | 'kanban'>('checklist');
  const [newTitle, setNewTitle] = useState('');
  const [newWorkspace, setNewWorkspace] = useState<WorkspaceName>('Personal');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [popOutTaskId, setPopOutTaskId] = useState<string | null>(null);

  const popOutTask = tasks.find((t) => t.id === popOutTaskId) ?? null;

  const filtered = (
    workspaceFilter === 'All' ? tasks : tasks.filter((t) => t.workspace === workspaceFilter)
  )
    .slice()
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask({
      workspace: newWorkspace,
      title: newTitle.trim(),
      kanban_status: 'todo',
      priority: newPriority,
      subtasks: [],
    });
    setNewTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Tasks &amp; Projects</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Workspaces for College, ThirdEye, Karmaveon Technologies, Personal &amp; Other
          </p>
        </div>
        <div className="flex gap-1 bg-[var(--bg-surface)] p-1 rounded-lg border border-[var(--border-subtle)]">
          {(['checklist', 'kanban'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-3 py-1 rounded-md text-xs capitalize cursor-pointer ${
                viewMode === m ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace Filter + Quick Add */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...WORKSPACES] as const).map((ws) => (
            <button
              key={ws}
              onClick={() => setWorkspaceFilter(ws)}
              className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                workspaceFilter === ws
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--text-muted)]/40'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {ws}
            </button>
          ))}
        </div>

        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
          <select
            value={newWorkspace}
            onChange={(e) => setNewWorkspace(e.target.value as WorkspaceName)}
            className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-xs"
          >
            {WORKSPACES.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
            className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-xs capitalize"
          >
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input
            type="text"
            placeholder="Add task..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-1.5 text-xs w-44 sm:w-56"
          />
          <Button type="submit" size="sm" variant="primary">
            <Plus className="w-3.5 h-3.5" />
            Add
          </Button>
        </form>
      </div>

      {viewMode === 'checklist' ? (
        <div className="lichee-card divide-y divide-[var(--border-subtle)]">
          {filtered.map((task) => (
            <div key={task.id} className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  onClick={() => toggleTaskStatus(task.id)}
                  className="cursor-pointer shrink-0"
                  aria-label={`Toggle ${task.title}`}
                >
                  <CheckSquare
                    className={`w-4 h-4 ${
                      task.kanban_status === 'completed'
                        ? 'text-[var(--accent-sage)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  />
                </button>
                <button
                  onClick={() => setPopOutTaskId(task.id)}
                  className={`text-sm truncate text-left cursor-pointer hover:text-[var(--accent-sage)] ${
                    task.kanban_status === 'completed' ? 'line-through text-[var(--text-muted)]' : ''
                  }`}
                >
                  {task.title}
                </button>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {task.deferred_by_migraine && <Badge tone="amber">Deferred</Badge>}
                <select
                  value={task.priority}
                  onChange={(e) => setTaskPriority(task.id, e.target.value as TaskPriority)}
                  className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md px-1.5 py-0.5 text-[11px] capitalize"
                  aria-label="Task priority"
                >
                  <option value="urgent">urgent</option>
                  <option value="high">high</option>
                  <option value="medium">medium</option>
                  <option value="low">low</option>
                </select>
                <Badge tone="neutral">{task.workspace}</Badge>
                <Badge tone={task.kanban_status === 'completed' ? 'sage' : 'neutral'}>
                  {task.kanban_status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['todo', 'in_progress', 'completed'] as KanbanStatus[]).map((col) => (
            <div key={col} className="lichee-card p-3 space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {col.replace('_', ' ')}
              </div>
              {filtered
                .filter((t) => t.kanban_status === col)
                .map((task) => (
                  <button
                    key={task.id}
                    onClick={() => toggleTaskStatus(task.id)}
                    className="lichee-elevated p-3 w-full text-left space-y-1.5 cursor-pointer hover:border-[var(--text-muted)]"
                  >
                    <div className="text-sm font-medium">{task.title}</div>
                    <div className="flex items-center gap-1.5">
                      <Badge tone="neutral">{task.workspace}</Badge>
                      {task.deferred_by_migraine && <Badge tone="amber">Deferred</Badge>}
                    </div>
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}

      <TaskPopOutModal task={popOutTask} onClose={() => setPopOutTaskId(null)} />
    </div>
  );
}
