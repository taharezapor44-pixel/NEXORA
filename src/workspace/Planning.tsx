import { useState } from 'react'
import {
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Plus,
} from 'lucide-react'
import { useWorkspace } from './context'
import {
  dateLabel,
  deadlineOrder,
  laneNames,
  lanes,
  localDate,
  shiftDate,
  titleFor,
  weekStart,
} from './model'
import type { Lane, Task } from './model'
import { useTaskActions } from './Tasks'
import { Due, Empty, Heading, PriorityBadge } from './ui'

export function Board() {
  const { data, lang, tr, number, saving, openTask } = useWorkspace()
  const { move } = useTaskActions()
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<Lane | null>(null)
  const [projectId, setProjectId] = useState('')
  const [query, setQuery] = useState('')
  const tasks = (data?.tasks ?? []).filter(
    (task) =>
      (!projectId ||
        (projectId === 'none'
          ? !task.projectId
          : task.projectId === projectId)) &&
      [task.title, task.exampleTitle, ...task.tags].some((value) =>
        value?.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  )
  return (
    <>
      <Heading
        title={tr('برد کانبان', 'Kanban board')}
        description={tr(
          'وظایف را جابه‌جا کنید تا جریان کار مشخص باشد.',
          'Move tasks across stages to see work in motion.',
        )}
        icon={FolderKanban}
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
      <div className="board-toolbar">
        <input
          aria-label={tr('جستجوی وظایف', 'Search tasks')}
          placeholder={tr('یافتن کارت…', 'Find a card…')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label={tr('فیلتر پروژه', 'Project filter')}
          value={projectId}
          onChange={(event) => setProjectId(event.target.value)}
        >
          <option value="">{tr('همه پروژه‌ها', 'All projects')}</option>
          <option value="none">{tr('بدون پروژه', 'No project')}</option>
          {data?.projects.map((item) => (
            <option key={item.id} value={item.id}>
              {titleFor(item, lang)}
            </option>
          ))}
        </select>
      </div>
      {!data ? (
        <div className="skeleton large" />
      ) : (
        <div className="board-scroll">
          <div className="board">
            {lanes.map((lane) => {
              const group = tasks.filter((task) => task.lane === lane)
              return (
                <section
                  key={lane}
                  className={`board-column ${over === lane ? 'drag-over' : ''}`}
                  onDragOver={(event) => {
                    if (!dragging || saving) return
                    event.preventDefault()
                    event.dataTransfer.dropEffect = 'move'
                    setOver(lane)
                  }}
                  onDragLeave={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                      )
                    )
                      setOver((value) => (value === lane ? null : value))
                  }}
                  onDrop={(event) => {
                    event.preventDefault()
                    const item = data.tasks.find((task) => task.id === dragging)
                    setOver(null)
                    setDragging(null)
                    if (item && item.lane !== lane) void move(item, lane)
                  }}
                >
                  <header>
                    <span className={`board-dot lane-${lane}`} />
                    <h2>{tr(...laneNames[lane])}</h2>
                    <span className="section-chip">{number(group.length)}</span>
                    <button
                      className="icon-btn"
                      aria-label={`${tr('افزودن به', 'Add to')} ${tr(...laneNames[lane])}`}
                      onClick={() =>
                        openTask({
                          defaults: {
                            lane,
                            projectId:
                              projectId && projectId !== 'none'
                                ? projectId
                                : null,
                          },
                        })
                      }
                    >
                      <Plus size={17} />
                    </button>
                  </header>
                  {group.map((task) => {
                    const project = data.projects.find(
                      (item) => item.id === task.projectId,
                    )
                    return (
                      <article
                        className={`board-card${dragging === task.id ? ' dragging' : ''}`}
                        key={task.id}
                        draggable={!saving}
                        onDragStart={(event) => {
                          event.dataTransfer.setData('text/plain', task.id)
                          event.dataTransfer.effectAllowed = 'move'
                          setDragging(task.id)
                        }}
                        onDragEnd={() => {
                          setDragging(null)
                          setOver(null)
                        }}
                      >
                        <div>
                          <PriorityBadge priority={task.priority} lang={lang} />
                          <Due task={task} lang={lang} />
                        </div>
                        <button
                          className="task-title"
                          onClick={() => openTask({ task })}
                        >
                          {titleFor(task, lang)}
                        </button>
                        {project && (
                          <span className={`project-label ${project.color}`}>
                            <i />
                            {titleFor(project, lang)}
                          </span>
                        )}
                        {task.tags.length > 0 && (
                          <div className="board-tags">
                            {task.tags.map((tag) => (
                              <span className="section-chip" key={tag}>
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <select
                          aria-label={`${tr('انتقال', 'Move')} ${titleFor(task, lang)}`}
                          disabled={saving}
                          value={task.lane}
                          onChange={(event) =>
                            void move(task, event.target.value as Lane)
                          }
                        >
                          {lanes.map((value) => (
                            <option key={value} value={value}>
                              {tr(...laneNames[value])}
                            </option>
                          ))}
                        </select>
                      </article>
                    )
                  })}
                  {!group.length && (
                    <button
                      className="board-empty"
                      onClick={() => openTask({ defaults: { lane } })}
                    >
                      <Plus size={15} />
                      {tr('افزودن وظیفه', 'Add a task')}
                    </button>
                  )}
                </section>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}

function useSchedule() {
  const { data, today, lang, tr, openTask, save } = useWorkspace()
  const dateTasks = (day: string) =>
    (data?.tasks ?? [])
      .filter((task) => task.dueDate === day)
      .sort(deadlineOrder)
  const add = (dueDate: string) => openTask({ defaults: { dueDate } })
  const reschedule = (task: Task, date: string) =>
    save(
      (workspace) => ({
        ...workspace,
        tasks: workspace.tasks.map((item) =>
          item.id === task.id ? { ...item, dueDate: date } : item,
        ),
      }),
      tr('تاریخ وظیفه تغییر کرد.', 'Task rescheduled.'),
    )
  return { data, today, lang, tr, openTask, dateTasks, add, reschedule }
}

function monthStart(day: string, language: 'fa' | 'en') {
  const dayPart = Intl.DateTimeFormat(
    language === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US',
    { day: 'numeric', numberingSystem: 'latn' },
  )
    .formatToParts(localDate(day))
    .find((part) => part.type === 'day')
  return shiftDate(day, 1 - Number(dayPart?.value ?? 1))
}

export function Calendar() {
  const { data, today, lang, tr, openTask, dateTasks, add } = useSchedule()
  const [cursor, setCursor] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const first = monthStart(cursor ?? today, lang)
  const start = weekStart(first, data?.settings.start ?? 'saturday')
  const next = monthStart(shiftDate(first, 32), lang)
  const cells =
    Math.ceil(
      Math.round(
        (localDate(next).valueOf() - localDate(start).valueOf()) / 86400000,
      ) / 7,
    ) * 7
  const chosen = selected ?? today
  const chosenTasks = dateTasks(chosen)
  const Back = lang === 'fa' ? ChevronRight : ChevronLeft
  const Forward = lang === 'fa' ? ChevronLeft : ChevronRight
  return (
    <>
      <Heading
        title={tr('تقویم', 'Calendar')}
        description={tr(
          'تصویری روشن از زمان‌بندی و سررسید وظایف.',
          'A clear view of scheduled work and deadlines.',
        )}
        icon={CalendarDays}
        action={
          <button
            className="button primary"
            onClick={() => add(chosen)}
            disabled={!data}
          >
            <Plus size={17} />
            {tr('وظیفه جدید', 'New task')}
          </button>
        }
      />
      <section className="panel schedule-panel">
        <header className="schedule-header">
          <h2>
            {data
              ? dateLabel(first, lang, { month: 'long', year: 'numeric' })
              : '—'}
          </h2>
          <div>
            <button
              className="icon-btn"
              onClick={() => setCursor(shiftDate(first, -1))}
              aria-label={tr('ماه قبل', 'Previous month')}
            >
              <Back size={18} />
            </button>
            <button
              className="button secondary"
              onClick={() => {
                setCursor(null)
                setSelected(null)
              }}
            >
              {tr('امروز', 'Today')}
            </button>
            <button
              className="icon-btn"
              onClick={() => setCursor(next)}
              aria-label={tr('ماه بعد', 'Next month')}
            >
              <Forward size={18} />
            </button>
          </div>
        </header>
        {data && (
          <>
            <div className="calendar-grid">
              {Array.from({ length: 7 }, (_, index) => (
                <span className="day-name" key={index}>
                  {dateLabel(shiftDate(start, index), lang, {
                    weekday: 'short',
                  })}
                </span>
              ))}
              {Array.from({ length: cells }, (_, index) => {
                const day = shiftDate(start, index)
                const tasks = dateTasks(day)
                return (
                  <button
                    className={`calendar-day ${day === chosen ? 'chosen' : ''} ${day === today ? 'calendar-today' : ''} ${day < first || day >= next ? 'outside' : ''}`}
                    key={day}
                    onClick={() => setSelected(day)}
                    aria-pressed={day === chosen}
                    aria-label={dateLabel(day, lang, { dateStyle: 'full' })}
                  >
                    <span>{dateLabel(day, lang, { day: 'numeric' })}</span>
                    <span className="calendar-previews">
                      {tasks.slice(0, 2).map((task) => (
                        <span
                          className={`calendar-preview priority-${task.priority}`}
                          key={task.id}
                        >
                          {titleFor(task, lang)}
                        </span>
                      ))}
                      {tasks.length > 2 && <small>+{tasks.length - 2}</small>}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="calendar-agenda">
              <header>
                <strong>
                  {dateLabel(chosen, lang, { dateStyle: 'full' })}
                </strong>
                <button className="button quiet" onClick={() => add(chosen)}>
                  <Plus size={16} />
                  {tr('افزودن وظیفه', 'Add task')}
                </button>
              </header>
              {chosenTasks.length ? (
                chosenTasks.map((task) => (
                  <button
                    className="result-row"
                    key={task.id}
                    onClick={() => openTask({ task })}
                  >
                    <span>{titleFor(task, lang)}</span>
                    <PriorityBadge priority={task.priority} lang={lang} />
                    <Due task={task} lang={lang} />
                  </button>
                ))
              ) : (
                <p className="muted">
                  {tr(
                    'وظیفه‌ای برای این روز ثبت نشده است.',
                    'No tasks scheduled for this day.',
                  )}
                </p>
              )}
            </div>
          </>
        )}
      </section>
    </>
  )
}

export function Planner() {
  const { data, today, lang, tr, openTask, dateTasks, add, reschedule } =
    useSchedule()
  const [week, setWeek] = useState(0)
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const start = shiftDate(
    weekStart(today, data?.settings.start ?? 'saturday'),
    week * 7,
  )
  const end = shiftDate(start, 6)
  const Back = lang === 'fa' ? ChevronRight : ChevronLeft
  const Forward = lang === 'fa' ? ChevronLeft : ChevronRight
  const unscheduled = (data?.tasks ?? []).filter(
    (task) => !task.dueDate && task.lane !== 'done',
  )
  const row = (task: Task) => (
    <button
      className={`planner-task priority-${task.priority}`}
      draggable
      key={task.id}
      onDragStart={(event) => {
        setDragging(task.id)
        event.dataTransfer.setData('text/plain', task.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      onDragEnd={() => {
        setDragging(null)
        setOver(null)
      }}
      onClick={() => openTask({ task })}
    >
      <strong>{titleFor(task, lang)}</strong>
      <small>
        {task.dueTime ||
          (task.projectId &&
          data?.projects.find((project) => project.id === task.projectId)
            ? titleFor(
                data.projects.find((project) => project.id === task.projectId)!,
                lang,
              )
            : tr('تنظیم زمان', 'Set schedule'))}
      </small>
    </button>
  )
  return (
    <>
      <Heading
        title={tr('برنامه‌ریز هفتگی', 'Weekly planner')}
        description={tr(
          'هفته خود را طراحی کنید و به هر کار زمان اختصاص دهید.',
          'Shape your week and make time for the work ahead.',
        )}
        icon={CalendarRange}
      />
      <section className="panel schedule-panel">
        <header className="schedule-header">
          <h2>
            {data ? `${dateLabel(start, lang)} — ${dateLabel(end, lang)}` : '—'}
          </h2>
          <div>
            <button
              className="icon-btn"
              onClick={() => setWeek(week - 1)}
              aria-label={tr('هفته قبل', 'Previous week')}
            >
              <Back size={18} />
            </button>
            <button className="button secondary" onClick={() => setWeek(0)}>
              {tr('این هفته', 'This week')}
            </button>
            <button
              className="icon-btn"
              onClick={() => setWeek(week + 1)}
              aria-label={tr('هفته بعد', 'Next week')}
            >
              <Forward size={18} />
            </button>
          </div>
        </header>
        {data && (
          <div className="planner-grid">
            {Array.from({ length: 7 }, (_, index) => {
              const day = shiftDate(start, index)
              return (
                <section
                  key={day}
                  className={`${day === today ? 'planner-today' : ''} ${over === day ? 'drag-over' : ''}`}
                  onDragOver={(event) => {
                    if (dragging) {
                      event.preventDefault()
                      setOver(day)
                    }
                  }}
                  onDragLeave={(event) => {
                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                      )
                    )
                      setOver((value) => (value === day ? null : value))
                  }}
                  onDrop={(event) => {
                    event.preventDefault()
                    const task = data.tasks.find((item) => item.id === dragging)
                    if (task) void reschedule(task, day)
                    setDragging(null)
                    setOver(null)
                  }}
                >
                  <header>
                    <div>
                      <strong>
                        {dateLabel(day, lang, { weekday: 'long' })}
                      </strong>
                      <small>{dateLabel(day, lang)}</small>
                    </div>
                    <button
                      className="icon-btn"
                      onClick={() => add(day)}
                      aria-label={tr('افزودن برای این روز', 'Add for this day')}
                    >
                      <Plus size={16} />
                    </button>
                  </header>
                  <div>{dateTasks(day).map(row)}</div>
                </section>
              )
            })}
          </div>
        )}
      </section>
      <section className="panel unscheduled">
        <h2>{tr('بدون برنامه', 'Unscheduled')}</h2>
        {unscheduled.length ? (
          <div>{unscheduled.map(row)}</div>
        ) : (
          <Empty
            title={tr('همه وظایف زمان‌بندی شده‌اند', 'No unscheduled tasks')}
            icon={CalendarRange}
          />
        )}
      </section>
    </>
  )
}
