import Link from "next/link"
import type { ReactNode } from "react"
export function Panel({
  title,
  subtitle,
  action,
  href,
  children,
  className = "",
}: {
  title: string
  subtitle?: string
  action?: string
  href?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {href && (
          <Link className="panel-link" href={href}>
            {action ?? "View all"}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
