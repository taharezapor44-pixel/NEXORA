import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import {
  Box,
  Check,
  ChevronRight,
  Circle,
  Flag,
  Hexagon,
  Layers3,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { dateLabel, laneNames, overdue, priorityNames } from './model'
import type { Color, Lane, Language, Priority, Task } from './model'
import { useWorkspace } from './context'

export function Brand() {
  return (
    <div className="brand" dir="ltr">
      <span className="brand-icon">
        <Hexagon />
        <span>N</span>
      </span>
      <span>
        <strong>
          NEXORA<span>.</span>
        </strong>
        <small>INTELLIGENT TASK OS</small>
      </span>
    </div>
  )
}

export function Orbit() {
  return (
    <svg viewBox="0 0 550 244" className="orbit" aria-hidden="true">
      <defs>
        <radialGradient id="orb-a" cx="30%" cy="24%" r="76%">
          <stop stopColor="#c08cff" />
          <stop offset=".31" stopColor="#8456ec" />
          <stop offset=".57" stopColor="#3b2180" />
          <stop offset="1" stopColor="#100a25" />
        </radialGradient>
        <radialGradient id="orb-b" cx="22%" cy="24%" r="72%">
          <stop stopColor="#c082ff" stopOpacity=".45" />
          <stop offset="1" stopColor="#512dd1" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="orbit-stroke">
          <stop stopColor="#522f94" stopOpacity=".15" />
          <stop offset=".47" stopColor="#c89bff" />
          <stop offset="1" stopColor="#765deb" stopOpacity=".25" />
        </linearGradient>
        <pattern
          id="orbit-grid"
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M22 0H0v22"
            fill="none"
            stroke="#9d7df0"
            strokeOpacity=".12"
          />
        </pattern>
        <clipPath id="orb-clip">
          <circle cx="289" cy="119" r="72" />
        </clipPath>
      </defs>
      <path d="M0 0h550v244H0z" fill="url(#orbit-grid)" opacity=".5" />
      <ellipse
        cx="293"
        cy="125"
        rx="218"
        ry="134"
        fill="url(#orb-b)"
        opacity=".75"
      />
      <g fill="none" stroke="#8963dc" opacity=".32">
        <circle cx="289" cy="119" r="96" strokeDasharray="2 6" />
        <circle cx="289" cy="119" r="117" />
        <circle cx="289" cy="119" r="138" strokeDasharray="15 6 2 6" />
        <path d="M113 119h352m-176-112v224" opacity=".36" />
      </g>
      <ellipse
        cx="289"
        cy="119"
        rx="161"
        ry="39"
        fill="none"
        stroke="url(#orbit-stroke)"
        transform="rotate(-23 289 119)"
      />
      <circle
        cx="289"
        cy="119"
        r="72"
        fill="url(#orb-a)"
        stroke="#bc93ff"
        strokeOpacity=".66"
      />
      <g
        clipPath="url(#orb-clip)"
        fill="none"
        stroke="#d2b6ff"
        strokeOpacity=".23"
        transform="rotate(-24 289 119)"
      >
        <ellipse cx="289" cy="119" rx="59" ry="73" />
        <ellipse cx="289" cy="119" rx="44" ry="73" />
        <ellipse cx="289" cy="119" rx="24" ry="73" />
        <ellipse cx="289" cy="119" rx="6" ry="73" />
        <path d="M206 95q84 44 167 0m-167 20q84 45 167 0m-167 20q84 45 167 0m-167 20q84 45 167 0m-164-82q81 43 162 0m-154-18q73 38 147 0" />
      </g>
      <path
        d="M140 181c-8-23 48-69 133-103 85-35 160-43 173-22"
        fill="none"
        stroke="url(#orbit-stroke)"
        opacity=".62"
      />
      <path
        d="M141 183c12 20 88 13 172-21s141-79 132-101"
        fill="none"
        stroke="url(#orbit-stroke)"
        strokeWidth="1.25"
      />
      <g className="orbit-stars" fill="#cdb2ff">
        <circle cx="180" cy="178" r="3" />
        <circle cx="406" cy="103" r="2.5" />
        <circle cx="377" cy="40" r="2" />
        <circle cx="207" cy="55" r="1.5" />
        <circle cx="105" cy="95" r="1.5" />
        <circle cx="430" cy="153" r="1" />
        <circle cx="168" cy="108" r="1" />
        <circle cx="337" cy="224" r="1.5" />
        <path
          d="M454 83v12m-6-6h12M151 60v10m-5-5h10M393 186v10m-5-5h10"
          stroke="#cdb2ff"
          strokeWidth=".8"
        />
      </g>
    </svg>
  )
}

export function IconTile({
  icon: Icon,
  tone = 'violet',
}: {
  icon: LucideIcon
  tone?: Color
}) {
  return (
    <span className={`icon-tile ${tone}`}>
      <Icon size={18} />
    </span>
  )
}

export function Progress({
  value,
  tone = 'violet',
}: {
  value: number
  tone?: Color
}) {
  return (
    <div
      className={`progress-track ${tone}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${value}%` }} />
    </div>
  )
}

export function PriorityBadge({
  priority,
  lang,
}: {
  priority: Priority
  lang: Language
}) {
  return (
    <span className={`badge priority-${priority}`}>
      <Flag size={12} />
      {priorityNames[priority][lang === 'fa' ? 0 : 1]}
    </span>
  )
}

export function LaneBadge({ lane, lang }: { lane: Lane; lang: Language }) {
  return (
    <span className={`badge lane-${lane}`}>
      <i />
      {laneNames[lane][lang === 'fa' ? 0 : 1]}
    </span>
  )
}

export function Due({ task, lang }: { task: Task; lang: Language }) {
  return task.dueDate ? (
    <span className={overdue(task) ? 'late' : 'muted'}>
      {dateLabel(task.dueDate, lang)}
      {task.dueTime && (
        <>
          {' '}
          · <bdi>{task.dueTime}</bdi>
        </>
      )}
    </span>
  ) : (
    <span className="muted">—</span>
  )
}

export function CheckTask({
  done,
  onClick,
  label,
}: {
  done: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      className={`task-check${done ? ' checked' : ''}`}
      aria-label={label}
      aria-pressed={done}
      onClick={onClick}
    >
      {done ? <Check size={13} /> : <Circle size={19} />}
    </button>
  )
}

export function Heading({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description?: string
  action?: ReactNode
  icon: LucideIcon
}) {
  return (
    <header className="page-heading">
      <div className="page-heading-main">
        <IconTile icon={icon} />
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
      </div>
      {action}
    </header>
  )
}

export function Empty({
  title,
  detail,
  action,
  icon: Icon = Layers3,
}: {
  title: string
  detail?: string
  action?: ReactNode
  icon?: LucideIcon
}) {
  return (
    <div className="empty">
      <IconTile icon={Icon} />
      <strong>{title}</strong>
      {detail && <p>{detail}</p>}
      {action}
    </div>
  )
}

export function Panel({
  children,
  title,
  subtitle,
  icon: Icon = Box,
  action,
  className = '',
}: {
  children: ReactNode
  title: string
  subtitle?: string
  icon?: LucideIcon
  action?: ReactNode
  className?: string
}) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-heading">
        <div className="panel-title">
          <span className="panel-icon">
            <Icon size={17} />
          </span>
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

export function Dialog({
  title,
  children,
  onClose,
  closeLabel,
  drawer = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  closeLabel: string
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { notice } = useWorkspace()
  useEffect(() => {
    const node = ref.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={drawer ? 'dialog drawer' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="dialog-header">
        <h2 id={titleId}>{title}</h2>
        <button
          className="icon-btn"
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>
      {children}
      {notice?.error && (
        <p className="dialog-notice form-error" role="alert">
          {notice.message}
        </p>
      )}
    </dialog>
  )
}

export function TinyArrow() {
  return <ChevronRight className="tiny-arrow" size={15} />
}
