import { useState } from 'react'
import {
  ArrowUpRight,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Zap,
} from 'lucide-react'
import { useWorkspace } from './context'
import {
  dateKey,
  dateLabel,
  defaultSettings,
  timerDisplay,
  timerLeft,
  titleFor,
} from './model'
import type { Timer as FocusTimer } from './model'
import { Empty, Heading, Panel } from './ui'
import { PageLink } from './Shell'

function useFocusActions() {
  const { data, at, save, tr } = useWorkspace()
  const timer = data?.timer
  const start = (mode: FocusTimer['mode'], taskId: string | null) => {
    if (timer?.endsAt)
      return save((workspace) =>
        workspace.timer?.id === timer.id
          ? {
              ...workspace,
              timer: { ...timer, endsAt: null, remaining: timerLeft(timer) },
            }
          : workspace,
      )
    return save(
      (workspace) => {
        const previous = workspace.timer
        if (previous?.endsAt) return workspace
        const total =
          (mode === 'work'
            ? workspace.settings.work
            : workspace.settings.rest) * 60
        const next = previous ?? {
          id: crypto.randomUUID(),
          taskId,
          mode,
          total,
          remaining: total,
          endsAt: null,
        }
        return {
          ...workspace,
          timer: {
            ...next,
            endsAt: new Date(Date.now() + next.remaining * 1000).toISOString(),
          },
        }
      },
      tr('زمان‌سنج فعال است.', 'Timer is running.'),
    )
  }
  const reset = () =>
    save(
      (workspace) => ({ ...workspace, timer: null }),
      tr('زمان‌سنج بازنشانی شد.', 'Timer reset.'),
    )
  return {
    timer,
    start,
    reset,
    left: timer ? timerLeft(timer, at.valueOf()) : undefined,
  }
}

function TimerRing({ seconds, total }: { seconds: number; total: number }) {
  return (
    <div className="timer-ring">
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r="59" className="timer-track" />
        <circle
          cx="64"
          cy="64"
          r="59"
          className="timer-progress"
          pathLength="100"
          strokeDasharray={`${Math.min(100, Math.max(0, (seconds / total) * 100))} 100`}
          transform="rotate(-90 64 64)"
        />
      </svg>
      <strong dir="ltr">{timerDisplay(seconds)}</strong>
    </div>
  )
}

export function FocusCard() {
  const { data, tr, saving } = useWorkspace()
  const { timer, start, left } = useFocusActions()
  const total =
    timer?.total ?? (data?.settings.work ?? defaultSettings.work) * 60
  return (
    <Panel
      className="focus-card"
      title={tr('حالت تمرکز', 'Focus mode')}
      icon={Zap}
      action={
        <PageLink path="focus" className="icon-btn">
          <ArrowUpRight size={17} />
          <span className="sr-only">{tr('حالت تمرکز', 'Focus mode')}</span>
        </PageLink>
      }
    >
      <div className="focus-card-content">
        <div>
          <strong>
            {timer?.mode === 'break'
              ? tr('استراحت کوتاه', 'Short break')
              : tr('زمان کار عمیق', 'Time for deep work')}
          </strong>
          <small>
            {tr(
              'روی یک کار متمرکز بمانید.',
              'Give one task your full attention.',
            )}
          </small>
          <button
            className="button primary"
            disabled={!data || saving}
            onClick={() =>
              void start(timer?.mode ?? 'work', timer?.taskId ?? null)
            }
          >
            {timer?.endsAt ? <Pause size={14} /> : <Play size={14} />}{' '}
            {timer?.endsAt
              ? tr('مکث', 'Pause')
              : timer
                ? tr('ادامه', 'Resume')
                : tr('شروع تمرکز', 'Start focus')}
          </button>
        </div>
        <TimerRing seconds={left ?? total} total={total} />
      </div>
    </Panel>
  )
}

export function Focus() {
  const { data, tr, lang, at, number, saving } = useWorkspace()
  const { timer, start, reset, left } = useFocusActions()
  const [mode, setMode] = useState<FocusTimer['mode']>('work')
  const [target, setTarget] = useState('')
  const actualMode = timer?.mode ?? mode
  const total =
    timer?.total ??
    (actualMode === 'work'
      ? (data?.settings.work ?? defaultSettings.work)
      : (data?.settings.rest ?? defaultSettings.rest)) * 60
  const sessions = data?.sessions ?? []
  const targets =
    data?.tasks.filter(
      (task) => task.lane !== 'done' || task.id === timer?.taskId,
    ) ?? []
  return (
    <>
      <Heading
        title={tr('حالت تمرکز', 'Focus mode')}
        description={tr(
          'زمانی مشخص فقط برای مهم‌ترین کار پیشِ رو.',
          'Set aside uninterrupted time for what matters next.',
        )}
        icon={Timer}
      />
      <div className="split-grid focus-layout">
        <section className="panel focus-room">
          <div className="mode-switch">
            <button
              className={actualMode === 'work' ? 'selected' : ''}
              disabled={!!timer}
              onClick={() => setMode('work')}
            >
              <Zap size={16} />
              {tr('تمرکز', 'Focus')}
            </button>
            <button
              className={actualMode === 'break' ? 'selected' : ''}
              disabled={!!timer}
              onClick={() => setMode('break')}
            >
              <Coffee size={16} />
              {tr('استراحت', 'Break')}
            </button>
          </div>
          <TimerRing seconds={left ?? total} total={total} />
          <label className="focus-target">
            {tr('وظیفه جلسه (اختیاری)', 'Session task (optional)')}
            <select
              value={timer ? (timer.taskId ?? '') : target}
              disabled={!!timer || actualMode === 'break' || !data}
              onChange={(event) => setTarget(event.target.value)}
            >
              <option value="">
                {tr('بدون وظیفه خاص', 'No specific task')}
              </option>
              {targets.map((task) => (
                <option key={task.id} value={task.id}>
                  {titleFor(task, lang)}
                </option>
              ))}
            </select>
          </label>
          <div className="inline-fields">
            <button
              className="button primary"
              disabled={!data || saving || left === 0}
              onClick={() =>
                void start(
                  actualMode,
                  actualMode === 'work' ? target || null : null,
                )
              }
            >
              {timer?.endsAt ? <Pause size={16} /> : <Play size={16} />}{' '}
              {timer?.endsAt
                ? tr('مکث', 'Pause')
                : timer
                  ? tr('ادامه جلسه', 'Resume session')
                  : tr('شروع جلسه', 'Start session')}
            </button>
            <button
              className="button secondary"
              disabled={!timer || saving}
              onClick={() => void reset()}
            >
              <RotateCcw size={16} />
              {tr('بازنشانی', 'Reset')}
            </button>
          </div>
        </section>
        <Panel
          title={tr('جلسه‌های اخیر', 'Recent sessions')}
          subtitle={tr(
            'فقط جلسه‌های کامل تمرکز ثبت می‌شوند.',
            'Only finished focus sessions are recorded.',
          )}
          icon={Timer}
        >
          <div className="focus-totals">
            <div>
              <strong>
                {number(
                  sessions
                    .filter(
                      (session) =>
                        dateKey(new Date(session.date)) === dateKey(at),
                    )
                    .reduce((sum, session) => sum + session.minutes, 0),
                )}
              </strong>
              <small>{tr('دقیقه امروز', 'minutes today')}</small>
            </div>
            <div>
              <strong>{number(sessions.length)}</strong>
              <small>{tr('جلسه کامل', 'finished sessions')}</small>
            </div>
          </div>
          {sessions.length ? (
            <div className="deadline-list">
              {sessions.slice(0, 8).map((session) => {
                const task = data?.tasks.find(
                  (item) => item.id === session.taskId,
                )
                return (
                  <div className="deadline" key={session.id}>
                    <span>
                      <strong>
                        {task
                          ? titleFor(task, lang)
                          : tr('جلسه تمرکز', 'Focus session')}
                      </strong>
                      <small>
                        {dateLabel(dateKey(new Date(session.date)), lang)}
                      </small>
                    </span>
                    <span className="badge lane-progress">
                      {number(session.minutes)} {tr('دقیقه', 'min')}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <Empty
              icon={Timer}
              title={tr('هنوز جلسه‌ای ثبت نشده', 'No completed sessions yet')}
            />
          )}
        </Panel>
      </div>
    </>
  )
}
