import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  CircleAlert,
  CircleCheck,
  Clock3,
  Flame,
  FolderOpen,
  Inbox,
  Layers3,
  ListTodo,
  Plus,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react'
import { useWorkspace } from './context'
import {
  dateLabel,
  dateKey,
  deadlineOrder,
  metrics,
  overdue,
  priorityWeight,
  productivity,
  streak,
  titleFor,
} from './model'
import type { Task } from './model'
import {
  CheckTask,
  Due,
  Empty,
  Heading,
  IconTile,
  Orbit,
  Panel,
  PriorityBadge,
  Progress,
  TinyArrow,
} from './ui'
import { PageLink } from './Shell'
import { useTaskActions } from './Tasks'
import { FocusCard } from './Focus'

export function MetricCards() {
  const { data, tr, number, at } = useWorkspace()
  const stats = metrics(data?.tasks ?? [], at)
  const cards = [
    {
      label: tr('کل وظایف', 'Total tasks'),
      value: stats.total,
      icon: Layers3,
      tone: 'violet' as const,
      caption: tr('در فضای کاری', 'In your workspace'),
    },
    {
      label: tr('انجام‌شده', 'Completed'),
      value: stats.done,
      icon: CircleCheck,
      tone: 'mint' as const,
      caption:
        `${number(stats.rate)}٪ ${tr('نرخ تکمیل', 'completion rate')}`.replace(
          '٪',
          tr('٪', '%'),
        ),
    },
    {
      label: tr('در انتظار', 'Pending'),
      value: stats.pending,
      icon: Clock3,
      tone: 'blue' as const,
      caption: tr('باقی‌مانده برای انجام', 'Still to do'),
    },
    {
      label: tr('عقب‌افتاده', 'Overdue'),
      value: stats.overdue,
      icon: CircleAlert,
      tone: 'rose' as const,
      caption: tr('نیازمند توجه', 'Need attention'),
    },
  ]
  return (
    <div className="card-grid metrics-grid">
      {cards.map((card) => (
        <article className="metric-card" key={card.label}>
          <div>
            <span className="metric-label">{card.label}</span>
            <strong>{data ? number(card.value) : '—'}</strong>
          </div>
          <IconTile icon={card.icon} tone={card.tone} />
          <small>
            <i className={card.tone} />
            {data ? card.caption : ' '}
          </small>
        </article>
      ))}
    </div>
  )
}

export function ProductivityChart({ days = 7 }: { days?: number }) {
  const { data, today, lang, tr, number } = useWorkspace()
  const summary = productivity(data?.tasks ?? [], today, days)
  const peak = Math.max(
    4,
    ...summary.map((item) => Math.max(item.added, item.done)),
  )
  const step = Math.ceil(peak / 4)
  const max = step * 4
  return (
    <div className="chart">
      <div className="chart-legend">
        <span>
          <i className="legend-complete" />
          {tr('انجام‌شده', 'Completed')}
        </span>
        <span>
          <i className="legend-added" />
          {tr('وظایف جدید', 'Added')}
        </span>
      </div>
      {!data ? (
        <div
          className="skeleton chart-skeleton"
          aria-label={tr('در حال بارگیری', 'Loading')}
        />
      ) : (
        <div className="chart-grid">
          <div className="chart-scale" aria-hidden="true">
            {[4, 3, 2, 1, 0].map((level) => (
              <span key={level}>{number(level * step)}</span>
            ))}
          </div>
          <div className="chart-plot">
            <div className="chart-lines" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div
              className={`chart-columns${days > 7 ? ' compact' : ''}`}
              style={{ gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }}
            >
              {summary.map((item, index) => (
                <div
                  className="chart-column"
                  key={item.day}
                  title={`${dateLabel(item.day, lang)}: ${number(item.done)} ${tr('انجام‌شده', 'completed')} · ${number(item.added)} ${tr('جدید', 'added')}`}
                >
                  <div className="bar-group" aria-hidden="true">
                    <span
                      className="bar-done"
                      style={{ height: `${(item.done / max) * 100}%` }}
                    />
                    <span
                      className="bar-added"
                      style={{ height: `${(item.added / max) * 100}%` }}
                    />
                  </div>
                  <span className={item.day === today ? 'today-label' : ''}>
                    {days === 7
                      ? dateLabel(item.day, lang, { weekday: 'short' })
                      : index % (days > 14 ? 7 : 3) === 0 || item.day === today
                        ? dateLabel(item.day, lang, { day: 'numeric' })
                        : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {data && (
        <details className="chart-data">
          <summary>{tr('داده‌های نمودار', 'Chart data')}</summary>
          <table>
            <thead>
              <tr>
                <th>{tr('روز', 'Day')}</th>
                <th>{tr('انجام‌شده', 'Completed')}</th>
                <th>{tr('جدید', 'Added')}</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((item) => (
                <tr key={item.day}>
                  <th scope="row">{dateLabel(item.day, lang)}</th>
                  <td>{number(item.done)}</td>
                  <td>{number(item.added)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  )
}

function PriorityList({ tasks }: { tasks: Task[] }) {
  const { data, lang, tr, openTask } = useWorkspace()
  const { move } = useTaskActions()
  return !data ? (
    <div className="skeleton small" />
  ) : tasks.length ? (
    <div className="dashboard-tasks">
      {tasks.map((task) => {
        const project = data.projects.find((item) => item.id === task.projectId)
        return (
          <div className="dashboard-task" key={task.id}>
            <CheckTask
              done={task.lane === 'done'}
              label={
                task.lane === 'done'
                  ? tr('بازگشایی وظیفه', 'Reopen task')
                  : tr('تکمیل وظیفه', 'Complete task')
              }
              onClick={() =>
                void move(task, task.lane === 'done' ? 'todo' : 'done')
              }
            />
            <button className="task-link" onClick={() => openTask({ task })}>
              <strong>{titleFor(task, lang)}</strong>
              <small>
                {project ? (
                  <span className={`project-label ${project.color}`}>
                    <i />
                    {titleFor(project, lang)}
                  </span>
                ) : (
                  tr('بدون پروژه', 'No project')
                )}
              </small>
            </button>
            <PriorityBadge priority={task.priority} lang={lang} />
          </div>
        )
      })}
    </div>
  ) : (
    <Empty
      title={tr('کاری برای امروز نمانده', 'Nothing on deck today')}
      detail={tr(
        'یک وظیفه تازه برای امروز برنامه‌ریزی کنید.',
        'Plan a new task for today.',
      )}
      icon={CircleCheck}
    />
  )
}

export function ProjectProgress() {
  const { data, tr, number, lang } = useWorkspace()
  return !data ? (
    <div className="skeleton small" />
  ) : data.projects.length ? (
    <div className="project-progress-list">
      {data.projects.slice(0, 5).map((project) => {
        const stats = metrics(
          data.tasks.filter((task) => task.projectId === project.id),
        )
        return (
          <div className="project-progress-item" key={project.id}>
            <div>
              <span className={`project-label ${project.color}`}>
                <i />
                {titleFor(project, lang)}
              </span>
              <strong>
                {number(stats.rate)}
                {tr('٪', '%')}
              </strong>
            </div>
            <Progress value={stats.rate} tone={project.color} />
            <small>
              {number(stats.done)} / {number(stats.total)}{' '}
              {tr('وظیفه', 'tasks')}
            </small>
          </div>
        )
      })}
    </div>
  ) : (
    <Empty
      title={tr('هنوز پروژه‌ای ندارید', 'No projects yet')}
      icon={FolderOpen}
    />
  )
}

const activityLabels = {
  created: ['وظیفه ساخته شد', 'Task created'],
  completed: ['وظیفه تکمیل شد', 'Task completed'],
  moved: ['وضعیت تغییر کرد', 'Task moved'],
  deleted: ['وظیفه حذف شد', 'Task deleted'],
  project: ['پروژه به‌روزرسانی شد', 'Project updated'],
  note: ['یادداشت ذخیره شد', 'Note saved'],
  focus: ['جلسه تمرکز پایان یافت', 'Focus session complete'],
} as const

function Timeline() {
  const { data, tr, today, lang } = useWorkspace()
  const rows =
    data?.activity
      .filter((item) => dateKey(new Date(item.date)) === today)
      .slice(0, 6) ?? []
  return !data ? (
    <div className="skeleton small" />
  ) : rows.length ? (
    <div className="timeline">
      {rows.map((row) => (
        <div key={row.id} className="timeline-row">
          <span
            className={`timeline-point ${row.kind === 'completed' ? 'mint' : 'violet'}`}
          />
          <div>
            <strong>{titleFor(row, lang)}</strong>
            <small>{tr(...activityLabels[row.kind])}</small>
          </div>
          <small>
            <bdi>
              {new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(row.date))}
            </bdi>
          </small>
        </div>
      ))}
    </div>
  ) : (
    <Empty
      title={tr('فعالیت امروز خالی است', 'No activity today')}
      icon={Activity}
    />
  )
}

export function Dashboard() {
  const { data, tr, lang, number, today, at, openTask } = useWorkspace()
  const todayTasks = (data?.tasks ?? [])
    .filter((task) => task.dueDate === today)
    .sort(
      (first, second) =>
        Number(first.lane === 'done') - Number(second.lane === 'done') ||
        priorityWeight[second.priority] - priorityWeight[first.priority],
    )
  const upcoming = (data?.tasks ?? [])
    .filter(
      (task) =>
        task.lane !== 'done' &&
        task.dueDate &&
        task.dueDate >= today &&
        !overdue(task, at),
    )
    .sort(deadlineOrder)
    .slice(0, 4)
  const run = streak(data?.tasks ?? [], today)
  const doneToday =
    data?.tasks.filter(
      (task) =>
        task.completedAt && dateKey(new Date(task.completedAt)) === today,
    ).length ?? 0
  return (
    <div className="dashboard">
      <section className="hero">
        <Orbit />
        <div className="hero-copy">
          <div className="hero-kicker">
            <span>
              <Sparkles size={14} />
              {tr('مرکز فرماندهی شما', 'YOUR COMMAND CENTER')}
            </span>
          </div>
          <h1>
            {data?.settings.name
              ? tr(
                  `سلام، ${data.settings.name}!`,
                  `Hello, ${data.settings.name}!`,
                )
              : tr('به نکسورا خوش آمدید', 'Welcome to NEXORA')}
          </h1>
          <p>
            {tr(
              'کارهایتان را مدیریت کنید، متمرکز بمانید و هر روز پیشرفت کنید.',
              'Manage your tasks, stay focused, and make progress every day.',
            )}
          </p>
          <div className="hero-actions">
            <button
              className="button primary"
              onClick={() => openTask({ defaults: { dueDate: today } })}
              disabled={!data}
            >
              <Plus size={17} />
              {tr('افزودن وظیفه', 'Add task')}
            </button>
            <span className="hero-date">
              <CalendarDays size={15} />
              {data
                ? dateLabel(today, lang, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : tr('نمای کلی امروز', 'Today’s overview')}
            </span>
          </div>
        </div>
        <span className="hero-code" dir="ltr">
          <i /> NEXORA SYSTEM <b> / </b> 01
        </span>
      </section>
      <div className="section-heading">
        <div>
          <h2>{tr('خلاصه عملکرد', 'Workspace at a glance')}</h2>
          <p>
            {data
              ? tr(
                  `${number(doneToday)} وظیفه امروز تکمیل شده است.`,
                  `${number(doneToday)} ${doneToday === 1 ? 'task' : 'tasks'} completed today.`,
                )
              : tr('فعالیت امروز شما', 'Your activity today')}
          </p>
        </div>
        <span className="streak">
          <Flame size={16} />
          {data ? number(run) : '—'} {tr('روز تداوم', 'day streak')}
        </span>
      </div>
      <MetricCards />
      <div className="dashboard-middle">
        <Panel
          title={tr('بهره‌وری هفتگی', 'Weekly productivity')}
          subtitle={tr(
            'وظایف ایجادشده و تکمیل‌شده در هفت روز اخیر',
            'Tasks added and completed over the last seven days',
          )}
          icon={ChartNoAxesCombined}
          action={
            <span className="section-chip">
              <CalendarDays size={14} />
              {tr('۷ روز اخیر', 'Last 7 days')}
            </span>
          }
        >
          <ProductivityChart />
        </Panel>
        <Panel
          title={tr('اولویت‌های امروز', 'Today’s priorities')}
          subtitle={tr(
            'وظایفی که برای امروز برنامه‌ریزی شده‌اند',
            'Tasks scheduled for today',
          )}
          icon={Target}
          action={
            <PageLink path="tasks" className="text-link">
              {tr('همه وظایف', 'All tasks')}
              <TinyArrow />
            </PageLink>
          }
        >
          <PriorityList tasks={todayTasks.slice(0, 4)} />
          <button
            className="dashboard-add"
            onClick={() => openTask({ defaults: { dueDate: today } })}
            disabled={!data}
          >
            <Plus size={15} />
            {tr('افزودن به امروز', 'Add to today')}
          </button>
        </Panel>
      </div>
      <div className="dashboard-bottom">
        <FocusCard />
        <Panel
          title={tr('سررسیدهای پیشِ رو', 'Upcoming deadlines')}
          icon={CalendarDays}
          action={
            <PageLink path="calendar" className="icon-btn">
              <ArrowUpRight size={17} />
              <span className="sr-only">{tr('تقویم', 'Calendar')}</span>
            </PageLink>
          }
        >
          {!data ? (
            <div className="skeleton small" />
          ) : upcoming.length ? (
            <div className="deadline-list">
              {upcoming.map((task) => (
                <button
                  key={task.id}
                  className="deadline"
                  onClick={() => openTask({ task })}
                >
                  <span>
                    <strong>{titleFor(task, lang)}</strong>
                    <small>
                      <Due task={task} lang={lang} />
                    </small>
                  </span>
                  <PriorityBadge priority={task.priority} lang={lang} />
                </button>
              ))}
            </div>
          ) : (
            <Empty
              title={tr('سررسیدی در پیش نیست', 'No upcoming deadlines')}
              icon={Inbox}
            />
          )}
        </Panel>
        <Panel
          title={tr('پیشرفت پروژه‌ها', 'Project progress')}
          icon={FolderOpen}
          action={
            <PageLink path="projects" className="icon-btn">
              <ArrowUpRight size={17} />
              <span className="sr-only">{tr('پروژه‌ها', 'Projects')}</span>
            </PageLink>
          }
        >
          <ProjectProgress />
        </Panel>
      </div>
      <Panel
        title={tr('فعالیت امروز', 'Today’s activity')}
        subtitle={tr(
          'آخرین تغییرات در فضای کاری',
          'The latest changes in your workspace',
        )}
        icon={Activity}
      >
        <Timeline />
      </Panel>
    </div>
  )
}

export function Analytics() {
  const { data, lang, tr, number, today } = useWorkspace()
  const [days, setDays] = useState(7)
  const log = data?.sessions ?? []
  const focused = log.reduce((total, item) => total + item.minutes, 0)
  const todayFocus = log
    .filter((session) => dateKey(new Date(session.date)) === today)
    .reduce((total, item) => total + item.minutes, 0)
  const counts = (
    ['done', 'progress', 'review', 'todo', 'backlog'] as const
  ).map((lane) => ({
    lane,
    count: data?.tasks.filter((task) => task.lane === lane).length ?? 0,
  }))
  const labels = {
    done: tr('انجام‌شده', 'Completed'),
    progress: tr('در حال انجام', 'In progress'),
    review: tr('در حال بررسی', 'Review'),
    todo: tr('برای انجام', 'To do'),
    backlog: tr('صف انتظار', 'Backlog'),
  }
  return (
    <>
      <Heading
        title={tr('تحلیل عملکرد', 'Analytics')}
        description={tr(
          'سرعت پیشرفت و الگوی تمرکز خود را ببینید.',
          'See your throughput and focus patterns.',
        )}
        icon={Activity}
      />
      <MetricCards />
      <div className="split-grid analytics-grid">
        <Panel
          title={tr('روند بهره‌وری', 'Productivity trend')}
          icon={ChartNoAxesCombined}
          action={
            <select
              aria-label={tr('بازه زمانی', 'Time range')}
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              {[7, 14, 30].map((value) => (
                <option key={value} value={value}>
                  {number(value)} {tr('روز اخیر', 'days')}
                </option>
              ))}
            </select>
          }
        >
          <ProductivityChart days={days} />
        </Panel>
        <Panel title={tr('توزیع مراحل', 'Board distribution')} icon={ListTodo}>
          <div className="project-progress-list">
            {counts.map(({ lane, count }, index) => (
              <div className="project-progress-item" key={lane}>
                <div>
                  <span>{labels[lane]}</span>
                  <strong>{data ? number(count) : '—'}</strong>
                </div>
                <Progress
                  value={
                    data?.tasks.length
                      ? Math.round((count / data.tasks.length) * 100)
                      : 0
                  }
                  tone={
                    (['mint', 'blue', 'amber', 'violet', 'rose'] as const)[
                      index
                    ]
                  }
                />
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <div className="split-grid">
        <Panel
          title={tr('پیشرفت پروژه‌ها', 'Project progress')}
          icon={FolderOpen}
        >
          <ProjectProgress />
        </Panel>
        <Panel title={tr('زمان تمرکز', 'Focus time')} icon={Timer}>
          <div className="focus-totals">
            <div>
              <strong>{data ? number(focused) : '—'}</strong>
              <small>{tr('دقیقه در مجموع', 'total minutes')}</small>
            </div>
            <div>
              <strong>{data ? number(todayFocus) : '—'}</strong>
              <small>{tr('دقیقه امروز', 'minutes today')}</small>
            </div>
            <div>
              <strong>{data ? number(log.length) : '—'}</strong>
              <small>{tr('جلسه کامل', 'completed sessions')}</small>
            </div>
          </div>
          {log.length > 0 && (
            <div className="deadline-list">
              {log.slice(0, 4).map((session) => (
                <div key={session.id} className="deadline">
                  <span>
                    {dateLabel(dateKey(new Date(session.date)), lang)}
                  </span>
                  <strong>
                    {number(session.minutes)} {tr('دقیقه', 'min')}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
