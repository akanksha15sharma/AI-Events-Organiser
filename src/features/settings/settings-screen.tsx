"use client"
import { useState, type FormEvent } from "react"
import { Check, Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
export function SettingsScreen() {
  const { profile, setProfile, hydrated } = useWorkspace()
  const { setTheme } = useTheme()
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get("name")).trim()
    if (!name) return
    try {
      setProfile({
        name,
        email: String(data.get("email")).trim(),
        reminders: data.has("reminders"),
      })
      setSaved(true)
      setError("")
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Preferences could not be saved."
      )
    }
  }
  return (
    <>
      <PageHeading
        title="Make yourself at home"
        description="A few preferences to make this workspace feel like yours."
      />
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Your profile</h2>
              <p>The person behind the memorable experiences.</p>
            </div>
          </div>
          <form
            key={hydrated ? "loaded" : "loading"}
            className="settings-form"
            onSubmit={save}
            onChange={() => setSaved(false)}
          >
            <label>
              Display name
              <input
                name="name"
                required
                maxLength={40}
                defaultValue={profile.name}
                pattern=".*\S.*"
              />
            </label>
            <label>
              Email address
              <input
                name="email"
                required
                type="email"
                maxLength={254}
                defaultValue={profile.email}
              />
            </label>
            <label className="checkbox-setting">
              <input
                name="reminders"
                type="checkbox"
                defaultChecked={profile.reminders}
              />
              <span>
                <strong>Event reminders</strong>
                <small>
                  Demo preference only; email delivery is not connected.
                </small>
              </span>
            </label>
            <div className="settings-save">
              <button
                className="primary-button"
                type="submit"
                disabled={!hydrated}
              >
                Save preferences
              </button>
              <span role="status">
                {saved && (
                  <>
                    <Check size={16} />
                    Preferences updated
                  </>
                )}
              </span>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <p className="form-note">
              Profile changes update the dashboard and persist in this browser.
            </p>
          </form>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Appearance</h2>
              <p>Find your comfortable light.</p>
            </div>
          </div>
          <div className="appearance-options">
            {[
              { name: "Light", value: "light", icon: Sun },
              { name: "Dark", value: "dark", icon: Moon },
              { name: "System", value: "system", icon: Monitor },
            ].map((item) => (
              <button
                className={`appearance-option appearance-${item.value}`}
                key={item.value}
                onClick={() => setTheme(item.value)}
              >
                <item.icon size={23} />
                <span>{item.name}</span>
              </button>
            ))}
          </div>
          <p className="appearance-note">
            Use these controls or the topbar toggle. Your theme preference is
            saved in this browser.
          </p>
        </section>
      </div>
    </>
  )
}
