"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useRef, useState, type ReactNode, type FormEvent } from "react"
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Menu,
  Plus,
  Search,
  Sparkles,
  X,
  House,
} from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { navigation } from "@/config/navigation"
import { useWorkspace } from "@/features/workspace/workspace-provider"

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { tasks, profile } = useWorkspace()
  return (
    <>
      <Link href="/dashboard" className="brand" onClick={onNavigate}>
        <span className="brand-symbol">
          <span className="brand-o">
            O<span>✦</span>
          </span>
          <span />
        </span>
        <span>Occasio</span>
      </Link>
      <div className="workspace-switch">
        <span className="workspace-icon">A</span>
        <div>
          <strong>My workspace</strong>
          <small>Personal workspace</small>
        </div>
        <ChevronDown size={15} />
      </div>
      <p className="nav-label">WORKSPACE</p>
      <nav aria-label="Main navigation" className="main-nav">
        {navigation.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={
              pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(`${href}/`))
                ? "page"
                : undefined
            }
            className={`nav-item ${pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`)) ? "active" : ""}`}
          >
            <Icon size={19} />
            <span>{label}</span>
            {label === "Tasks" && (
              <span className="nav-count">
                {tasks.filter((task) => !task.done).length}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <Link href="/" onClick={onNavigate} className="workspace-home-link">
        <House size={16} />
        Back to inspiration
      </Link>
      <div className="sidebar-bottom">
        <div className="sidebar-promo">
          <span className="promo-icon">
            <Sparkles size={18} />
          </span>
          <strong>A little AI. A lot less work.</strong>
          <p>Turn your next big idea into a thoughtful event plan.</p>
          <Link href="/ai-planner" onClick={onNavigate}>
            Explore AI Planner <Sparkles size={14} />
          </Link>
        </div>
        <Link href="/settings" className="sidebar-profile" onClick={onNavigate}>
          <span className="avatar user-avatar">
            {profile.name.slice(0, 2).toUpperCase()}
          </span>
          <span>
            <strong>{profile.name}</strong>
            <small>Personal account</small>
          </span>
          <ChevronDown size={15} />
        </Link>
      </div>
    </>
  )
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const { search, setSearch, setCreateOpen, profile, signOut } = useWorkspace()
  const pathname = usePathname()
  const router = useRouter()
  const mobileDialog = useRef<HTMLDialogElement>(null)
  const [notifications, setNotifications] = useState(false)
  const [help, setHelp] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  function handleSearch(event: FormEvent) {
    event.preventDefault()
    router.push("/events")
  }
  return (
    <div className="dashboard-app">
      <aside className="sidebar">
        <SidebarContent />
      </aside>
      <dialog
        ref={mobileDialog}
        className="mobile-navigation"
        aria-label="Navigation"
      >
        <button
          className="icon-button mobile-close"
          aria-label="Close navigation"
          onClick={() => mobileDialog.current?.close()}
        >
          <X size={20} />
        </button>
        <SidebarContent onNavigate={() => mobileDialog.current?.close()} />
      </dialog>
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-start">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => mobileDialog.current?.showModal()}
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb">
              Workspace <span>/</span>{" "}
              <strong>
                {navigation.find(
                  (item) =>
                    item.href === pathname ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(`${item.href}/`))
                )?.label ?? "Overview"}
              </strong>
            </span>
          </div>
          <form onSubmit={handleSearch} className="global-search" role="search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search events…"
              aria-label="Search events"
            />
            <kbd>↵</kbd>
          </form>
          <div className="topbar-actions">
            <ThemeToggle />
            <div className="popover-anchor">
              <button
                className="icon-button"
                aria-label="Help"
                aria-expanded={help}
                onClick={() => {
                  setHelp(!help)
                  setNotifications(false)
                }}
              >
                <CircleHelp size={19} />
              </button>
              {help && (
                <div className="header-popover">
                  <strong>Your planning workspace</strong>
                  <p>
                    Explore the navigation, create a demo event, or try the AI
                    Planner. Workspace records are saved in this browser.
                    Storage warnings explain when a change could not be saved.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => setHelp(false)}
                  >
                    Got it
                  </button>
                </div>
              )}
            </div>
            <div className="popover-anchor">
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                aria-expanded={notifications}
                onClick={() => {
                  setNotifications(!notifications)
                  setHelp(false)
                }}
              >
                <Bell size={19} />
                <span />
              </button>
              {notifications && (
                <div className="header-popover">
                  <strong>You’re all caught up</strong>
                  <p>
                    No new notifications. This is a frontend demo; reminders and
                    email delivery are not connected.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => setNotifications(false)}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
            <span className="topbar-divider" />
            <div className="popover-anchor">
              <button
                className="avatar topbar-avatar"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen(!accountOpen)}
              >
                {profile.name.slice(0, 2).toUpperCase()}
              </button>
              {accountOpen && (
                <div className="header-popover account-menu">
                  <strong>{profile.name}</strong>
                  <small>{profile.email}</small>
                  <Link href="/settings" onClick={() => setAccountOpen(false)}>
                    Edit profile
                  </Link>
                  <button
                    className="text-button"
                    onClick={() => {
                      signOut()
                      router.replace("/")
                    }}
                  >
                    Sign out
                  </button>
                  <small>Demo session · stored in this browser</small>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="page-content">
          {children}
          <footer className="workspace-footer">
            <span>
              <span className="demo-dot" /> Browser workspace · Local data
            </span>
            <span>Thoughtfully planned. Beautifully experienced.</span>
          </footer>
        </main>
      </div>
      <button
        className="floating-create"
        aria-label="Create event"
        onClick={() => setCreateOpen(true)}
      >
        <Plus size={22} />
      </button>
    </div>
  )
}
