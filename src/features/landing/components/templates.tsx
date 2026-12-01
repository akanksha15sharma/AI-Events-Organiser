"use client"
import { Clock, Sparkles, Plus } from "lucide-react"
import { planningTemplates } from "@/features/landing/landing-data"
import { EventPhoto } from "@/components/media/event-photo"
import { useWorkspace } from "@/features/workspace/workspace-provider"
export function Templates() {
  const { openCreateEvent } = useWorkspace()
  return (
    <section className="templates-section" id="templates">
      <div className="landing-container">
        <div className="section-title" data-reveal>
          <div>
            <span className="landing-label">SKIP THE BLANK PAGE</span>
            <h2>
              A head start, <em>not a cookie cutter.</em>
            </h2>
          </div>
          <p>
            A thoughtful starting point for your next gathering. Pick a
            template, adjust the details, make it yours.
          </p>
        </div>
        <div className="template-grid">
          {planningTemplates.map((template) => (
            <article className="template-card" key={template.name} data-reveal>
              <EventPhoto
                image={template.image}
                sizes="(max-width: 760px) 90vw, 33vw"
              />
              <div className="template-content">
                <span className="template-duration">
                  <Clock size={13} />
                  {template.duration}
                  <span>{template.category}</span>
                </span>
                <h3>{template.name}</h3>
                <p>{template.description}</p>
                <div className="template-tags">
                  {template.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <button
                  className="landing-outline-button"
                  onClick={() => openCreateEvent(template.defaults)}
                >
                  <Plus size={16} />
                  Use this template
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="templates-note">
          <Sparkles size={15} />
          Templates prefill an editable event draft. Your ideas still get the
          final say.
        </p>
      </div>
    </section>
  )
}
