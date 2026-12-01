export type DemoSession = { name: string; email: string }
export const DEMO_SESSION_KEY = "occasio.demo-session"
export function parseDemoSession(raw: string | null): DemoSession | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw)
    if (
      typeof v.name !== "string" ||
      !v.name.trim() ||
      typeof v.email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(v.email)
    )
      return null
    return { name: v.name.trim(), email: v.email.trim().toLowerCase() }
  } catch {
    return null
  }
}
export function createDemoSession(name: string, email: string): DemoSession {
  const session = parseDemoSession(JSON.stringify({ name, email }))
  if (!session) throw new Error("Enter a name and valid email address.")
  return session
}
export function protectedRouteTarget(path: string | null) {
  return path?.startsWith("/") && !path.startsWith("//") ? path : "/dashboard"
}
export function restoreDemoSession(storage: {
  getItem: (key: string) => string | null
}) {
  return parseDemoSession(storage.getItem(DEMO_SESSION_KEY))
}
export function signOutDemo(storage: { removeItem: (key: string) => void }) {
  storage.removeItem(DEMO_SESSION_KEY)
}
export function synchronizeProfile<T extends { name: string; email: string }>(
  profile: T,
  session: DemoSession
): T {
  return { ...profile, name: session.name, email: session.email }
}
