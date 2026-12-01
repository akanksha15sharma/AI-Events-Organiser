import { Suspense } from "react"
import { AuthScreen } from "@/features/workspace/auth-screen"
export const metadata = { title: "Sign up" }
import Link from "next/link"
export default function Page() {
  return (
    <main id="main-content" className="auth-page">
      <h1 className="sr-only">Sign up for Occasio</h1>
      <nav className="sr-only" aria-label="Workspace routes">
        {[
          "dashboard",
          "events",
          "calendar",
          "ai-planner",
          "attendees",
          "tasks",
          "budget",
          "settings",
        ].map((route) => (
          <Link key={route} href={`/${route}`}>
            {route}
          </Link>
        ))}
      </nav>
      <Suspense>
        <AuthScreen mode="sign-up" />
      </Suspense>
    </main>
  )
}
