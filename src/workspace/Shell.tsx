import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from '@tanstack/react-router'
import {
  Activity,
  Bell,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Command,
  FolderKanban,
  FolderOpen,
  Globe2,
  LayoutDashboard,
  ListTodo,
  Menu,
  NotebookPen,
  Plus,
  Search,
  Settings2,
  Timer,
  X,
  Zap,
} from 'lucide-react'
import { WorkspaceContext, useWorkspace } from './context'
import type { Confirm, TaskEditorInput, Translate } from './context'
import {
  dateKey,
  dateLabel,
  defaultSettings,
  record,
  timerDisplay,
  timerLeft,
  titleFor,
} from './model'
import type { Language, Workspace } from './model'
import { Brand, Dialog, Empty, TinyArrow } from './ui'
import { TaskEditor } from './Tasks'

export const navigation = [
  { path: '', title: ['نمای کلی', 'Overview'], icon: LayoutDashboard },
  { path: 'tasks', title: ['وظایف من', 'My tasks'], icon: ListTodo },
  { path: 'projects', title: ['پروژه‌ها', 'Projects'], icon: FolderOpen },
  { path: 'board', title: ['برد کانبان', 'Kanban board'], icon: FolderKanban },
  { path: 'calendar', title: ['تقویم', 'Calendar'], icon: CalendarDays },
  {
    path: 'planner',
    title: ['برنامه‌ریز هفتگی', 'Weekly planner'],
    icon: CalendarRange,
  },
  { path: 'focus', title: ['حالت تمرکز', 'Focus mode'], icon: Timer },
  { path: 'analytics', title: ['تحلیل عملکرد', 'Analytics'], icon: Activity },
  { path: 'notes', title: ['یادداشت‌ها', 'Notes'], icon: NotebookPen },
  { path: 'settings', title: ['تنظیمات', 'Settings'], icon: Settings2 },
] as const
export type Section = (typeof navigation)[number]['path']
type Snapshot = { revision: number; data: Workspace }

export function PageLink({
  path,
  children,
  className,
  onClick,
  current,
}: {
  path: Section
  children: React.ReactNode
  className?: string
  onClick?: () => void
  current?: boolean
}) {
  return path ? (
    <Link
      to="/$section"
      params={{ section: path }}
      className={className}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
    >
      {children}
    </Link>
  ) : (
    <Link
      to="/"
      className={className}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
    >
      {children}
    </Link>
  )
}

export function WorkspaceShell() {
  const pathname = useLocation({ select: (location) => location.pathname })
  const current =
    navigation.find((item) => `/${item.path}` === pathname) ?? navigation[0]
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [error, setError] = useState(false)
  const [saving, setSaving] = useState(false)
  const [at, setAt] = useState(() => new Date())
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const [bell, setBell] = useState(false)
  const [editor, setEditor] = useState<TaskEditorInput | null>(null)
  const [confirmation, setConfirmation] = useState<Confirm | null>(null)
  const [toast, setToast] = useState<{
    message: string
    error: boolean
  } | null>(null)
  const seenReminders = useRef(new Set<string>())
  const notifiedTimer = useRef('')
  const pending = useRef(false)
  const currentSnapshot = useRef<Snapshot | null>(null)
  const data = snapshot?.data ?? null
  const lang = data?.settings.language ?? 'fa'
  const tr: Translate = (persian, english) =>
    lang === 'fa' ? persian : english
  const number = (value: number) =>
    new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(value)
  const today = dateKey(at)
  const reminders =
    data?.tasks.filter(
      (task) =>
        task.lane !== 'done' &&
        task.reminder &&
        Date.parse(task.reminder) <= at.valueOf(),
    ) ?? []

  const accept = (value: Snapshot) => {
    currentSnapshot.current = value
    setSnapshot(value)
  }
  const load = useCallback(async (signal?: AbortSignal) => {
    setError(false)
    try {
      const response = await fetch('/api/workspace', {
        signal,
        cache: 'no-store',
      })
      if (!response.ok) throw new Error()
      const value: Snapshot = await response.json()
      if (!signal?.aborted) accept(value)
    } catch {
      if (!signal?.aborted) setError(true)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])
  useEffect(() => {
    const tick = window.setInterval(() => setAt(new Date()), 1000)
    return () => window.clearInterval(tick)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr'
  }, [lang])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 5200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  function notify(message: string, isError = false) {
    setToast({ message, error: isError })
  }

  async function save(
    change: (workspace: Workspace) => Workspace,
    message?: string,
  ) {
    const base = currentSnapshot.current
    if (!base || pending.current) return false
    pending.current = true
    setSaving(true)
    try {
      const response = await fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          revision: base.revision,
          data: change(base.data),
        }),
      })
      if (response.status === 409) {
        const conflict = await response.json()
        if (conflict.current) accept(conflict.current)
        notify(
          tr(
            'فضای کاری در جای دیگری تغییر کرد. دوباره تلاش کنید.',
            'The workspace changed elsewhere. Please try again.',
          ),
          true,
        )
        return false
      }
      if (!response.ok) {
        if (response.status === 413) {
          notify(
            tr(
              'فضای کاری به سقف ذخیره‌سازی رسیده است.',
              'The workspace has reached its storage limit.',
            ),
            true,
          )
          return false
        }
        throw new Error()
      }
      accept(await response.json())
      if (message) notify(message)
      return true
    } catch {
      notify(
        tr(
          'تغییرات ذخیره نشد. دوباره تلاش کنید.',
          'Changes weren’t saved. Please try again.',
        ),
        true,
      )
      return false
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const editing = !!target?.closest(
        'input, textarea, select, [contenteditable]',
      )
      const dialogOpen = !!document.querySelector('dialog[open]')
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        !dialogOpen
      ) {
        event.preventDefault()
        setSearch(true)
      }
      if (
        !editing &&
        !dialogOpen &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        (event.code === 'KeyN' || event.key === '/') &&
        currentSnapshot.current
      ) {
        event.preventDefault()
        if (event.code === 'KeyN') setEditor({})
        else setSearch(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (!data) return
    const due = reminders.filter(
      (task) => !seenReminders.current.has(`${task.id}:${task.reminder}`),
    )
    due.forEach((task) =>
      seenReminders.current.add(`${task.id}:${task.reminder}`),
    )
    if (due[0])
      notify(
        `${tr('یادآوری', 'Reminder')}: ${titleFor(due[0], lang)}${due.length > 1 ? ` +${number(due.length - 1)}` : ''}`,
      )
    const timer = data.timer
    if (
      !timer?.endsAt ||
      timerLeft(timer, at.valueOf()) ||
      saving ||
      notifiedTimer.current === timer.id
    )
      return
    notifiedTimer.current = timer.id
    const target = data.tasks.find((task) => task.id === timer.taskId)
    void save(
      (workspace) => {
        if (workspace.timer?.id !== timer.id) return workspace
        const revised = { ...workspace, timer: null }
        return timer.mode === 'work'
          ? record(
              {
                ...revised,
                sessions: [
                  {
                    id: timer.id,
                    taskId: timer.taskId,
                    minutes: timer.total / 60,
                    date: timer.endsAt!,
                  },
                  ...workspace.sessions,
                ].slice(0, 1500),
              },
              'focus',
              target ?? { title: 'جلسه تمرکز', exampleTitle: 'Focus session' },
            )
          : revised
      },
      timer.mode === 'work'
        ? tr('جلسه تمرکز کامل شد.', 'Focus session complete.')
        : tr('زمان استراحت تمام شد.', 'Break complete.'),
    ).then((saved) => {
      if (!saved)
        window.setTimeout(() => {
          if (notifiedTimer.current === timer.id) notifiedTimer.current = ''
        }, 10000)
    })
  }, [at, data, saving, lang])

  const openTask = (value: TaskEditorInput = {}) => {
    if (data) setEditor(value)
  }
  const switchLanguage = (language: Language) =>
    save((workspace) => ({
      ...workspace,
      settings: { ...workspace.settings, language },
    }))
  const displayName = data?.settings.name || tr('فضای کاری من', 'My workspace')
  const timer = data?.timer
  const focusSeconds = timer
    ? timerLeft(timer, at.valueOf())
    : (data?.settings.work ?? defaultSettings.work) * 60

  return (
    <WorkspaceContext.Provider
      value={{
        data,
        saving,
        lang,
        today,
        at,
        tr,
        number,
        save,
        openTask,
        confirm: setConfirmation,
        notify,
        notice: toast,
      }}
    >
      <div className="shell" dir={lang === 'fa' ? 'rtl' : 'ltr'} lang={lang}>
        <a href="#main" className="skip-link">
          {tr('رفتن به محتوا', 'Skip to content')}
        </a>
        {drawer && (
          <button
            className="mobile-scrim"
            aria-label={tr('بستن منو', 'Close menu')}
            onClick={() => setDrawer(false)}
          />
        )}
        <aside className={`sidebar${drawer ? ' sidebar-open' : ''}`}>
          <div className="sidebar-brand">
            <PageLink path="" onClick={() => setDrawer(false)}>
              <Brand />
            </PageLink>
            <button
              className="icon-btn close-mobile"
              onClick={() => setDrawer(false)}
              aria-label={tr('بستن منو', 'Close menu')}
            >
              <X size={20} />
            </button>
          </div>
          <div className="workspace-switch">
            <span className="workspace-avatar">
              <Zap size={16} />
            </span>
            <div>
              <strong>{displayName}</strong>
              <small>{tr('فضای شخصی', 'Personal workspace')}</small>
            </div>
            <PageLink
              path="settings"
              className="icon-btn"
              onClick={() => setDrawer(false)}
            >
              <ChevronDown size={15} />
              <span className="sr-only">{tr('تنظیمات', 'Settings')}</span>
            </PageLink>
          </div>
          <nav
            className="navigation"
            aria-label={tr('ناوبری اصلی', 'Main navigation')}
          >
            <div className="nav-label">{tr('فضای کاری', 'WORKSPACE')}</div>
            {navigation.map(({ path, title, icon: Icon }, index) => (
              <div key={path}>
                {index === 6 && (
                  <div className="nav-label nav-section">
                    {tr('ابزارها', 'TOOLS')}
                  </div>
                )}
                <PageLink
                  path={path}
                  current={current.path === path && pathname === `/${path}`}
                  className={`nav-link ${pathname === `/${path}` ? 'active' : ''}`}
                  onClick={() => setDrawer(false)}
                >
                  <Icon size={18} />
                  <span>{tr(...title)}</span>
                  {pathname === `/${path}` && <span className="nav-led" />}
                </PageLink>
              </div>
            ))}
          </nav>
          <div className="sidebar-footer">
            <PageLink
              path="focus"
              className="side-focus"
              onClick={() => setDrawer(false)}
            >
              <span className="side-focus-icon">
                <Timer size={16} />
              </span>
              <span>
                <strong>{tr('زمان تمرکز', 'Focus timer')}</strong>
                <small>
                  <bdi>{timerDisplay(focusSeconds)}</bdi> ·{' '}
                  {timer?.endsAt
                    ? tr('در جریان', 'Running')
                    : tr('آماده شروع', 'Ready')}
                </small>
              </span>
              <TinyArrow />
            </PageLink>
            <PageLink
              path="settings"
              className="profile"
              onClick={() => setDrawer(false)}
            >
              <span className="profile-avatar">
                {data?.settings.name?.charAt(0).toUpperCase() || 'N'}
              </span>
              <span>
                <strong>{displayName}</strong>
                <small>
                  <i />
                  {tr('فضای کاری فعال', 'Workspace active')}
                </small>
              </span>
              <Settings2 size={15} />
            </PageLink>
          </div>
        </aside>
        <div className="shell-main">
          <header className="topbar">
            <div className="breadcrumbs">
              <button
                className="icon-btn menu-button"
                onClick={() => setDrawer(true)}
                aria-label={tr('باز کردن منو', 'Open menu')}
              >
                <Menu size={21} />
              </button>
              <span className="breadcrumb-root">
                {tr('فضای کاری', 'Workspace')}
              </span>
              <TinyArrow />
              <strong>{tr(...current.title)}</strong>
            </div>
            <div className="top-actions">
              <button
                className="top-search"
                onClick={() => setSearch(true)}
                aria-label={tr('جستجو', 'Search')}
              >
                <Search size={17} />
                <span>{tr('جستجو…', 'Search…')}</span>
                <kbd dir="ltr">
                  <Command size={10} /> K
                </kbd>
              </button>
              <button
                className="icon-btn lang-button"
                type="button"
                disabled={!data || saving}
                onClick={() => void switchLanguage(lang === 'fa' ? 'en' : 'fa')}
                aria-label={
                  lang === 'fa' ? 'Switch to English' : 'تغییر به فارسی'
                }
              >
                <Globe2 size={17} />
                <span>{lang === 'fa' ? 'EN' : 'FA'}</span>
              </button>
              <button
                className="icon-btn bell-button"
                onClick={() => setBell(true)}
                aria-label={tr('یادآوری‌ها', 'Reminders')}
              >
                <Bell size={19} />
                {reminders.length > 0 && <i />}
              </button>
              <span className="top-rule" />
              <button
                className="button primary top-new"
                disabled={!data}
                onClick={() => openTask()}
              >
                <Plus size={17} />
                <span>{tr('وظیفه جدید', 'New task')}</span>
              </button>
            </div>
          </header>
          <main id="main" className="main-content">
            {error ? (
              <section className="panel load-error">
                <Empty
                  title={tr(
                    'فضای کاری بارگیری نشد',
                    'Workspace could not load',
                  )}
                  detail={tr(
                    'اتصال را بررسی کنید و دوباره تلاش کنید.',
                    'Check your connection and try again.',
                  )}
                  icon={CircleAlert}
                  action={
                    <button
                      className="button primary"
                      onClick={() => void load()}
                    >
                      {tr('تلاش دوباره', 'Try again')}
                    </button>
                  }
                />
              </section>
            ) : (
              <Outlet />
            )}
          </main>
        </div>
        {search && <SearchDialog close={() => setSearch(false)} />}
        {bell && (
          <Dialog
            title={tr('یادآوری‌ها', 'Reminders')}
            onClose={() => setBell(false)}
            closeLabel={tr('بستن', 'Close')}
          >
            <div className="dialog-body">
              {!reminders.length ? (
                <Empty
                  title={tr('یادآوری فعالی ندارید', 'You’re all caught up')}
                  detail={tr(
                    'یادآوری‌های سررسیدشده اینجا نمایش داده می‌شوند.',
                    'Due reminders appear here while NEXORA is open.',
                  )}
                  icon={Bell}
                />
              ) : (
                reminders.map((task) => (
                  <button
                    className="result-row"
                    key={task.id}
                    onClick={() => {
                      setBell(false)
                      openTask({ task })
                    }}
                  >
                    <Bell size={16} />
                    <span>{titleFor(task, lang)}</span>
                    <TinyArrow />
                  </button>
                ))
              )}
            </div>
          </Dialog>
        )}
        {editor && <TaskEditor input={editor} close={() => setEditor(null)} />}
        {confirmation && (
          <Dialog
            title={confirmation.title}
            closeLabel={tr('بستن', 'Close')}
            onClose={() => {
              if (!saving) setConfirmation(null)
            }}
          >
            <div className="dialog-body">
              <p className="muted">{confirmation.description}</p>
              <div className="dialog-actions">
                <button
                  className="button secondary"
                  disabled={saving}
                  onClick={() => setConfirmation(null)}
                >
                  {tr('انصراف', 'Cancel')}
                </button>
                <button
                  className="button danger"
                  disabled={saving}
                  onClick={async () => {
                    if (await confirmation.action()) setConfirmation(null)
                  }}
                >
                  {tr('حذف', 'Delete')}
                </button>
              </div>
            </div>
          </Dialog>
        )}
        {toast && (
          <div
            className={`toast${toast.error ? ' error' : ''}`}
            role={toast.error ? 'alert' : 'status'}
          >
            {toast.error ? <CircleAlert size={18} /> : <Check size={17} />}
            <span>{toast.message}</span>
            <button
              className="icon-btn"
              onClick={() => setToast(null)}
              aria-label={tr('بستن', 'Close')}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </WorkspaceContext.Provider>
  )
}

function SearchDialog({ close }: { close: () => void }) {
  const { data, tr, lang, openTask } = useWorkspace()
  const [term, setTerm] = useState('')
  const query = term.trim().toLowerCase()
  const pages = navigation.filter(
    (page) =>
      !query || page.title.some((title) => title.toLowerCase().includes(query)),
  )
  const tasks = query
    ? (data?.tasks
        .filter((task) =>
          [task.title, task.exampleTitle, task.description, ...task.tags].some(
            (value) => value?.toLowerCase().includes(query),
          ),
        )
        .slice(0, 8) ?? [])
    : []
  return (
    <Dialog
      title={tr('جستجوی سریع', 'Quick search')}
      onClose={close}
      closeLabel={tr('بستن', 'Close')}
    >
      <div className="dialog-body">
        <label className="search-field">
          <Search size={19} />
          <input
            autoFocus
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={tr('جستجوی وظایف یا صفحات…', 'Search tasks or pages…')}
            aria-label={tr('جستجو', 'Search')}
          />
        </label>
        <div className="search-results">
          {tasks.map((task) => (
            <button
              className="result-row"
              key={task.id}
              onClick={() => {
                close()
                openTask({ task })
              }}
            >
              <CircleCheck size={16} />
              <span>{titleFor(task, lang)}</span>
              <small>{task.dueDate && dateLabel(task.dueDate, lang)}</small>
            </button>
          ))}
          {pages.map(({ path, title, icon: Icon }) => (
            <PageLink
              path={path}
              key={path}
              className="result-row"
              onClick={close}
            >
              <Icon size={16} />
              <span>{tr(...title)}</span>
              <TinyArrow />
            </PageLink>
          ))}
          {!pages.length && !tasks.length && (
            <Empty
              title={tr('نتیجه‌ای پیدا نشد', 'No results found')}
              icon={Search}
            />
          )}
        </div>
      </div>
    </Dialog>
  )
}
