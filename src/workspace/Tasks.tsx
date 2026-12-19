import { useState } from 'react'
import JalaliDatePicker from './JalaliDatePicker'
import type { FormEvent } from 'react'
import {
  CalendarDays,
  Check,
  Copy,
  ListTodo,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import { useWorkspace } from './context'
import type { TaskEditorInput } from './context'
import {
  dateKey,
  dateLabel,
  deadlineOrder,
  laneNames,
  lanes,
  moveTask,
  overdue,
  priorities,
  priorityNames,
  priorityWeight,
  record,
  shiftDate,
  taskSchema,
  taskStatus,
  timeLabel,
  titleFor,
} from './model'
import type { Lane, Priority, Task } from './model'
import {
  CheckTask,
  Dialog,
  Due,
  Empty,
  Heading,
  LaneBadge,
  PriorityBadge,
  TinyArrow,
} from './ui'

export function useTaskActions() {
  const { save, tr, confirm, titleForLanguage } = useTaskActionContext()
  const move = (task: Task, lane: Lane) =>
    save(
      (data) => {
        const current = data.tasks.find((item) => item.id === task.id)
        if (!current || current.lane === lane) return data
        const revised = {
          ...data,
          tasks: data.tasks.map((item) =>
            item.id === task.id ? moveTask(item, lane) : item,
          ),
        }
        return record(revised, lane === 'done' ? 'completed' : 'moved', current)
      },
      lane === 'done'
        ? tr('ÙˆØ¸ÛŒÙÙ‡ ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯.', 'Task completed.')
        : tr('ÙˆØ¶Ø¹ÛŒØª ÙˆØ¸ÛŒÙÙ‡ ØªØºÛŒÛŒØ± Ú©Ø±Ø¯.', 'Task status updated.'),
    )
  const remove = (ids: string[], after?: () => void) =>
    confirm({
      title:
        ids.length === 1
          ? tr('Ø­Ø°Ù ÙˆØ¸ÛŒÙÙ‡ØŸ', 'Delete task?')
          : tr('Ø­Ø°Ù ÙˆØ¸Ø§ÛŒÙ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ØŸ', 'Delete selected tasks?'),
      description: tr(
        'Ø§ÛŒÙ† Ú©Ø§Ø± Ø¯Ø§Ø¦Ù…ÛŒ Ø§Ø³Øª Ùˆ Ù‚Ø§Ø¨Ù„ Ø¨Ø§Ø²Ú¯Ø´Øª Ù†ÛŒØ³Øª.',
        'This action is permanent and cannot be undone.',
      ),
      action: async () => {
        const saved = await save(
          (data) => {
            const removed = data.tasks.filter((task) => ids.includes(task.id))
            const revised = {
              ...data,
              tasks: data.tasks.filter((task) => !ids.includes(task.id)),
              timer:
                data.timer?.taskId && ids.includes(data.timer.taskId)
                  ? { ...data.timer, taskId: null }
                  : data.timer,
            }
            return removed.reduce(
              (workspace, task) => record(workspace, 'deleted', task),
              revised,
            )
          },
          tr('ÙˆØ¸Ø§ÛŒÙ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ø­Ø°Ù Ø´Ø¯Ù†Ø¯.', 'Selected tasks deleted.'),
        )
        if (saved) after?.()
        return saved
      },
    })
  const duplicate = (task: Task) => {
    const suffix = tr(' (Ú©Ù¾ÛŒ)', ' (copy)')
    const copy = {
      ...task,
      id: crypto.randomUUID(),
      title: `${titleForLanguage(task).slice(0, 140 - suffix.length)}${suffix}`,
      exampleTitle: undefined,
      lane: 'todo' as const,
      completedAt: null,
      reminder: null,
      createdAt: new Date().toISOString(),
      subtasks: task.subtasks.map((item) => ({
        ...item,
        id: crypto.randomUUID(),
        done: false,
      })),
    }
    return save(
      (data) =>
        record({ ...data, tasks: [copy, ...data.tasks] }, 'created', copy),
      tr('Ù†Ø³Ø®Ù‡â€ŒØ§ÛŒ Ø§Ø² ÙˆØ¸ÛŒÙÙ‡ Ø³Ø§Ø®ØªÙ‡ Ø´Ø¯.', 'Task duplicated.'),
    )
  }
  return { move, remove, duplicate }
}

function useTaskActionContext() {
  const workspace = useWorkspace()
  return {
    ...workspace,
    titleForLanguage: (task: Task) => titleFor(task, workspace.lang),
  }
}

function localInput(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return `${dateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function TaskEditor({
  input,
  close,
}: {
  input: TaskEditorInput
  close: () => void
}) {
  const { data, lang, tr, saving, save } = useWorkspace()
  const { duplicate, remove } = useTaskActions()
  const { task, defaults } = input
  const [draft, setDraft] = useState<Task>(() => ({
    id: '',
    title: '',
    description: '',
    lane: 'todo',
    priority: 'medium',
    dueDate: null,
    dueTime: null,
    reminder: null,
    projectId: null,
    tags: [],
    subtasks: [],
    estimate: 0,
    createdAt: '',
    completedAt: null,
    ...defaults,
    ...task,
    ...(task ? { title: titleFor(task, lang) } : {}),
  }))
  const [tags, setTags] = useState(draft.tags.join(', '))
  const [reminder, setReminder] = useState(localInput(draft.reminder))
  const [subtask, setSubtask] = useState('')
  const [error, setError] = useState('')

  function update<Key extends keyof Task>(key: Key, value: Task[Key]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }
  function addSubtask() {
    if (!subtask.trim() || draft.subtasks.length >= 60) return
    update('subtasks', [
      ...draft.subtasks,
      { id: crypto.randomUUID(), title: subtask.trim(), done: false },
    ])
    setSubtask('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!draft.title.trim()) {
      setError(tr('Ø¹Ù†ÙˆØ§Ù† ÙˆØ¸ÛŒÙÙ‡ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.', 'Enter a task title.'))
      return
    }
    const tagList = [
      ...new Set(
        tags
          .split(/[,ØŒ]/)
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ]
    if (tagList.length > 12 || tagList.some((tag) => tag.length > 32)) {
      setError(
        tr(
          'Ø­Ø¯Ø§Ú©Ø«Ø± Û±Û² Ø¨Ø±Ú†Ø³Ø¨ Ø¨Ø§ Ø·ÙˆÙ„ Û³Û² Ù†ÙˆÛŒØ³Ù‡ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.',
          'Use up to 12 tags, each at most 32 characters.',
        ),
      )
      return
    }
    const now = new Date().toISOString()
    const reminderDate = reminder ? new Date(reminder) : null
    if (reminderDate && !Number.isFinite(reminderDate.valueOf())) {
      setError(tr('Ø²Ù…Ø§Ù† ÛŒØ§Ø¯Ø¢ÙˆØ±ÛŒ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.', 'Enter a valid reminder time.'))
      return
    }
    const initial = {
      ...draft,
      id: task?.id ?? crypto.randomUUID(),
      createdAt: task?.createdAt ?? now,
      tags: tagList,
      dueTime: draft.dueDate ? draft.dueTime : null,
      reminder: reminderDate?.toISOString() ?? null,
    }
    const unchangedTitle = task && draft.title.trim() === titleFor(task, lang)
    const item = moveTask(
      {
        ...initial,
        title: unchangedTitle ? task.title : draft.title.trim(),
        exampleTitle: unchangedTitle ? task.exampleTitle : undefined,
      },
      draft.lane,
    )
    if (!taskSchema.safeParse(item).success) {
      setError(
        tr(
          'ØªØ§Ø±ÛŒØ®ØŒ Ø²Ù…Ø§Ù† Ùˆ ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ ÙˆØ¸ÛŒÙÙ‡ Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯.',
          'Check the task fields, date, and time.',
        ),
      )
      return
    }
    const saved = await save(
      (workspace) => {
        const revised = {
          ...workspace,
          tasks: task
            ? workspace.tasks.map((existing) =>
                existing.id === task.id ? item : existing,
              )
            : [item, ...workspace.tasks],
        }
        if (!task) return record(revised, 'created', item)
        return task.lane === item.lane
          ? revised
          : record(revised, item.lane === 'done' ? 'completed' : 'moved', item)
      },
      task
        ? tr('ØªØºÛŒÛŒØ±Ø§Øª ÙˆØ¸ÛŒÙÙ‡ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯.', 'Task updated.')
        : tr('ÙˆØ¸ÛŒÙÙ‡ Ø³Ø§Ø®ØªÙ‡ Ø´Ø¯.', 'Task created.'),
    )
    if (saved) close()
  }

  return (
    <Dialog
      title={
        task ? tr('Ø¬Ø²Ø¦ÛŒØ§Øª ÙˆØ¸ÛŒÙÙ‡', 'Task details') : tr('ÙˆØ¸ÛŒÙÙ‡ Ø¬Ø¯ÛŒØ¯', 'New task')
      }
      drawer={!!task}
      onClose={() => {
        if (!saving) close()
      }}
      closeLabel={tr('Ø¨Ø³ØªÙ†', 'Close')}
    >
      <form onSubmit={submit} className="dialog-body editor-form">
        {task && (
          <div className="task-editor-meta">
            <LaneBadge lane={task.lane} lang={lang} />
            <span>
              {tr('Ø§ÛŒØ¬Ø§Ø¯', 'Created')}{' '}
              {dateLabel(dateKey(new Date(task.createdAt)), lang)} Â·{' '}
              {timeLabel(task.createdAt, lang)}
            </span>
            {task.completedAt && (
              <span>
                {tr('ØªÚ©Ù…ÛŒÙ„', 'Completed')}{' '}
                {dateLabel(dateKey(new Date(task.completedAt)), lang)}
              </span>
            )}
          </div>
        )}
        <label>
          {tr('Ø¹Ù†ÙˆØ§Ù† ÙˆØ¸ÛŒÙÙ‡', 'Task title')}
          <input
            autoFocus
            value={draft.title}
            onChange={(event) => update('title', event.target.value)}
            required
            maxLength={140}
            placeholder={tr(
              'Ú†Ù‡ Ú©Ø§Ø±ÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ù†Ø¬Ø§Ù… Ø¯Ø§Ø±ÛŒØ¯ØŸ',
              'What needs to get done?',
            )}
            dir="auto"
          />
        </label>
        <label>
          {tr('ØªÙˆØ¶ÛŒØ­Ø§Øª', 'Description')}
          <textarea
            value={draft.description}
            onChange={(event) => update('description', event.target.value)}
            maxLength={5000}
            rows={3}
            placeholder={tr('Ø¬Ø²Ø¦ÛŒØ§Øª ÛŒØ§ Ø²Ù…ÛŒÙ†Ù‡ Ú©Ø§Ø±â€¦', 'Add details or contextâ€¦')}
            dir="auto"
          />
        </label>
        <div className="fields">
          <label>
            {tr('Ø§ÙˆÙ„ÙˆÛŒØª', 'Priority')}
            <select
              value={draft.priority}
              onChange={(event) =>
                update('priority', event.target.value as Priority)
              }
            >
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {tr(...priorityNames[priority])}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr('Ù…Ø±Ø­Ù„Ù‡ Ø¨Ø±Ø¯', 'Board stage')}
            <select
              value={draft.lane}
              onChange={(event) => update('lane', event.target.value as Lane)}
            >
              {lanes.map((lane) => (
                <option key={lane} value={lane}>
                  {tr(...laneNames[lane])}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr('Ù¾Ø±ÙˆÚ˜Ù‡', 'Project')}
            <select
              value={draft.projectId ?? ''}
              onChange={(event) =>
                update('projectId', event.target.value || null)
              }
            >
              <option value="">{tr('Ø¨Ø¯ÙˆÙ† Ù¾Ø±ÙˆÚ˜Ù‡', 'No project')}</option>
              {data?.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {titleFor(project, lang)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr('Ø²Ù…Ø§Ù† ØªØ®Ù…ÛŒÙ†ÛŒ (Ø¯Ù‚ÛŒÙ‚Ù‡)', 'Estimate (minutes)')}
            <input
              dir="ltr"
              type="number"
              min="0"
              max="14400"
              value={draft.estimate || ''}
              onChange={(event) =>
                update('estimate', Number(event.target.value))
              }
              placeholder="0"
            />
          </label>
          <label>
            {tr('ØªØ§Ø±ÛŒØ® Ø³Ø±Ø±Ø³ÛŒØ¯', 'Due date')}
            <JalaliDatePicker value={draft.dueDate ?? ''} onChange={(value) => setDraft({ ...draft, dueDate: value || null, dueTime: value ? draft.dueTime : null })} />
          </label>
          <label>
            {tr('Ø³Ø§Ø¹Øª Ø³Ø±Ø±Ø³ÛŒØ¯', 'Due time')}
            <input
              dir="ltr"
              type="time"
              disabled={!draft.dueDate}
              value={draft.dueTime ?? ''}
              onChange={(event) =>
                update('dueTime', event.target.value || null)
              }
            />
          </label>
        </div>
        <label>
          {tr('ÛŒØ§Ø¯Ø¢ÙˆØ±ÛŒ Ø¯Ø± Ø¨Ø±Ù†Ø§Ù…Ù‡', 'In-app reminder')}
          <JalaliDatePicker value={reminder} withTime onChange={setReminder} />
          <small className="muted">
            {tr('Ù‡Ù†Ú¯Ø§Ù…ÛŒ Ú©Ù‡ Ù†Ú©Ø³ÙˆØ±Ø§ Ø¨Ø§Ø² Ø§Ø³Øª.', 'Shown when NEXORA is open.')}
          </small>
        </label>
        <label>
          {tr('Ø¨Ø±Ú†Ø³Ø¨â€ŒÙ‡Ø§', 'Tags')}
          <input
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder={tr('Ø·Ø±Ø§Ø­ÛŒØŒ Ø¨Ø±Ù†Ø§Ù…Ù‡â€ŒØ±ÛŒØ²ÛŒ', 'Design, Planning')}
            dir="auto"
            maxLength={410}
          />
        </label>
        <fieldset className="subtasks">
          <legend>{tr('Ø²ÛŒØ±ÙˆØ¸Ø§ÛŒÙ', 'Subtasks')}</legend>
          {draft.subtasks.map((item) => (
            <div className="subtask" key={item.id}>
              <input
                type="checkbox"
                aria-label={tr('ØªÚ©Ù…ÛŒÙ„ Ø²ÛŒØ±ÙˆØ¸ÛŒÙÙ‡', 'Complete subtask')}
                checked={item.done}
                onChange={(event) =>
                  update(
                    'subtasks',
                    draft.subtasks.map((entry) =>
                      entry.id === item.id
                        ? { ...entry, done: event.target.checked }
                        : entry,
                    ),
                  )
                }
              />
              <input
                aria-label={tr('Ø¹Ù†ÙˆØ§Ù† Ø²ÛŒØ±ÙˆØ¸ÛŒÙÙ‡', 'Subtask title')}
                dir="auto"
                required
                maxLength={140}
                value={item.title}
                onChange={(event) =>
                  update(
                    'subtasks',
                    draft.subtasks.map((entry) =>
                      entry.id === item.id
                        ? { ...entry, title: event.target.value }
                        : entry,
                    ),
                  )
                }
              />
              <button
                className="icon-btn"
                type="button"
                aria-label={tr('Ø­Ø°Ù Ø²ÛŒØ±ÙˆØ¸ÛŒÙÙ‡', 'Remove subtask')}
                onClick={() =>
                  update(
                    'subtasks',
                    draft.subtasks.filter((entry) => entry.id !== item.id),
                  )
                }
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          <div className="inline-fields">
            <input
              value={subtask}
              dir="auto"
              onChange={(event) => setSubtask(event.target.value)}
              placeholder={tr('Ø§ÙØ²ÙˆØ¯Ù† Ø²ÛŒØ±ÙˆØ¸ÛŒÙÙ‡â€¦', 'Add a subtaskâ€¦')}
              aria-label={tr('Ø²ÛŒØ±ÙˆØ¸ÛŒÙÙ‡ Ø¬Ø¯ÛŒØ¯', 'New subtask')}
              maxLength={140}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addSubtask()
                }
              }}
            />
            <button
              className="button secondary"
              type="button"
              onClick={addSubtask}
              disabled={!subtask.trim() || draft.subtasks.length >= 60}
            >
              <Plus size={16} />
              {tr('Ø§ÙØ²ÙˆØ¯Ù†', 'Add')}
            </button>
          </div>
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          {task && (
            <div className="editor-utilities">
              <button
                type="button"
                className="icon-btn"
                title={tr('ØªÚ©Ø«ÛŒØ±', 'Duplicate')}
                aria-label={tr('ØªÚ©Ø«ÛŒØ±', 'Duplicate')}
                disabled={saving}
                onClick={async () => {
                  if (await duplicate(task)) close()
                }}
              >
                <Copy size={16} />
              </button>
              <button
                type="button"
                className="icon-btn late"
                title={tr('Ø­Ø°Ù', 'Delete')}
                aria-label={tr('Ø­Ø°Ù', 'Delete')}
                disabled={saving}
                onClick={() => {
                  close()
                  remove([task.id])
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
          <button
            className="button secondary"
            type="button"
            disabled={saving}
            onClick={close}
          >
            {tr('Ø§Ù†ØµØ±Ø§Ù', 'Cancel')}
          </button>
          <button className="button primary" type="submit" disabled={saving}>
            <Check size={16} />
            {saving
              ? tr('Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡â€¦', 'Savingâ€¦')
              : task
                ? tr('Ø°Ø®ÛŒØ±Ù‡ ØªØºÛŒÛŒØ±Ø§Øª', 'Save changes')
                : tr('Ø³Ø§Ø®Øª ÙˆØ¸ÛŒÙÙ‡', 'Create task')}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function Tasks() {
  const { data, at, lang, tr, number, today, saving, save, openTask } =
    useWorkspace()
  const { move, remove } = useTaskActions()
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState('')
  const [status, setStatus] = useState('')
  const [project, setProject] = useState('')
  const [date, setDate] = useState('')
  const [sort, setSort] = useState('deadline')
  const [selected, setSelected] = useState<string[]>([])
  const projectNames = new Map(data?.projects.map((item) => [item.id, item]))
  const term = query.trim().toLowerCase()
  const results = (data?.tasks ?? [])
    .filter((task) => {
      const matchesDate =
        !date ||
        (date === 'today' && task.dueDate === today) ||
        (date === 'late' && overdue(task, at)) ||
        (date === 'week' &&
          task.dueDate &&
          task.dueDate >= today &&
          task.dueDate <= shiftDate(today, 6)) ||
        (date === 'none' && !task.dueDate)
      return (
        [task.title, task.exampleTitle, task.description, ...task.tags].some(
          (value) => value?.toLowerCase().includes(term),
        ) &&
        (!priority || task.priority === priority) &&
        (!status || taskStatus(task.lane) === status) &&
        (!project ||
          (project === 'none'
            ? !task.projectId
            : task.projectId === project)) &&
        matchesDate
      )
    })
    .sort((first, second) =>
      sort === 'deadline'
        ? deadlineOrder(first, second)
        : sort === 'priority'
          ? priorityWeight[second.priority] - priorityWeight[first.priority]
          : sort === 'title'
            ? titleFor(first, lang).localeCompare(titleFor(second, lang), lang)
            : second.createdAt.localeCompare(first.createdAt),
    )
  const selectedVisible = results
    .filter((task) => selected.includes(task.id))
    .map((task) => task.id)
  const all = !!results.length && selectedVisible.length === results.length
  const toggle = (id: string) =>
    setSelected((items) =>
      items.includes(id) ? items.filter((item) => item !== id) : [...items, id],
    )

  async function bulk(lane: Lane) {
    if (
      await save(
        (workspace) => {
          const changed = workspace.tasks.filter(
            (task) => selectedVisible.includes(task.id) && task.lane !== lane,
          )
          return changed.reduce(
            (current, task) =>
              record(current, lane === 'done' ? 'completed' : 'moved', task),
            {
              ...workspace,
              tasks: workspace.tasks.map((task) =>
                selectedVisible.includes(task.id) ? moveTask(task, lane) : task,
              ),
            },
          )
        },
        tr('ÙˆØ¸Ø§ÛŒÙ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø´Ø¯Ù†Ø¯.', 'Selected tasks updated.'),
      )
    )
      setSelected([])
  }

  return (
    <>
      <Heading
        title={tr('ÙˆØ¸Ø§ÛŒÙ Ù…Ù†', 'My tasks')}
        description={tr(
          'Ù‡Ù…Ù‡ Ú©Ø§Ø±Ù‡Ø§ØŒ Ø§Ø² Ø§ÙˆÙ„ÛŒÙ† Ø§ÛŒØ¯Ù‡ ØªØ§ Ø¢Ø®Ø±ÛŒÙ† ØªÛŒÚ©.',
          'Everything from the first idea to the final checkmark.',
        )}
        icon={ListTodo}
        action={
          <button
            className="button primary"
            onClick={() => openTask()}
            disabled={!data}
          >
            <Plus size={17} />
            {tr('ÙˆØ¸ÛŒÙÙ‡ Ø¬Ø¯ÛŒØ¯', 'New task')}
          </button>
        }
      />
      <section className="panel tasks-panel">
        <div className="filters">
          <label className="search-field">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tr('Ø¬Ø³ØªØ¬ÙˆÛŒ ÙˆØ¸Ø§ÛŒÙâ€¦', 'Search tasksâ€¦')}
              aria-label={tr('Ø¬Ø³ØªØ¬ÙˆÛŒ ÙˆØ¸Ø§ÛŒÙ', 'Search tasks')}
            />
          </label>
          <div className="select-filters">
            <SlidersHorizontal className="muted filter-icon" size={16} />
            <select
              aria-label={tr('Ø§ÙˆÙ„ÙˆÛŒØª', 'Priority')}
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              <option value="">{tr('Ù‡Ù…Ù‡ Ø§ÙˆÙ„ÙˆÛŒØªâ€ŒÙ‡Ø§', 'All priorities')}</option>
              {priorities.map((item) => (
                <option key={item} value={item}>
                  {tr(...priorityNames[item])}
                </option>
              ))}
            </select>
            <select
              aria-label={tr('ÙˆØ¶Ø¹ÛŒØª', 'Status')}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">{tr('Ù‡Ù…Ù‡ ÙˆØ¶Ø¹ÛŒØªâ€ŒÙ‡Ø§', 'All statuses')}</option>
              {(['todo', 'progress', 'done'] as const).map((item) => (
                <option key={item} value={item}>
                  {tr(...laneNames[item])}
                </option>
              ))}
            </select>
            <select
              aria-label={tr('Ù¾Ø±ÙˆÚ˜Ù‡', 'Project')}
              value={project}
              onChange={(event) => setProject(event.target.value)}
            >
              <option value="">{tr('Ù‡Ù…Ù‡ Ù¾Ø±ÙˆÚ˜Ù‡â€ŒÙ‡Ø§', 'All projects')}</option>
              <option value="none">{tr('Ø¨Ø¯ÙˆÙ† Ù¾Ø±ÙˆÚ˜Ù‡', 'No project')}</option>
              {data?.projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {titleFor(item, lang)}
                </option>
              ))}
            </select>
            <select
              aria-label={tr('ØªØ§Ø±ÛŒØ®', 'Date')}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            >
              <option value="">{tr('Ù‡Ù…Ù‡ ØªØ§Ø±ÛŒØ®â€ŒÙ‡Ø§', 'All dates')}</option>
              <option value="today">{tr('Ø§Ù…Ø±ÙˆØ²', 'Today')}</option>
              <option value="week">{tr('Ù‡ÙØª Ø±ÙˆØ² Ø¢ÛŒÙ†Ø¯Ù‡', 'Next 7 days')}</option>
              <option value="late">{tr('Ø¹Ù‚Ø¨â€ŒØ§ÙØªØ§Ø¯Ù‡', 'Overdue')}</option>
              <option value="none">{tr('Ø¨Ø¯ÙˆÙ† ØªØ§Ø±ÛŒØ®', 'Undated')}</option>
            </select>
            <select
              aria-label={tr('Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ', 'Sort by')}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="deadline">{tr('Ø³Ø±Ø±Ø³ÛŒØ¯', 'Due date')}</option>
              <option value="newest">{tr('ØªØ§Ø²Ù‡â€ŒØªØ±ÛŒÙ†', 'Newest')}</option>
              <option value="priority">{tr('Ø§ÙˆÙ„ÙˆÛŒØª', 'Priority')}</option>
              <option value="title">{tr('Ø¹Ù†ÙˆØ§Ù†', 'Title')}</option>
            </select>
          </div>
        </div>
        <div className="task-table-meta">
          <span>
            {number(results.length)} {tr('ÙˆØ¸ÛŒÙÙ‡', 'tasks')}
          </span>
          {selectedVisible.length > 0 && (
            <div className="bulk-actions">
              <strong>
                {number(selectedVisible.length)} {tr('Ø§Ù†ØªØ®Ø§Ø¨ Ø´Ø¯Ù‡', 'selected')}
              </strong>
              <button
                className="button quiet"
                disabled={saving}
                onClick={() => void bulk('done')}
              >
                <Check size={15} />
                {tr('ØªÚ©Ù…ÛŒÙ„', 'Complete')}
              </button>
              <button
                className="button quiet"
                disabled={saving}
                onClick={() => void bulk('todo')}
              >
                {tr('Ø¨Ø§Ø²Ú¯Ø´Ø§ÛŒÛŒ', 'Reopen')}
              </button>
              <button
                className="button quiet late"
                disabled={saving}
                onClick={() => remove(selectedVisible, () => setSelected([]))}
              >
                <Trash2 size={15} />
                {tr('Ø­Ø°Ù', 'Delete')}
              </button>
            </div>
          )}
        </div>
        {data && results.length ? (
          <div className="table-scroll">
            <table className="task-table">
              <thead>
                <tr>
                  <th scope="col">
                    <input
                      type="checkbox"
                      aria-label={tr(
                        'Ø§Ù†ØªØ®Ø§Ø¨ Ù‡Ù…Ù‡ ÙˆØ¸Ø§ÛŒÙ Ù‚Ø§Ø¨Ù„ Ù…Ø´Ø§Ù‡Ø¯Ù‡',
                        'Select all visible tasks',
                      )}
                      checked={all}
                      onChange={() =>
                        setSelected(all ? [] : results.map((item) => item.id))
                      }
                    />
                  </th>
                  <th scope="col">{tr('ÙˆØ¸ÛŒÙÙ‡', 'Task')}</th>
                  <th scope="col">{tr('ÙˆØ¶Ø¹ÛŒØª', 'Status')}</th>
                  <th scope="col">{tr('Ø§ÙˆÙ„ÙˆÛŒØª', 'Priority')}</th>
                  <th scope="col">{tr('Ù¾Ø±ÙˆÚ˜Ù‡', 'Project')}</th>
                  <th scope="col">
                    <CalendarDays size={14} /> {tr('Ø³Ø±Ø±Ø³ÛŒØ¯', 'Due date')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {results.map((task) => {
                  const item = task.projectId
                    ? projectNames.get(task.projectId)
                    : undefined
                  return (
                    <tr key={task.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.includes(task.id)}
                          aria-label={`${tr('Ø§Ù†ØªØ®Ø§Ø¨', 'Select')}: ${titleFor(task, lang)}`}
                          onChange={() => toggle(task.id)}
                        />
                      </td>
                      <td>
                        <div className="table-task">
                          <CheckTask
                            done={task.lane === 'done'}
                            label={
                              task.lane === 'done'
                                ? tr('Ø¨Ø§Ø²Ú¯Ø´Ø§ÛŒÛŒ ÙˆØ¸ÛŒÙÙ‡', 'Reopen task')
                                : tr('ØªÚ©Ù…ÛŒÙ„ ÙˆØ¸ÛŒÙÙ‡', 'Complete task')
                            }
                            onClick={() =>
                              void move(
                                task,
                                task.lane === 'done' ? 'todo' : 'done',
                              )
                            }
                          />
                          <button
                            className="task-title"
                            onClick={() => openTask({ task })}
                          >
                            {titleFor(task, lang)}
                            <TinyArrow />
                          </button>
                        </div>
                      </td>
                      <td>
                        <LaneBadge lane={taskStatus(task.lane)} lang={lang} />
                      </td>
                      <td>
                        <PriorityBadge priority={task.priority} lang={lang} />
                      </td>
                      <td>
                        {item ? (
                          <span className={`project-label ${item.color}`}>
                            <i />
                            {titleFor(item, lang)}
                          </span>
                        ) : (
                          <span className="muted">â€”</span>
                        )}
                      </td>
                      <td>
                        <Due task={task} lang={lang} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : data ? (
          <Empty
            title={tr('ÙˆØ¸ÛŒÙÙ‡â€ŒØ§ÛŒ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯', 'No matching tasks')}
            detail={tr(
              'ÙÛŒÙ„ØªØ±Ù‡Ø§ Ø±Ø§ ØªØºÛŒÛŒØ± Ø¯Ù‡ÛŒØ¯ ÛŒØ§ ÙˆØ¸ÛŒÙÙ‡ Ø¬Ø¯ÛŒØ¯ÛŒ Ø¨Ø³Ø§Ø²ÛŒØ¯.',
              'Adjust your filters or create a new task.',
            )}
            icon={ListTodo}
          />
        ) : (
          <div
            className="skeleton large"
            aria-label={tr('Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯ÛŒØ±ÛŒ', 'Loading')}
          />
        )}
      </section>
    </>
  )
}


