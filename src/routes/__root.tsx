import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { WorkspaceShell } from '../workspace/Shell'
import '@fontsource-variable/vazirmatn'
import '@fontsource-variable/manrope'

import '../styles.css'

const siteName = 'NEXORA — Intelligent Task OS'
const siteDescription =
  'نکسورا، فضای کاری یکپارچه برای مدیریت وظایف، برنامه‌ریزی پروژه‌ها و تمرکز بر کارهای مهم.'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: siteName,
      },
      {
        name: 'description',
        content: siteDescription,
      },
      {
        property: 'og:title',
        content: siteName,
      },
      {
        property: 'og:description',
        content: siteDescription,
      },
      {
        property: 'og:type',
        content: 'website',
      },
      {
        name: 'twitter:card',
        content: 'summary_large_image',
      },
    ],
    links: [
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/favicon.svg',
      },
    ],
  }),
  shellComponent: RootDocument,
  component: WorkspaceShell,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
