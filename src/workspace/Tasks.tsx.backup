import { useState } from 'react'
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
        ? tr('وظیفه تکمیل شد.', 'Task completed.')
        : tr('وضعیت وظیفه تغییر کرد.', 'Task status updated.'),
    )
  const remove = (ids: string[], after?: () => void) =>
    confirm({
      title:
        ids.length === 1
          ? tr('حذف وظیفه؟', 'Delete task?')
          : tr('حذف وظایف انتخاب‌شده؟', 'Delete selected tasks?'),
      description: tr(
        'این کار دائمی است و قابل بازگشت نیست.',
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
          tr('وظایف انتخاب‌شده حذف شدند.', 'Selected tasks deleted.'),
        )
        if (saved) after?.()
        return saved
      },
    })
  const duplicate = (task: Task) => {
    const suffix = tr(' (کپی)', ' (copy)')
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
      tr('نسخه‌ای از وظیفه ساخته شد.', 'Task duplicated.'),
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
      setError(tr('عنوان وظیفه را وارد کنید.', 'Enter a task title.'))
      return
    }
    const tagList = [
      ...new Set(
        tags
          .split(/[,،]/)
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ]
    if (tagList.length > 12 || tagList.some((tag) => tag.length > 32)) {
      setError(
        tr(
          'حداکثر ۱۲ برچسب با طول ۳۲ نویسه وارد کنید.',
          'Use up to 12 tags, each at most 32 characters.',
        ),
      )
      return
    }
    const now = new Date().toISOString()
    const reminderDate = reminder ? new Date(reminder) : null
    if (reminderDate && !Number.isFinite(reminderDate.valueOf())) {
      setError(tr('زمان یادآوری معتبر نیست.', 'Enter a valid reminder time.'))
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
          'تاریخ، زمان و فیلدهای وظیفه را بررسی کنید.',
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
        ? tr('تغییرات وظیفه ذخیره شد.', 'Task updated.')
        : tr('وظیفه ساخته شد.', 'Task created.'),
    )
    if (saved) close()
  }

  return (
    <Dialog
      title={
        task ? tr('جزئیات وظیفه', 'Task details') : tr('وظیفه جدید', 'New task')
      }
      drawer={!!task}
      onClose={() => {
        if (!saving) close()
      }}
      closeLabel={tr('بستن', 'Close')}
    >
      <form onSubmit={submit} className="dialog-body editor-form">
        {task && (
          <div className="task-editor-meta">
            <LaneBadge lane={task.lane} lang={lang} />
            <span>
              {tr('ایجاد', 'Created')}{' '}
              {dateLabel(dateKey(new Date(task.createdAt)), lang)} ·{' '}
              {timeLabel(task.createdAt, lang)}
            </span>
            {task.completedAt && (
              <span>
                {tr('تکمیل', 'Completed')}{' '}
                {dateLabel(dateKey(new Date(task.completedAt)), lang)}
              </span>
            )}
          </div>
        )}
        <label>
          {tr('عنوان وظیفه', 'Task title')}
          <input
            autoFocus
            value={draft.title}
            onChange={(event) => update('title', event.target.value)}
            required
            maxLength={140}
            placeholder={tr(
              'چه کاری برای انجام دارید؟',
              'What needs to get done?',
            )}
            dir="auto"
          />
        </label>
        <label>
          {tr('توضیحات', 'Description')}
          <textarea
            value={draft.description}
            onChange={(event) => update('description', event.target.value)}
            maxLength={5000}
            rows={3}
            placeholder={tr('جزئیات یا زمینه کار…', 'Add details or context…')}
            dir="auto"
          />
        </label>
        <div className="fields">
          <label>
            {tr('اولویت', 'Priority')}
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
            {tr('مرحله برد', 'Board stage')}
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
            {tr('پروژه', 'Project')}
            <select
              value={draft.projectId ?? ''}
              onChange={(event) =>
                update('projectId', event.target.value || null)
              }
            >
              <option value="">{tr('بدون پروژه', 'No project')}</option>
              {data?.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {titleFor(project, lang)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr('زمان تخمینی (دقیقه)', 'Estimate (minutes)')}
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
            {tr('تاریخ سررسید', 'Due date')}
            <input
              dir="ltr"
              type="date"
              value={draft.dueDate ?? ''}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  dueDate: event.target.value || null,
                  dueTime: event.target.value ? draft.dueTime : null,
                })
              }
            />
          </label>
          <label>
            {tr('ساعت سررسید', 'Due time')}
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
          {tr('یادآوری در برنامه', 'In-app reminder')}
          <input
            dir="ltr"
            type="datetime-local"
            value={reminder}
            onChange={(event) => setReminder(event.target.value)}
          />
          <small className="muted">
            {tr('هنگامی که نکسورا باز است.', 'Shown when NEXORA is open.')}
          </small>
        </label>
        <label>
          {tr('برچسب‌ها', 'Tags')}
          <input
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder={tr('طراحی، برنامه‌ریزی', 'Design, Planning')}
            dir="auto"
            maxLength={410}
          />
        </label>
        <fieldset className="subtasks">
          <legend>{tr('زیروظایف', 'Subtasks')}</legend>
          {draft.subtasks.map((item) => (
            <div className="subtask" key={item.id}>
              <input
                type="checkbox"
                aria-label={tr('تکمیل زیروظیفه', 'Complete subtask')}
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
                aria-label={tr('عنوان زیروظیفه', 'Subtask title')}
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
                aria-label={tr('حذف زیروظیفه', 'Remove subtask')}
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
              placeholder={tr('افزودن زیروظیفه…', 'Add a subtask…')}
              aria-label={tr('زیروظیفه جدید', 'New subtask')}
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
              {tr('افزودن', 'Add')}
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
                title={tr('تکثیر', 'Duplicate')}
                aria-label={tr('تکثیر', 'Duplicate')}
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
                title={tr('حذف', 'Delete')}
                aria-label={tr('حذف', 'Delete')}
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
            {tr('انصراف', 'Cancel')}
          </button>
          <button className="button primary" type="submit" disabled={saving}>
            <Check size={16} />
            {saving
              ? tr('در حال ذخیره…', 'Saving…')
              : task
                ? tr('ذخیره تغییرات', 'Save changes')
                : tr('ساخت وظیفه', 'Create task')}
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
        tr('وظایف انتخاب‌شده به‌روزرسانی شدند.', 'Selected tasks updated.'),
      )
    )
      setSelected([])
  }

  return (
    <>
      <Heading
        title={tr('وظایف من', 'My tasks')}
        description={tr(
          'همه کارها، از اولین ایده تا آخرین تیک.',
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
            {tr('وظیفه جدید', 'New task')}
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
              placeholder={tr('جستجوی وظایف…', 'Search tasks…')}
              aria-label={tr('جستجوی وظایف', 'Search tasks')}
            />
          </label>
          <div className="select-filters">
            <SlidersHorizontal className="muted filter-icon" size={16} />
            <select
              aria-label={tr('اولویت', 'Priority')}
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              <option value="">{tr('همه اولویت‌ها', 'All priorities')}</option>
              {priorities.map((item) => (
                <option key={item} value={item}>
                  {tr(...priorityNames[item])}
                </option>
              ))}
            </select>
            <select
              aria-label={tr('وضعیت', 'Status')}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">{tr('همه وضعیت‌ها', 'All statuses')}</option>
              {(['todo', 'progress', 'done'] as const).map((item) => (
                <option key={item} value={item}>
                  {tr(...laneNames[item])}
                </option>
              ))}
            </select>
            <select
              aria-label={tr('پروژه', 'Project')}
              value={project}
              onChange={(event) => setProject(event.target.value)}
            >
              <option value="">{tr('همه پروژه‌ها', 'All projects')}</option>
              <option value="none">{tr('بدون پروژه', 'No project')}</option>
              {data?.projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {titleFor(item, lang)}
                </option>
              ))}
            </select>
            <select
              aria-label={tr('تاریخ', 'Date')}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            >
              <option value="">{tr('همه تاریخ‌ها', 'All dates')}</option>
              <option value="today">{tr('امروز', 'Today')}</option>
              <option value="week">{tr('هفت روز آینده', 'Next 7 days')}</option>
              <option value="late">{tr('عقب‌افتاده', 'Overdue')}</option>
              <option value="none">{tr('بدون تاریخ', 'Undated')}</option>
            </select>
            <select
              aria-label={tr('مرتب‌سازی', 'Sort by')}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="deadline">{tr('سررسید', 'Due date')}</option>
              <option value="newest">{tr('تازه‌ترین', 'Newest')}</option>
              <option value="priority">{tr('اولویت', 'Priority')}</option>
              <option value="title">{tr('عنوان', 'Title')}</option>
            </select>
          </div>
        </div>
        <div className="task-table-meta">
          <span>
            {number(results.length)} {tr('وظیفه', 'tasks')}
          </span>
          {selectedVisible.length > 0 && (
            <div className="bulk-actions">
              <strong>
                {number(selectedVisible.length)} {tr('انتخاب شده', 'selected')}
              </strong>
              <button
                className="button quiet"
                disabled={saving}
                onClick={() => void bulk('done')}
              >
                <Check size={15} />
                {tr('تکمیل', 'Complete')}
              </button>
              <button
                className="button quiet"
                disabled={saving}
                onClick={() => void bulk('todo')}
              >
                {tr('بازگشایی', 'Reopen')}
              </button>
              <button
                className="button quiet late"
                disabled={saving}
                onClick={() => remove(selectedVisible, () => setSelected([]))}
              >
                <Trash2 size={15} />
                {tr('حذف', 'Delete')}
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
                        'انتخاب همه وظایف قابل مشاهده',
                        'Select all visible tasks',
                      )}
                      checked={all}
                      onChange={() =>
                        setSelected(all ? [] : results.map((item) => item.id))
                      }
                    />
                  </th>
                  <th scope="col">{tr('وظیفه', 'Task')}</th>
                  <th scope="col">{tr('وضعیت', 'Status')}</th>
                  <th scope="col">{tr('اولویت', 'Priority')}</th>
                  <th scope="col">{tr('پروژه', 'Project')}</th>
                  <th scope="col">
                    <CalendarDays size={14} /> {tr('سررسید', 'Due date')}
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
                          aria-label={`${tr('انتخاب', 'Select')}: ${titleFor(task, lang)}`}
                          onChange={() => toggle(task.id)}
                        />
                      </td>
                      <td>
                        <div className="table-task">
                          <CheckTask
                            done={task.lane === 'done'}
                            label={
                              task.lane === 'done'
                                ? tr('بازگشایی وظیفه', 'Reopen task')
                                : tr('تکمیل وظیفه', 'Complete task')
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
                          <span className="muted">—</span>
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
            title={tr('وظیفه‌ای پیدا نشد', 'No matching tasks')}
            detail={tr(
              'فیلترها را تغییر دهید یا وظیفه جدیدی بسازید.',
              'Adjust your filters or create a new task.',
            )}
            icon={ListTodo}
          />
        ) : (
          <div
            className="skeleton large"
            aria-label={tr('در حال بارگیری', 'Loading')}
          />
        )}
      </section>
    </>
  )
}
