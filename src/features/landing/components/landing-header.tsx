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
        <Link href="/" className="landing-logo" aria-label="Occasio home">
          <span>
            <CalendarDays size={23} />
          </span>
          <strong>
            Occasio<small>EVERY OCCASION, PERFECTLY PLANNED.</small>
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
          <Link href="/sign-in" className="landing-nav-dashboard">
            Sign in
          </Link>
          <Link href="/sign-up" className="landing-button landing-button-small">
            <Sparkles size={15} />
            Get started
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
          <Link href="/sign-in" onClick={() => drawer.current?.close()}>
            Sign in
          </Link>
          <Link href="/sign-up" onClick={() => drawer.current?.close()}>
            Create account
          </Link>
        </nav>
      </dialog>
    </header>
  )
}
