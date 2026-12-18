import { createFileRoute } from '@tanstack/react-router'
import { Compass } from 'lucide-react'
import { Analytics } from '../workspace/Dashboard'
import { Focus } from '../workspace/Focus'
import { Notes, Projects, Settings } from '../workspace/Library'
import { Board, Calendar, Planner } from '../workspace/Planning'
import { PageLink } from '../workspace/Shell'
import { Tasks } from '../workspace/Tasks'
import { useWorkspace } from '../workspace/context'
import { Empty } from '../workspace/ui'

export const Route = createFileRoute('/$section')({ component: SectionPage })

const pages = {
  tasks: Tasks,
  projects: Projects,
  board: Board,
  calendar: Calendar,
  planner: Planner,
  focus: Focus,
  analytics: Analytics,
  notes: Notes,
  settings: Settings,
}

function SectionPage() {
  const { section } = Route.useParams()
  const { tr } = useWorkspace()
  const Page = Object.hasOwn(pages, section)
    ? pages[section as keyof typeof pages]
    : null
  return Page ? (
    <Page />
  ) : (
    <div className="panel">
      <Empty
        icon={Compass}
        title={tr('صفحه پیدا نشد', 'Page not found')}
        action={
          <PageLink path="" className="button primary">
            {tr('بازگشت به نمای کلی', 'Back to overview')}
          </PageLink>
        }
      />
    </div>
  )
}
