import { createContext, useContext } from 'react'
import type { Language, Task, Workspace } from './model'

export type TaskEditorInput = { task?: Task; defaults?: Partial<Task> }
export type Translate = (
  ...labels: [persian: string, english: string]
) => string
export type Confirm = {
  title: string
  description: string
  action: () => Promise<boolean>
}

export const WorkspaceContext = createContext<{
  data: Workspace | null
  saving: boolean
  lang: Language
  today: string
  at: Date
  tr: Translate
  notice: { message: string; error: boolean } | null
  number: (number: number) => string
  save: (
    change: (data: Workspace) => Workspace,
    message?: string,
  ) => Promise<boolean>
  openTask: (value?: TaskEditorInput) => void
  confirm: (value: Confirm) => void
  notify: (message: string, error?: boolean) => void
} | null>(null)

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('Workspace context is unavailable')
  return context
}
