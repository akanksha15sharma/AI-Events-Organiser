"use client"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, type FormEvent } from "react"
import { useWorkspace } from "./workspace-provider"
import { createDemoSession, protectedRouteTarget } from "./auth-model"
export function AuthScreen({ mode }: { mode: "sign-in" | "sign-up" }) {
  const { signIn, sessionReady, session } = useWorkspace(),
    router = useRouter(),
    params = useSearchParams(),
    [error, setError] = useState("")
  useEffect(() => {
    if (sessionReady && session) router.replace("/dashboard")
  }, [sessionReady, session, router])
  if (sessionReady && session) return null
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget),
      name = String(d.get("name") ?? "Occasio Guest").trim(),
      email = String(d.get("email") ?? "").trim()
    try {
      const session = createDemoSession(name, email)
      signIn(session.name, session.email)
      router.replace(protectedRouteTarget(params.get("next")))
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Enter a valid name and email address."
      )
    }
  }
  return (
    <div className="auth-content">
      <Link className="auth-brand" href="/">
        Occasio
      </Link>
      <section className="panel auth-card">
        <span className="demo-dot" /> Demo authentication · No password is
        stored or sent
        <h2>
          {mode === "sign-in" ? "Welcome back" : "Create your demo account"}
        </h2>
        <p>
          {mode === "sign-in"
            ? "Sign in to your Occasio workspace."
            : "Choose the name and email shown in your workspace."}
        </p>
        <form onSubmit={submit}>
          <label>
            Display name
            <input
              name="name"
              autoComplete="name"
              required
              maxLength={40}
              defaultValue={mode === "sign-in" ? "Occasio Guest" : ""}
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <button className="primary-button" type="submit">
            {mode === "sign-in" ? "Sign in" : "Create demo account"}
          </button>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </form>
        <small>
          This frontend demo creates a browser-only session. It does not verify
          identity.
        </small>
        <p>
          {mode === "sign-in" ? (
            <>
              New here? <Link href="/sign-up">Create an account</Link>
            </>
          ) : (
            <>
              Already set up? <Link href="/sign-in">Sign in</Link>
            </>
          )}
        </p>
      </section>
    </div>
  )
}
