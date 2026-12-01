"use client"
import Link from "next/link"
import { useRef, useState } from "react"
import { CalendarDays, Download, Heart, X, Sparkles } from "lucide-react"
const policies = {
  Privacy:
    "This is a frontend-only demonstration. Events, custom covers, tasks, attendee RSVPs, check-ins, expense records and workspace preferences are saved in versioned browser local storage on this device. The theme is stored separately by next-themes. Saved planner drafts, including their briefs, also remain in this browser. Deleting site data removes browser records; there is no account sync or server backup. There is no connected account, application database, analytics service or AI provider. Images are bundled locally. The browser may prefetch application pages for navigation.",
  "About this demo":
    "AI Event Organiser is a demonstration workspace for exploring event planning interfaces. Events, people, budgets and photography are illustrative. The AI Planner uses a local template, not an AI model. No bookings, tickets, payment processing, invitations or email services are connected.",
  "Image credits":
    "The conference, garden celebration and workshop photographs were AI-generated specifically for this project. They depict illustrative scenes, not the actual demo venues, events or attendees. They are stored in the project so viewing them does not depend on an external image provider.",
}
export function LandingFooter() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [policy, setPolicy] = useState<keyof typeof policies>("Privacy")
  function openPolicy(name: keyof typeof policies) {
    setPolicy(name)
    dialog.current?.showModal()
  }
  return (
    <footer className="landing-footer">
      <div className="landing-container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link href="/" className="landing-logo">
              <span>
                <CalendarDays size={23} />
              </span>
              <strong>
                Event Organiser<small>MADE FOR THE MOMENTS</small>
              </strong>
            </Link>
            <p>
              For the ideas that become plans.
              <br />
              And the plans that become memories.
            </p>
            <span className="footer-demo-tag">
              <Sparkles size={14} />
              An interactive frontend experience
            </span>
          </div>
          <div className="footer-link-column">
            <h3>Your workspace</h3>
            <Link href="/dashboard">Overview</Link>
            <Link href="/events">Events</Link>
            <Link href="/calendar">Calendar</Link>
            <Link href="/ai-planner">AI Planner</Link>
          </div>
          <div className="footer-link-column">
            <h3>The little details</h3>
            <Link href="/attendees">Attendees</Link>
            <Link href="/tasks">Tasks & checklists</Link>
            <Link href="/budget">Budget</Link>
            <Link href="/settings">Settings</Link>
          </div>
          <div className="footer-link-column">
            <h3>A little inspiration</h3>
            <a href="#categories">Explore categories</a>
            <a href="#templates">Planning templates</a>
            <a href="#faq">Questions, answered</a>
            <button onClick={() => openPolicy("About this demo")}>
              About this experience
            </button>
          </div>
          <div className="footer-download">
            <span className="landing-label">SOMETHING TO TAKE WITH YOU</span>
            <h3>
              Your next event,
              <br />
              one checklist away.
            </h3>
            <p>
              A practical starter checklist for the details that deserve a
              little attention.
            </p>
            <a
              href="/planning-checklist.txt"
              download
              className="landing-outline-button"
            >
              <Download size={15} />
              Get the checklist
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 AI Event Organiser. Made for bringing people together.</p>
          <div>
            <button onClick={() => openPolicy("Privacy")}>Privacy</button>
            <button onClick={() => openPolicy("Image credits")}>
              Image credits
            </button>
            <span>
              Made with intention <Heart size={13} />
            </span>
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        className="event-dialog legal-dialog"
        aria-labelledby="policy-title"
      >
        <div className="dialog-header">
          <span className="feature-icon">
            <CalendarDays size={21} />
          </span>
          <button
            className="icon-button"
            aria-label="Close information"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h2 id="policy-title">{policy}</h2>
        <p>{policies[policy]}</p>
        <button
          className="landing-button"
          onClick={() => dialog.current?.close()}
        >
          Got it
        </button>
      </dialog>
    </footer>
  )
}
