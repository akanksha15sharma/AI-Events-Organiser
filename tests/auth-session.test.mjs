import test from "node:test"
import assert from "node:assert/strict"
import {
  createDemoSession,
  parseDemoSession,
  restoreDemoSession,
  signOutDemo,
  synchronizeProfile,
  protectedRouteTarget,
  DEMO_SESSION_KEY,
} from "../src/features/workspace/auth-model.ts"
test("demo session creation, persistence restore, sign out and profile sync never include passwords", () => {
  const memory = new Map()
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  }
  const session = createDemoSession("Ada Lovelace", "ADA@EXAMPLE.COM")
  storage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  assert.deepEqual(restoreDemoSession(storage), {
    name: "Ada Lovelace",
    email: "ada@example.com",
  })
  assert.deepEqual(
    synchronizeProfile(
      { name: "Old", email: "old@example.com", reminders: true },
      session
    ),
    { name: "Ada Lovelace", email: "ada@example.com", reminders: true }
  )
  assert.equal(memory.get(DEMO_SESSION_KEY).includes("password"), false)
  signOutDemo(storage)
  assert.equal(restoreDemoSession(storage), null)
  assert.equal(parseDemoSession('{"name":" ","email":"x"}'), null)
})
test("protected route redirects preserve safe internal destinations only", () => {
  assert.equal(protectedRouteTarget("/budget"), "/budget")
  assert.equal(protectedRouteTarget("//outside.example"), "/dashboard")
  assert.equal(protectedRouteTarget(null), "/dashboard")
})
