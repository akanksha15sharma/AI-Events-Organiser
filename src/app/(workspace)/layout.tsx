"use client"
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { useWorkspace } from "@/features/workspace/workspace-provider"
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { session, sessionReady } = useWorkspace(),
    router = useRouter(),
    pathname = usePathname()
  useEffect(() => {
    if (sessionReady && !session)
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`)
  }, [session, sessionReady, router, pathname])
  if (!sessionReady) return <DashboardShell>{children}</DashboardShell>
  if (!session)
    return (
      <main className="auth-loading">
        <h1>Redirecting to Sign In</h1>
      </main>
    )
  return <DashboardShell>{children}</DashboardShell>
}
