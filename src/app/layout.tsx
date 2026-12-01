import type { Metadata } from "next"

import { ThemeProvider } from "@/components/providers/theme-provider"
import { RecordDialogs } from "@/features/management/record-dialogs"
import { CreateEventDialog } from "@/features/events/create-event-dialog"
import { PersistenceStatus } from "@/features/workspace/persistence-status"
import { EventDeleteDialog } from "@/features/events/event-delete-dialog"
import { WorkspaceNotice } from "@/features/workspace/workspace-notice"
import { WorkspaceProvider } from "@/features/workspace/workspace-provider"
import { siteConfig } from "@/config/site"

import "./globals.css"

export const metadata: Metadata = {
  applicationName: siteConfig.name,
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary",
    title: siteConfig.name,
    description: siteConfig.description,
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-svh font-sans antialiased">
        <ThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-4"
          >
            Skip to content
          </a>
          <WorkspaceProvider>
            {children}
            <CreateEventDialog />
            <EventDeleteDialog />
            <RecordDialogs />
            <PersistenceStatus />
            <WorkspaceNotice />
          </WorkspaceProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
