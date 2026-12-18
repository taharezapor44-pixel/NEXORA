import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarRange,
  Download,
  FolderOpen,
  Globe2,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings2,
  Timer,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useWorkspace } from './context'
import { colors, dateKey, dateLabel, metrics, record, titleFor } from './model'
import type { Color, Language, Note, Project, Workspace } from './model'
import {
  Dialog,
  Due,
  Empty,
  Heading,
  IconTile,
  LaneBadge,
  Panel,
  Progress,
} from './ui'

export function Projects() {
  const { data, saving, lang, tr, number, openTask, save, confirm } =
    useWorkspace()
  const [draft, setDraft] = useState<Project | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [projectError, setProjectError] = useState('')
  const current = data?.projects.find((project) => project.id === selected)
  const todayLabel = tr('پروژه جدید', 'New project')

  function open(project?: Project) {
    setProjectError('')
    setDraft(
      project
        ? { ...project, title: titleFor(project, lang) }
        : {
            id: '',
            title: '',
            description: '',
            color: 'violet',
            createdAt: '',
          },
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    const title = draft.title.trim()
    if (!title) {
      setProjectError(tr('نام پروژه را وارد کنید.', 'Enter a project name.'))
      return
    }
    const original = data?.projects.find((item) => item.id === draft.id)
    const unchanged = original && titleFor(original, lang) === title
    const revised = {
      ...draft,
      title: unchanged ? original.title : title,
      exampleTitle: unchanged ? original.exampleTitle : undefined,
      id: draft.id || crypto.randomUUID(),
      createdAt: draft.createdAt || new Date().toISOString(),
    }
    if (
      await save(
        (workspace) =>
          record(
            {
              ...workspace,
              projects: draft.id
                ? workspace.projects.map((item) =>
                    item.id === draft.id ? revised : item,
                  )
                : [...workspace.projects, revised],
            },
            'project',
            revised,
          ),
        tr('پروژه ذخیره شد.', 'Project saved.'),
      )
    )
      setDraft(null)
  }

  function remove(project: Project) {
    confirm({
      title: tr('حذف پروژه؟', 'Delete project?'),
      description: tr(
        'وظایف باقی می‌مانند، اما دیگر به این پروژه متصل نخواهند بود.',
        'Tasks will be kept and unassigned from this project.',
      ),
      action: () =>
        save(
          (workspace) => ({
            ...workspace,
            projects: workspace.projects.filter(
              (item) => item.id !== project.id,
            ),
            tasks: workspace.tasks.map((task) =>
              task.projectId === project.id
                ? { ...task, projectId: null }
                : task,
            ),
          }),
          tr('پروژه حذف شد.', 'Project deleted.'),
        ),
    })
  }

  return (
    <>
      <Heading
        title={tr('پروژه‌ها', 'Projects')}
        description={tr(
          'کارهای مرتبط را کنار هم ببینید و پیشرفت هر پروژه را دنبال کنید.',
          'Group related tasks and track each project’s progress.',
        )}
        icon={FolderOpen}
        action={
          <button
            className="button primary"
            onClick={() => open()}
            disabled={!data}
          >
            <Plus size={17} />
            {todayLabel}
          </button>
        }
      />
      {!data ? (
        <div className="skeleton large" />
      ) : data.projects.length ? (
        <div className="project-grid">
          {data.projects.map((project) => {
            const stats = metrics(
              data.tasks.filter((task) => task.projectId === project.id),
            )
            return (
              <article
                className={`panel project-card ${selected === project.id ? 'project-selected' : ''}`}
                key={project.id}
              >
                <header>
                  <IconTile tone={project.color} icon={FolderOpen} />
                  <div>
                    <button
                      className="icon-btn"
                      onClick={() => open(project)}
                      aria-label={tr('ویرایش پروژه', 'Edit project')}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => remove(project)}
                      aria-label={tr('حذف پروژه', 'Delete project')}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </header>
                <button
                  className="project-card-title"
                  onClick={() =>
                    setSelected(selected === project.id ? null : project.id)
                  }
                  aria-pressed={selected === project.id}
                >
                  {titleFor(project, lang)}
                </button>
                <p>
                  {project.description ||
                    tr(
                      'پیشرفت بر اساس وظایف این پروژه',
                      'Progress based on tasks in this project',
                    )}
                </p>
                <div className="project-card-meta">
                  <span>
                    {number(stats.done)} / {number(stats.total)}{' '}
                    {tr('وظیفه', 'tasks')}
                  </span>
                  <strong>
                    {number(stats.rate)}
                    {tr('٪', '%')}
                  </strong>
                </div>
                <Progress value={stats.rate} tone={project.color} />
              </article>
            )
          })}
        </div>
      ) : (
        <section className="panel">
          <Empty
            icon={FolderOpen}
            title={tr('اولین پروژه را بسازید', 'Create your first project')}
            action={
              <button className="button primary" onClick={() => open()}>
                <Plus size={16} />
                {todayLabel}
              </button>
            }
          />
        </section>
      )}
      {current && (
        <Panel
          title={titleFor(current, lang)}
          icon={FolderOpen}
          action={
            <button
              className="button secondary"
              onClick={() => openTask({ defaults: { projectId: current.id } })}
            >
              <Plus size={16} />
              {tr('افزودن وظیفه', 'Add task')}
            </button>
          }
        >
          {data?.tasks
            .filter((task) => task.projectId === current.id)
            .map((task) => (
              <button
                key={task.id}
                className="result-row"
                onClick={() => openTask({ task })}
              >
                <span>{titleFor(task, lang)}</span>
                <LaneBadge lane={task.lane} lang={lang} />
                <Due task={task} lang={lang} />
              </button>
            ))}
          {!data?.tasks.some((task) => task.projectId === current.id) && (
            <Empty
              title={tr(
                'هنوز وظیفه‌ای در این پروژه نیست',
                'No tasks in this project yet',
              )}
            />
          )}
        </Panel>
      )}
      {draft && (
        <Dialog
          title={draft.id ? tr('ویرایش پروژه', 'Edit project') : todayLabel}
          onClose={() => {
            if (!saving) setDraft(null)
          }}
          closeLabel={tr('بستن', 'Close')}
        >
          <form className="dialog-body editor-form" onSubmit={submit}>
            <label>
              {tr('نام پروژه', 'Project name')}
              <input
                autoFocus
                required
                maxLength={140}
                dir="auto"
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
              />
            </label>
            <label>
              {tr('توضیحات', 'Description')}
              <textarea
                maxLength={1000}
                rows={4}
                dir="auto"
                value={draft.description}
                onChange={(event) =>
                  setDraft({ ...draft, description: event.target.value })
                }
              />
            </label>
            <label>
              {tr('رنگ پروژه', 'Project color')}
              <select
                value={draft.color}
                onChange={(event) =>
                  setDraft({ ...draft, color: event.target.value as Color })
                }
              >
                {colors.map((color, index) => (
                  <option key={color} value={color}>
                    {tr(
                      ...(
                        [
                          ['بنفش', 'Violet'],
                          ['آبی', 'Blue'],
                          ['نعنایی', 'Mint'],
                          ['کهربایی', 'Amber'],
                          ['صورتی', 'Rose'],
                        ] as const
                      )[index],
                    )}
                  </option>
                ))}
              </select>
            </label>
            {projectError && (
              <p className="form-error" role="alert">
                {projectError}
              </p>
            )}
            <div className="dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setDraft(null)}
              >
                {tr('انصراف', 'Cancel')}
              </button>
              <button className="button primary" disabled={saving}>
                {tr('ذخیره پروژه', 'Save project')}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}

export function Notes() {
  const { data, saving, lang, tr, save, confirm } = useWorkspace()
  const [draft, setDraft] = useState<Note | null>(null)
  const [search, setSearch] = useState('')
  const [noteError, setNoteError] = useState('')
  const query = search.trim().toLowerCase()
  const notes = (data?.notes ?? [])
    .filter((note) =>
      [note.title, note.exampleTitle, note.body].some((value) =>
        value?.toLowerCase().includes(query),
      ),
    )
    .sort(
      (first, second) =>
        Number(second.pinned) - Number(first.pinned) ||
        second.updatedAt.localeCompare(first.updatedAt),
    )

  function edit(note?: Note) {
    setNoteError('')
    setDraft(
      note ?? { id: '', title: '', body: '', pinned: false, updatedAt: '' },
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    if (!draft.title.trim()) {
      setNoteError(tr('عنوان یادداشت را وارد کنید.', 'Enter a note title.'))
      return
    }
    const revised = {
      ...draft,
      title: draft.title.trim(),
      id: draft.id || crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
    }
    if (
      await save(
        (workspace) =>
          record(
            {
              ...workspace,
              notes: draft.id
                ? workspace.notes.map((item) =>
                    item.id === draft.id ? revised : item,
                  )
                : [revised, ...workspace.notes],
            },
            'note',
            revised,
          ),
        tr('یادداشت ذخیره شد.', 'Note saved.'),
      )
    )
      setDraft(null)
  }

  return (
    <>
      <Heading
        title={tr('یادداشت‌ها', 'Notes')}
        description={tr(
          'ایده‌ها، تصمیم‌ها و افکاری که نمی‌خواهید فراموش شوند.',
          'Capture ideas, decisions, and thoughts worth keeping.',
        )}
        icon={NotebookPen}
        action={
          <button
            className="button primary"
            onClick={() => edit()}
            disabled={!data}
          >
            <Plus size={17} />
            {tr('یادداشت جدید', 'New note')}
          </button>
        }
      />
      <label className="search-field notes-search">
        <Search size={17} />
        <input
          aria-label={tr('جستجوی یادداشت', 'Search notes')}
          placeholder={tr('جستجوی یادداشت‌ها…', 'Search notes…')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      {!data ? (
        <div className="skeleton large" />
      ) : notes.length ? (
        <div className="project-grid">
          {notes.map((note) => (
            <article className="panel note-card" key={note.id}>
              <header>
                <span>
                  <NotebookPen size={16} />
                  {dateLabel(dateKey(new Date(note.updatedAt)), lang)}
                </span>
                <button
                  className={`icon-btn ${note.pinned ? 'pinned' : ''}`}
                  aria-label={
                    note.pinned
                      ? tr('برداشتن سنجاق', 'Unpin note')
                      : tr('سنجاق یادداشت', 'Pin note')
                  }
                  aria-pressed={note.pinned}
                  onClick={() =>
                    void save((workspace) => ({
                      ...workspace,
                      notes: workspace.notes.map((item) =>
                        item.id === note.id
                          ? { ...item, pinned: !item.pinned }
                          : item,
                      ),
                    }))
                  }
                >
                  <Pin size={17} />
                </button>
                <button
                  className="icon-btn"
                  aria-label={tr('حذف یادداشت', 'Delete note')}
                  onClick={() =>
                    confirm({
                      title: tr('حذف یادداشت؟', 'Delete note?'),
                      description: tr(
                        'این یادداشت برای همیشه حذف می‌شود.',
                        'This note will be permanently deleted.',
                      ),
                      action: () =>
                        save(
                          (workspace) => ({
                            ...workspace,
                            notes: workspace.notes.filter(
                              (item) => item.id !== note.id,
                            ),
                          }),
                          tr('یادداشت حذف شد.', 'Note deleted.'),
                        ),
                    })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </header>
              <button className="note-content" onClick={() => edit(note)}>
                <strong dir="auto">{note.title}</strong>
                <span dir="auto">
                  {note.body || tr('یادداشت خالی', 'Empty note')}
                </span>
              </button>
            </article>
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty
            icon={NotebookPen}
            title={
              query
                ? tr('یادداشتی پیدا نشد', 'No matching notes')
                : tr('از یک یادداشت شروع کنید', 'Start with a note')
            }
            detail={tr(
              'کمی فضا برای ایده بعدی‌تان.',
              'Make room for your next good idea.',
            )}
          />
        </section>
      )}
      {draft && (
        <Dialog
          title={
            draft.id
              ? tr('ویرایش یادداشت', 'Edit note')
              : tr('یادداشت جدید', 'New note')
          }
          onClose={() => {
            if (!saving) setDraft(null)
          }}
          closeLabel={tr('بستن', 'Close')}
        >
          <form className="dialog-body editor-form" onSubmit={submit}>
            <label>
              {tr('عنوان', 'Title')}
              <input
                autoFocus
                required
                maxLength={140}
                dir="auto"
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
              />
            </label>
            <label>
              {tr('متن یادداشت', 'Note content')}
              <textarea
                maxLength={20000}
                rows={10}
                dir="auto"
                value={draft.body}
                onChange={(event) =>
                  setDraft({ ...draft, body: event.target.value })
                }
              />
            </label>
            {noteError && (
              <p className="form-error" role="alert">
                {noteError}
              </p>
            )}
            <div className="dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setDraft(null)}
              >
                {tr('انصراف', 'Cancel')}
              </button>
              <button className="button primary" disabled={saving}>
                {tr('ذخیره یادداشت', 'Save note')}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}

export function Settings() {
  const { data, tr } = useWorkspace()
  return (
    <>
      <Heading
        title={tr('تنظیمات', 'Settings')}
        description={tr(
          'نکسورا را با شیوه کار خود هماهنگ کنید.',
          'Make NEXORA work the way you do.',
        )}
        icon={Settings2}
      />
      {data ? (
        <SettingsForm
          key={JSON.stringify(data.settings)}
          initial={data.settings}
        />
      ) : (
        <div className="skeleton large" />
      )}
    </>
  )
}

function SettingsForm({ initial }: { initial: Workspace['settings'] }) {
  const { data, saving, tr, save, confirm } = useWorkspace()
  const [draft, setDraft] = useState(initial)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const hasSamples =
    data?.tasks.some((task) => task.exampleTitle) ||
    data?.projects.some((project) => project.exampleTitle)

  function exportData() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `nexora-${dateKey()}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clearSamples() {
    confirm({
      title: tr('حذف اطلاعات نمونه؟', 'Remove example data?'),
      description: tr(
        'وظایف و پروژه‌های نمونه حذف می‌شوند. وظایف و یادداشت‌های شما باقی می‌مانند.',
        'Example tasks and projects are removed. Your own tasks and notes are kept.',
      ),
      action: () =>
        save(
          (workspace) => {
            const projects = workspace.projects.filter(
              (item) => !item.exampleTitle,
            )
            const tasks = workspace.tasks
              .filter((item) => !item.exampleTitle)
              .map((task) =>
                projects.some((project) => project.id === task.projectId)
                  ? task
                  : { ...task, projectId: null },
              )
            const timer =
              workspace.timer?.taskId &&
              !tasks.some((task) => task.id === workspace.timer?.taskId)
                ? { ...workspace.timer, taskId: null }
                : workspace.timer
            return {
              ...workspace,
              projects,
              tasks,
              timer,
              activity: workspace.activity.filter(
                (item) => !item.exampleTitle || item.kind === 'focus',
              ),
            }
          },
          tr('اطلاعات نمونه حذف شد.', 'Example data removed.'),
        ),
    })
  }

  return (
    <>
      <form
        className="settings-form"
        onSubmit={(event) => {
          event.preventDefault()
          void save(
            (workspace) => ({
              ...workspace,
              settings: { ...draft, name: draft.name.trim() },
            }),
            tr('تنظیمات ذخیره شد.', 'Settings saved.'),
          )
        }}
      >
        <Panel
          title={tr('فضای کاری', 'Workspace')}
          subtitle={tr(
            'هویت و زبان محیط کار',
            'Display name and interface language',
          )}
          icon={UserRound}
        >
          <div className="settings-fields fields">
            <label>
              {tr('نام نمایشی', 'Display name')}
              <input
                value={draft.name}
                dir="auto"
                maxLength={60}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                placeholder={tr('نام شما', 'Your name')}
              />
            </label>
            <label>
              <span>
                <Globe2 size={15} />
                {tr('زبان رابط', 'Interface language')}
              </span>
              <select
                value={draft.language}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    language: event.target.value as Language,
                  })
                }
              >
                <option value="fa">فارسی</option>
                <option value="en">English</option>
              </select>
            </label>
            <label>
              <span>
                <CalendarRange size={15} />
                {tr('آغاز هفته', 'Week starts on')}
              </span>
              <select
                value={draft.start}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    start: event.target.value as Workspace['settings']['start'],
                  })
                }
              >
                <option value="saturday">{tr('شنبه', 'Saturday')}</option>
                <option value="monday">{tr('دوشنبه', 'Monday')}</option>
              </select>
            </label>
          </div>
        </Panel>
        <Panel
          title={tr('تنظیمات تمرکز', 'Focus preferences')}
          subtitle={tr(
            'برای جلسه‌های جدید به‌کار می‌رود.',
            'Applies to new timer sessions.',
          )}
          icon={Timer}
        >
          <div className="settings-fields fields">
            <label>
              {tr('مدت تمرکز (دقیقه)', 'Focus duration (minutes)')}
              <input
                type="number"
                dir="ltr"
                required
                min={1}
                max={120}
                value={draft.work || ''}
                onChange={(event) =>
                  setDraft({ ...draft, work: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {tr('مدت استراحت (دقیقه)', 'Break duration (minutes)')}
              <input
                type="number"
                dir="ltr"
                required
                min={1}
                max={60}
                value={draft.rest || ''}
                onChange={(event) =>
                  setDraft({ ...draft, rest: Number(event.target.value) })
                }
              />
            </label>
          </div>
        </Panel>
        <button className="button primary" disabled={!dirty || saving}>
          {tr('ذخیره تنظیمات', 'Save settings')}
        </button>
      </form>
      <Panel
        title={tr('داده‌های فضای کاری', 'Workspace data')}
        subtitle={tr(
          'داده‌های خود را دریافت یا محیط نمونه را پاک کنید.',
          'Download your data or clear the starter records.',
        )}
        icon={Download}
      >
        <div className="settings-fields settings-utilities">
          <button className="button secondary" onClick={exportData}>
            <Download size={16} />
            {tr('دریافت JSON', 'Export JSON')}
          </button>
          <button
            className="button secondary late"
            disabled={!hasSamples || saving}
            onClick={clearSamples}
          >
            <Trash2 size={16} />
            {tr('حذف داده‌های نمونه', 'Remove example data')}
          </button>
        </div>
      </Panel>
      <Panel
        title={tr('میانبرهای صفحه‌کلید', 'Keyboard shortcuts')}
        icon={Settings2}
      >
        <div className="settings-fields shortcuts">
          <span>
            {tr('جستجوی سریع', 'Quick search')}{' '}
            <kbd dir="ltr">Ctrl / ⌘ + K</kbd>
          </span>
          <span>
            {tr('جستجو', 'Search')} <kbd>/</kbd>
          </span>
          <span>
            {tr('وظیفه جدید', 'New task')} <kbd>N</kbd>
          </span>
        </div>
      </Panel>
    </>
  )
}
