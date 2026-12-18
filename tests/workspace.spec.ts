import { expect, test } from '@playwright/test'
import { createWorkspace } from '../src/workspace/seed'
import type { Workspace } from '../src/workspace/model'

test('switches language, saves a task, survives reload, and moves it across the board', async ({
  page,
}) => {
  let snapshot = { revision: 0, data: createWorkspace() }
  await page.route('**/api/workspace', async (route) => {
    if (route.request().method() === 'PUT') {
      const payload = route.request().postDataJSON() as {
        revision: number
        data: Workspace
      }
      if (payload.revision !== snapshot.revision)
        return route.fulfill({ status: 409, json: { current: snapshot } })
      snapshot = { revision: snapshot.revision + 1, data: payload.data }
    }
    return route.fulfill({ json: snapshot })
  })

  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.getByRole('button', { name: 'Switch to English' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(
    page.getByRole('heading', { name: 'Welcome to NEXORA' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'New task', exact: true }).click()
  await page.getByLabel('Task title').fill('Send the final handoff')
  await page.getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('link', { name: 'Kanban board' }).click()
  await page.reload()
  await page
    .getByRole('combobox', { name: 'Move Send the final handoff' })
    .selectOption('done')
  await expect(
    page.getByRole('combobox', { name: 'Move Send the final handoff' }),
  ).toHaveValue('done')
  await expect
    .poll(
      () =>
        snapshot.data.tasks.find(
          (task) => task.title === 'Send the final handoff',
        )?.completedAt,
    )
    .not.toBeNull()
})
