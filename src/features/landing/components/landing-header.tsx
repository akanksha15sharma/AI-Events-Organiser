"use client"
import Link from "next/link"
import { useRef } from "react"
import { CalendarDays, Menu, X, Sparkles } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
export function LandingHeader() {
  const drawer = useRef<HTMLDialogElement>(null)
  const links = [
    { label: "Discover", href: "#discover" },
    { label: "Features", href: "#features" },
    { label: "Templates", href: "#templates" },
    { label: "FAQs", href: "#faq" },
  ]
  return (
    <header className="landing-header">
      <div className="landing-nav-wrap">
        <Link
          href="/"
          className="landing-logo"
          aria-label="AI Event Organiser home"
        >
          <span>
            <CalendarDays size={23} />
          </span>
          <strong>
            Event Organiser<small>MADE FOR THE MOMENTS</small>
          </strong>
        </Link>
        <nav
          className="landing-desktop-nav"
          aria-label="Landing page navigation"
        >
          {links.map((link) => (
            <a href={link.href} key={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="landing-nav-actions">
          <ThemeToggle />
          <Link href="/dashboard" className="landing-nav-dashboard">
            My workspace
          </Link>
          <Link
            href="/ai-planner"
            className="landing-button landing-button-small"
          >
            <Sparkles size={15} />
            Start planning
          </Link>
          <button
            className="icon-button landing-menu-button"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu size={22} />
          </button>
        </div>
      </div>
      <dialog
        ref={drawer}
        className="landing-mobile-menu"
        aria-label="Site navigation"
      >
        <div>
          <strong>Explore the possibilities</strong>
          <button
            className="icon-button"
            aria-label="Close navigation"
            onClick={() => drawer.current?.close()}
          >
            <X size={21} />
          </button>
        </div>
        <nav>
          {links.map((link) => (
            <a
              href={link.href}
              key={link.href}
              onClick={() => drawer.current?.close()}
            >
              {link.label}
            </a>
          ))}
          <Link href="/dashboard" onClick={() => drawer.current?.close()}>
            My workspace
          </Link>
          <Link href="/ai-planner" onClick={() => drawer.current?.close()}>
            AI Planner
          </Link>
        </nav>
      </dialog>
    </header>
  )
}
