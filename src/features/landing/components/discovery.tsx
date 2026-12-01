"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  CalendarDays,
  MapPin,
  Users,
  Shapes,
  Presentation,
  GlassWater,
  PartyPopper,
} from "lucide-react"
import { EventPhoto } from "@/components/media/event-photo"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { categories, formatDate } from "@/features/workspace/demo-data"
const categoryIcons = {
  Conference: Presentation,
  Workshop: Shapes,
  Networking: GlassWater,
  Celebration: PartyPopper,
}
export function EventDiscovery() {
  const [category, setCategory] = useState("All events")
  const { events, setEventCategory, setSearch } = useWorkspace()
  const router = useRouter()
  const visible = events
    .filter((event) => category === "All events" || event.category === category)
    .slice(0, 3)
  return (
    <section className="landing-section discovery-section" id="discover">
      <div className="section-title" data-reveal>
        <div>
          <span className="landing-label">
            GOOD PEOPLE. GREAT POSSIBILITIES.
          </span>
          <h2>
            Your next <em>“you had to be there.”</em>
          </h2>
        </div>
        <p>
          A glimpse of what you could bring to life. Explore sample events, then
          make something entirely your own.
        </p>
      </div>
      <div
        className="category-pills"
        aria-label="Featured event category"
        data-reveal
      >
        <button
          aria-pressed={category === "All events"}
          className={category === "All events" ? "active" : ""}
          onClick={() => setCategory("All events")}
        >
          <CalendarDays size={16} />
          All events
        </button>
        {categories.map((item) => {
          const Icon = categoryIcons[item]
          return (
            <button
              aria-pressed={category === item}
              className={category === item ? "active" : ""}
              key={item}
              onClick={() => setCategory(item)}
            >
              <Icon size={16} />
              {item}s
            </button>
          )
        })}
      </div>
      <div className="featured-event-grid" aria-live="polite">
        {visible.map((event) => (
          <article className="featured-event-card" key={event.id}>
            <div className="featured-photo-wrap">
              <EventPhoto
                customSrc={event.coverImage}
                image={
                  event.category === "Celebration"
                    ? "celebration"
                    : event.category === "Workshop"
                      ? "workshop"
                      : "conference"
                }
                sizes="(max-width: 760px) 90vw, 33vw"
              />
              <span className="photo-date">
                <strong>{formatDate(event.date, { day: "2-digit" })}</strong>
                <small>{formatDate(event.date, { month: "short" })}</small>
              </span>
              <span className="photo-category">{event.category}</span>
            </div>
            <div className="featured-event-copy">
              <p className="featured-meta">
                <MapPin size={14} />
                {event.location}
              </p>
              <h3>{event.title}</h3>
              <div>
                <span>
                  <Users size={15} />
                  {event.attendees} registered
                </span>
                <button
                  onClick={() => {
                    setEventCategory(event.category)
                    setSearch(event.title)
                    router.push("/events")
                  }}
                >
                  Explore event
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {visible.length === 0 && (
        <div className="empty-state">
          No sample events in this category yet.
        </div>
      )}
      <div className="discovery-bottom">
        <span>Workspace events · No ticket sales or live bookings</span>
        <button
          className="landing-outline-button"
          onClick={() => {
            setSearch("")
            setEventCategory(
              category === "All events" ? "All categories" : category
            )
            router.push("/events")
          }}
        >
          Explore all events
        </button>
      </div>
    </section>
  )
}
export function CategoryExplorer() {
  const { setEventCategory, setSearch } = useWorkspace()
  const router = useRouter()
  const copy = {
    Conference: "Ideas that fill a room.",
    Workshop: "Learn something. Make something.",
    Networking: "Good conversations start here.",
    Celebration: "For the moments that matter.",
  }
  return (
    <section className="landing-section category-section" id="categories">
      <div className="section-title centered" data-reveal>
        <span className="landing-label">WHATEVER YOUR OCCASION</span>
        <h2>
          One workspace. <em>So many ways to gather.</em>
        </h2>
        <p>From a room full of ideas to a table full of friends.</p>
      </div>
      <div className="category-grid" data-reveal>
        {categories.map((category, index) => {
          const Icon = categoryIcons[category]
          return (
            <button
              className={`category-tile category-tile-${index}`}
              key={category}
              onClick={() => {
                setEventCategory(category)
                setSearch("")
                router.push("/events")
              }}
            >
              <span className="category-tile-icon">
                <Icon size={29} strokeWidth={1.4} />
              </span>
              <h3>{category}s</h3>
              <p>{copy[category]}</p>
              <span>Explore category</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
