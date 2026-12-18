import { z } from 'zod'

export const lanes = ['backlog', 'todo', 'progress', 'review', 'done'] as const
export const priorities = ['low', 'medium', 'high', 'urgent'] as const
export const colors = ['violet', 'blue', 'mint', 'amber', 'rose'] as const
export const languages = ['fa', 'en'] as const
export const dayPattern = /^\d{4}-\d{2}-\d{2}$/
const daySchema = z
  .string()
  .regex(dayPattern)
  .refine((value) => {
    const date = new Date(`${value}T12:00:00Z`)
    return (
      Number.isFinite(date.valueOf()) &&
      date.toISOString().slice(0, 10) === value
    )
  })
const instant = z.iso.datetime()
const id = z.uuid()
const title = z.string().trim().min(1).max(140)
const example = { exampleTitle: z.string().max(140).optional() }

export const taskSchema = z
  .object({
    id,
    title,
    ...example,
    description: z.string().max(5000),
    priority: z.enum(priorities),
    lane: z.enum(lanes),
    dueDate: daySchema.nullable(),
    dueTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable(),
    reminder: instant.nullable(),
    projectId: id.nullable(),
    tags: z.array(z.string().trim().min(1).max(32)).max(12),
    subtasks: z.array(z.object({ id, title, done: z.boolean() })).max(60),
    estimate: z.number().int().min(0).max(14400),
    createdAt: instant,
    completedAt: instant.nullable(),
  })
  .refine(
    (task) =>
      (!task.dueTime || !!task.dueDate) &&
      (task.lane === 'done') === !!task.completedAt,
  )

const projectSchema = z.object({
  id,
  title,
  ...example,
  description: z.string().max(1000),
  color: z.enum(colors),
  createdAt: instant,
})
const noteSchema = z.object({
  id,
  title,
  ...example,
  body: z.string().max(20000),
  updatedAt: instant,
  pinned: z.boolean(),
})
const activitySchema = z.object({
  id,
  title,
  ...example,
  date: instant,
  kind: z.enum([
    'created',
    'completed',
    'moved',
    'deleted',
    'project',
    'note',
    'focus',
  ]),
})
const timerSchema = z
  .object({
    id,
    taskId: id.nullable(),
    mode: z.enum(['work', 'break']),
    total: z.number().int().min(60).max(7200),
    remaining: z.number().int().min(0).max(7200),
    endsAt: instant.nullable(),
  })
  .refine((timer) => timer.remaining <= timer.total)

export const workspaceSchema = z
  .object({
    tasks: z.array(taskSchema).max(1500),
    projects: z.array(projectSchema).max(250),
    notes: z.array(noteSchema).max(300),
    activity: z.array(activitySchema).max(80),
    sessions: z
      .array(
        z.object({
          id,
          taskId: id.nullable(),
          minutes: z.number().int().min(1).max(120),
          date: instant,
        }),
      )
      .max(1500),
    timer: timerSchema.nullable(),
    settings: z.object({
      language: z.enum(languages),
      name: z.string().trim().max(60),
      work: z.number().int().min(1).max(120),
      rest: z.number().int().min(1).max(60),
      start: z.enum(['saturday', 'monday']),
    }),
  })
  .superRefine((data, context) => {
    for (const records of [
      data.tasks,
      data.projects,
      data.notes,
      data.activity,
      data.sessions,
    ]) {
      if (new Set(records.map((record) => record.id)).size !== records.length)
        context.addIssue({ code: 'custom', message: 'Duplicate record' })
    }
    const projectIds = new Set(data.projects.map((project) => project.id))
    if (
      data.tasks.some(
        (task) => task.projectId && !projectIds.has(task.projectId),
      )
    )
      context.addIssue({
        code: 'custom',
        path: ['tasks'],
        message: 'Unknown project',
      })
  })

export type Workspace = z.infer<typeof workspaceSchema>
export type Task = z.infer<typeof taskSchema>
export type Project = z.infer<typeof projectSchema>
export type Note = z.infer<typeof noteSchema>
export type Activity = z.infer<typeof activitySchema>
export type Timer = z.infer<typeof timerSchema>
export type Language = (typeof languages)[number]
export type Lane = (typeof lanes)[number]
export type Priority = (typeof priorities)[number]
export type Color = (typeof colors)[number]

export const laneNames = {
  backlog: ['صف انتظار', 'Backlog'],
  todo: ['برای انجام', 'To do'],
  progress: ['در حال انجام', 'In progress'],
  review: ['در حال بررسی', 'Review'],
  done: ['انجام‌شده', 'Completed'],
} as const
export const priorityNames = {
  low: ['کم', 'Low'],
  medium: ['متوسط', 'Medium'],
  high: ['زیاد', 'High'],
  urgent: ['فوری', 'Urgent'],
} as const
export const priorityWeight = { low: 0, medium: 1, high: 2, urgent: 3 }
export const taskStatus = (lane: Lane) =>
  lane === 'done'
    ? 'done'
    : lane === 'progress' || lane === 'review'
      ? 'progress'
      : 'todo'
export const defaultSettings: Workspace['settings'] = {
  language: 'fa',
  name: '',
  work: 25,
  rest: 5,
  start: 'saturday',
}

export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const localDate = (day: string) => new Date(`${day}T12:00:00`)
export const shiftDate = (day: string, offset: number) => {
  const date = localDate(day)
  date.setDate(date.getDate() + offset)
  return dateKey(date)
}
export const dayOfInstant = (instant: string) => dateKey(new Date(instant))
export const weekStart = (day: string, start: Workspace['settings']['start']) =>
  shiftDate(
    day,
    -((localDate(day).getDay() - (start === 'saturday' ? 6 : 1) + 7) % 7),
  )
export const dateLabel = (
  day: string,
  language: Language,
  options?: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat(
    language === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US',
    options ?? { month: 'short', day: 'numeric' },
  ).format(localDate(day))
export const timeLabel = (instant: string, language: Language) =>
  new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(instant))
export const overdue = (task: Task, at = new Date()) =>
  task.lane !== 'done' &&
  !!task.dueDate &&
  (task.dueDate < dateKey(at) ||
    (!!task.dueTime &&
      new Date(`${task.dueDate}T${task.dueTime}`).valueOf() < at.valueOf()))
export const deadlineOrder = (first: Task, second: Task) =>
  `${first.dueDate ?? '9999-12-31'}T${first.dueTime ?? '23:59'}`.localeCompare(
    `${second.dueDate ?? '9999-12-31'}T${second.dueTime ?? '23:59'}`,
  )
export const titleFor = (
  item: { title: string; exampleTitle?: string },
  language: Language,
) => (language === 'en' && item.exampleTitle ? item.exampleTitle : item.title)

export function moveTask(task: Task, lane: Lane): Task {
  return {
    ...task,
    lane,
    completedAt:
      lane === 'done' ? (task.completedAt ?? new Date().toISOString()) : null,
  }
}

export function record(
  data: Workspace,
  kind: Activity['kind'],
  item: { title: string; exampleTitle?: string },
): Workspace {
  return {
    ...data,
    activity: [
      {
        id: crypto.randomUUID(),
        kind,
        title: item.title,
        exampleTitle: item.exampleTitle,
        date: new Date().toISOString(),
      },
      ...data.activity,
    ].slice(0, 80),
  }
}

export function metrics(tasks: Task[], now = new Date()) {
  const done = tasks.filter((task) => task.lane === 'done').length
  return {
    total: tasks.length,
    done,
    pending: tasks.length - done,
    overdue: tasks.filter((task) => overdue(task, now)).length,
    rate: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
  }
}

export function productivity(tasks: Task[], today: string, days = 7) {
  const result = Array.from({ length: days }, (_, index) => ({
    day: shiftDate(today, index + 1 - days),
    added: 0,
    done: 0,
  }))
  const counts = new Map(result.map((item) => [item.day, item]))
  for (const task of tasks) {
    const added = counts.get(dayOfInstant(task.createdAt))
    const done = task.completedAt
      ? counts.get(dayOfInstant(task.completedAt))
      : undefined
    if (added) added.added++
    if (done) done.done++
  }
  return result
}

export function streak(tasks: Task[], today: string) {
  const days = new Set(
    tasks.flatMap((task) =>
      task.completedAt ? [dayOfInstant(task.completedAt)] : [],
    ),
  )
  let cursor = days.has(today) ? today : shiftDate(today, -1)
  let length = 0
  while (days.has(cursor)) {
    length++
    cursor = shiftDate(cursor, -1)
  }
  return length
}

export const timerLeft = (timer: Timer, now = Date.now()) =>
  timer.endsAt
    ? Math.max(0, Math.ceil((Date.parse(timer.endsAt) - now) / 1000))
    : timer.remaining
export const timerDisplay = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
