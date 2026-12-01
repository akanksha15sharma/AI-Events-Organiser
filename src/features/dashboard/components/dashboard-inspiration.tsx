import Link from "next/link"
import { Sparkles } from "lucide-react"
import { EventPhoto } from "@/components/media/event-photo"
export function DashboardWelcome() {
  return (
    <section className="dashboard-welcome">
      <div className="dashboard-welcome-copy">
        <span className="landing-label">YOUR NEXT GOOD IDEA STARTS HERE</span>
        <h2>
          A little structure. <em>A lot of possibility.</em>
        </h2>
        <p>
          Make room for the big ideas and the little details that turn a
          gathering into an experience.
        </p>
        <Link href="/ai-planner">
          <Sparkles size={14} />
          Explore your planning possibilities
        </Link>
      </div>
      <div className="dashboard-welcome-image">
        <EventPhoto image="celebration" sizes="(max-width:540px) 90vw, 250px" />
      </div>
    </section>
  )
}
export function DashboardInspiration() {
  return (
    <section
      className="dashboard-inspiration"
      aria-label="Planning inspiration"
    >
      <Link href="/#templates" className="inspiration-card">
        <EventPhoto image="conference" sizes="(max-width:540px) 90vw, 30vw" />
        <div>
          <strong>Skip the blank page</strong>
          <span>Find your planning template</span>
        </div>
      </Link>
      <Link href="/#categories" className="inspiration-card">
        <EventPhoto image="workshop" sizes="(max-width:540px) 90vw, 30vw" />
        <div>
          <strong>Your kind of gathering</strong>
          <span>A little inspiration for what’s next</span>
        </div>
      </Link>
      <Link href="/ai-planner" className="inspiration-card">
        <EventPhoto image="celebration" sizes="(max-width:540px) 90vw, 30vw" />
        <div>
          <strong>Make a little magic</strong>
          <span>Turn your idea into a starting plan</span>
        </div>
      </Link>
    </section>
  )
}
