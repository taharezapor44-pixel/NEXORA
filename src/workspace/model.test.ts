import { describe, expect, it } from 'vitest'
import {
  dateKey,
  metrics,
  moveTask,
  productivity,
  shiftDate,
  streak,
  taskStatus,
  timerLeft,
  weekStart,
  workspaceSchema,
} from './model'
import { createWorkspace } from './seed'

describe('workspace model', () => {
  it('produces a valid editable starter workspace', () => {
    const workspace = createWorkspace()
    expect(workspaceSchema.safeParse(workspace).success).toBe(true)
    expect(metrics(workspace.tasks).done).toBe(
      workspace.tasks.filter((task) => !!task.completedAt).length,
    )
    expect(
      workspaceSchema.safeParse({
        ...workspace,
        tasks: [...workspace.tasks, workspace.tasks[0]],
      }).success,
    ).toBe(false)
  })

  it('completes and reopens tasks without leaving a stale completion date', () => {
    const task = createWorkspace().tasks[0]
    const completed = moveTask(task, 'done')
    expect(completed.completedAt).not.toBeNull()
    expect(moveTask(completed, 'done').completedAt).toBe(completed.completedAt)
    expect(moveTask(completed, 'review').completedAt).toBeNull()
    expect(taskStatus('review')).toBe('progress')
    expect(taskStatus('backlog')).toBe('todo')
  })

  it('derives deadlines, chart counts, and streaks from local dates', () => {
    const today = '2026-12-18'
    const now = new Date(`${today}T14:00:00`)
    const task = createWorkspace().tasks[0]
    const tasks = [
      {
        ...task,
        dueDate: today,
        dueTime: '12:00',
        createdAt: now.toISOString(),
      },
      {
        ...task,
        lane: 'done' as const,
        createdAt: now.toISOString(),
        completedAt: now.toISOString(),
      },
    ]
    expect(metrics(tasks, now)).toEqual({
      total: 2,
      done: 1,
      pending: 1,
      overdue: 1,
      rate: 50,
    })
    expect(productivity(tasks, today).at(-1)).toEqual({
      day: today,
      added: 2,
      done: 1,
    })
    expect(streak(tasks, shiftDate(today, 1))).toBe(1)
    expect(dateKey(now)).toBe(today)
    expect(weekStart(today, 'saturday')).toBe('2026-12-12')
    expect(weekStart(today, 'monday')).toBe('2026-12-14')
  })

  it('computes timer expiration from the saved wall clock, not browser ticks', () => {
    const timer = {
      id: crypto.randomUUID(),
      mode: 'work' as const,
      taskId: null,
      total: 60,
      remaining: 60,
      endsAt: '2026-12-18T12:01:00.000Z',
    }
    expect(timerLeft(timer, Date.parse('2026-12-18T12:00:28.200Z'))).toBe(32)
    expect(timerLeft(timer, Date.parse('2026-12-18T12:02:00.000Z'))).toBe(0)
    expect(timerLeft({ ...timer, endsAt: null, remaining: 23 })).toBe(23)
  })
})
