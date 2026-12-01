"use client"
import { useState, type FormEvent } from "react"
import { Sparkles, Check, RotateCcw, CalendarPlus } from "lucide-react"
import { PageHeading } from "@/components/layout/page-heading"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { categories, formatMoney } from "@/features/workspace/demo-data"
type Plan = {
  title: string
  category: string
  guests: number
  budget: number
  brief: string
}
export function PlannerScreen() {
  const [plan, setPlan] = useState<Plan | null>(null)
  const { setCreateOpen } = useWorkspace()
  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const brief = String(data.get("brief")).trim()
    if (!brief) {
      const field = event.currentTarget.elements.namedItem(
        "brief"
      ) as HTMLTextAreaElement
      field.setCustomValidity("Describe your event idea using a few words.")
      field.reportValidity()
      return
    }
    setPlan({
      title: String(data.get("title")).trim(),
      category: String(data.get("category")),
      guests: Number(data.get("guests")),
      budget: Number(data.get("budget")),
      brief,
    })
  }
  return (
    <>
      <PageHeading
        title="An idea is a beautiful place to start."
        description="Give your next event a little direction, and a lot of possibility."
      />
      <div className="info-banner">
        <Sparkles size={18} />
        <span>
          Planner simulation · This frontend preview uses a local template. No
          AI model is called and nothing is sent to a server.
        </span>
      </div>
      <div className="planner-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>What are you imagining?</h2>
              <p>A few details are all it takes.</p>
            </div>
            <span className="feature-icon">
              <Sparkles size={20} />
            </span>
          </div>
          <form className="planner-form" onSubmit={generate}>
            <label>
              Give it a name
              <input
                name="title"
                required
                maxLength={100}
                placeholder="e.g. A creative community meetup"
                pattern=".*\S.*"
              />
            </label>
            <label>
              The idea behind your event
              <textarea
                name="brief"
                onInput={(event) => event.currentTarget.setCustomValidity("")}
                required
                rows={4}
                maxLength={1000}
                placeholder="Who is it for? What should people take away? Tell us what you have in mind."
              />
            </label>
            <label>
              Event type
              <select name="category">
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <div className="form-grid">
              <label>
                Expected guests
                <input
                  name="guests"
                  type="number"
                  min={1}
                  max={100000}
                  required
                  defaultValue={50}
                />
              </label>
              <label>
                Total budget (INR)
                <input
                  name="budget"
                  type="number"
                  min={1000}
                  max={100000000}
                  required
                  defaultValue={100000}
                />
              </label>
            </div>
            <button className="primary-button full-width" type="submit">
              <Sparkles size={17} />
              {plan ? "Update preview plan" : "Build a preview plan"}
            </button>
          </form>
        </section>
        <section className="panel planner-result" aria-live="polite">
          {!plan ? (
            <div className="planner-empty">
              <div className="planner-orb">
                <Sparkles size={36} />
              </div>
              <span className="eyebrow">
                A LITTLE INSPIRATION GOES A LONG WAY
              </span>
              <h2>
                Your next great event
                <br />
                starts right here.
              </h2>
              <p>
                Share your idea and explore a starting agenda, budget split and
                planning checklist.
              </p>
              <div className="planner-capabilities">
                <span>
                  <Check size={14} />
                  Sample agenda
                </span>
                <span>
                  <Check size={14} />
                  Budget breakdown
                </span>
                <span>
                  <Check size={14} />
                  Planning checklist
                </span>
              </div>
            </div>
          ) : (
            <div className="generated-plan">
              <span className="status draft">Template preview</span>
              <h2>{plan.title}</h2>
              <p className="muted">
                {plan.category} · {plan.guests} guests ·{" "}
                {formatMoney(plan.budget)}
              </p>
              <blockquote>{plan.brief}</blockquote>
              <h3>A starting agenda</h3>
              <ol className="plan-agenda">
                {[
                  "Welcome, registration & introductions",
                  plan.category === "Workshop"
                    ? "Hands-on session & guided practice"
                    : plan.category === "Networking"
                      ? "Hosted introductions & small-group conversations"
                      : plan.category === "Celebration"
                        ? "Opening toast & shared celebration"
                        : "Opening keynote & inspiring conversations",
                  "A break to connect & recharge",
                  "Closing reflections & next steps",
                ].map((item, index) => (
                  <li key={item}>
                    <span>{["09:00", "09:30", "11:00", "12:00"][index]}</span>
                    {item}
                  </li>
                ))}
              </ol>
              <h3>A thoughtful budget split</h3>
              <div className="plan-budget">
                {[
                  { label: "Venue & setup", share: 0.4 },
                  { label: "Food & beverages", share: 0.3 },
                  { label: "Experience & materials", share: 0.2 },
                  { label: "Contingency", share: 0.1 },
                ].map((item) => (
                  <div key={item.label}>
                    <span>{item.label}</span>
                    <strong>{formatMoney(plan.budget * item.share)}</strong>
                  </div>
                ))}
              </div>
              <h3>Your first three steps</h3>
              <ul className="plan-checklist">
                <li>Confirm the venue can host {plan.guests} guests.</li>
                <li>Build a guest list and review the proposed agenda.</li>
                <li>Validate estimates with vendors before committing.</li>
              </ul>
              <div className="plan-actions">
                <button
                  className="primary-button"
                  onClick={() => setCreateOpen(true)}
                >
                  <CalendarPlus size={16} />
                  Create an event
                </button>
                <button
                  className="secondary-button"
                  onClick={() => setPlan(null)}
                >
                  <RotateCcw size={15} />
                  Clear plan
                </button>
              </div>
              <p className="form-note">
                The template is a starting point, not a quote or a booking.
                Event details are entered separately.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
