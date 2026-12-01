import Link from "next/link"
import {
  CalendarDays,
  Sparkles,
  Check,
  LayoutGrid,
  ListTodo,
  Users,
  Wallet,
  Clock,
  Layers,
  HeartHandshake,
  MousePointer2,
  ShieldCheck,
  WandSparkles,
} from "lucide-react"
import { EventPhoto } from "@/components/media/event-photo"
import { LandingHeader } from "./components/landing-header"
import { LandingFooter } from "./components/landing-footer"
import { ScrollReveal } from "./components/scroll-reveal"
import { FeaturePreview } from "./components/feature-preview"
import { EventDiscovery, CategoryExplorer } from "./components/discovery"
import { Templates } from "./components/templates"
import { faqs } from "./landing-data"
export function LandingPage() {
  return (
    <div className="landing-page">
      <LandingHeader />
      <main id="main-content" tabIndex={-1}>
        <ScrollReveal>
          <section className="landing-hero landing-container">
            <div className="hero-copy">
              <div className="hero-announcement">
                <span>
                  <Sparkles size={14} />
                </span>
                A little intelligence. Endless possibilities.
              </div>
              <h1>
                Less planning.
                <br />
                More <em>unforgettable.</em>
              </h1>
              <p>
                Bring your people together. We’ll help you bring the details
                together — from the very first idea to the final little
                flourish.
              </p>
              <div className="hero-actions">
                <Link href="/ai-planner" className="landing-button">
                  <Sparkles size={17} />
                  Find your starting point
                </Link>
                <Link href="/dashboard" className="landing-outline-button">
                  <LayoutGrid size={17} />
                  Explore the workspace
                </Link>
              </div>
              <div className="hero-reassurance">
                <span>
                  <Check size={14} />
                  No account needed
                </span>
                <span>
                  <Check size={14} />
                  Make it your own
                </span>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-photo-main">
                <EventPhoto
                  image="conference"
                  preload
                  sizes="(max-width: 760px) 90vw, 48vw"
                />
                <div className="hero-photo-caption">
                  <span>WHERE IDEAS MEET PEOPLE</span>
                  <strong>Set the stage for something great.</strong>
                  <span className="photo-caption-icon">
                    <Sparkles size={20} />
                  </span>
                </div>
              </div>
              <div className="hero-photo-small">
                <EventPhoto image="celebration" sizes="250px" />
                <span>Make room for the moments.</span>
              </div>
              <div className="hero-planning-note">
                <span>
                  <Check size={16} />
                </span>
                <div>
                  <strong>Everything, in its happy place.</strong>
                  <small>The big picture. The little details.</small>
                </div>
                <span className="note-decoration">✦</span>
              </div>
              <span className="hero-star" aria-hidden="true">
                ✳
              </span>
            </div>
          </section>
          <div className="capability-strip landing-container">
            <p>
              For every kind of gathering.
              <br />
              <strong>And every little detail.</strong>
            </p>
            <div>
              <CalendarDays size={20} />
              Thoughtful timelines
            </div>
            <div>
              <Users size={20} />
              People first
            </div>
            <div>
              <ListTodo size={20} />
              Clear checklists
            </div>
            <div>
              <Wallet size={20} />
              Mindful budgets
            </div>
          </div>
          <section className="landing-section feature-section" id="features">
            <div className="section-title centered" data-reveal>
              <span className="landing-label">LESS JUGGLING. MORE JOY.</span>
              <h2>
                The big picture.
                <br />
                <em>And all the little things.</em>
              </h2>
              <p>
                A calmer place to plan. A clearer path from “what if” to “it’s
                happening.”
              </p>
            </div>
            <div className="feature-bento">
              <article className="bento-card bento-planner" data-reveal>
                <span className="bento-icon">
                  <WandSparkles size={24} />
                </span>
                <span className="landing-label">START WITH A SPARK</span>
                <h3>
                  Your idea has potential.
                  <br />
                  Give it a little direction.
                </h3>
                <p>
                  Explore a starting agenda, a budget split and a checklist with
                  the local planner preview.
                </p>
                <Link href="/ai-planner">
                  Try the planner <Sparkles size={14} />
                </Link>
                <div className="bento-prompt">
                  <span>
                    <Sparkles size={16} />
                    “A creative meetup for 50 curious minds…”
                  </span>
                  <div>
                    <span>
                      <Check size={13} />A starting agenda
                    </span>
                    <span>
                      <Check size={13} />A little budget clarity
                    </span>
                    <span>
                      <Check size={13} />
                      Your first steps
                    </span>
                  </div>
                </div>
                <span className="bento-orb" aria-hidden="true" />
              </article>
              <article className="bento-card bento-calendar" data-reveal>
                <span className="bento-icon">
                  <CalendarDays size={23} />
                </span>
                <h3>
                  A date for every
                  <br />
                  “save the date.”
                </h3>
                <p>
                  See what’s coming, find some breathing room, and keep the
                  whole picture in view.
                </p>
                <div className="bento-mini-calendar" aria-hidden="true">
                  <div>
                    <span>December</span>
                    <strong>2026</strong>
                  </div>
                  <div className="mini-calendar-week">
                    {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                      <span key={index}>{day}</span>
                    ))}
                  </div>
                  <div className="mini-calendar-days">
                    {Array.from({ length: 14 }, (_, index) => (
                      <span
                        key={index}
                        className={index === 3 || index === 7 ? "marked" : ""}
                      >
                        {index + 1}
                      </span>
                    ))}
                  </div>
                </div>
                <Link href="/calendar">Explore your calendar</Link>
              </article>
              <article className="bento-card bento-people" data-reveal>
                <span className="bento-icon">
                  <HeartHandshake size={23} />
                </span>
                <h3>People make the moment.</h3>
                <p>Keep your sample guest list in one thoughtful place.</p>
                <div className="bento-avatars" aria-hidden="true">
                  <span>AM</span>
                  <span>PK</span>
                  <span>RS</span>
                  <span>DJ</span>
                  <span>
                    <Users size={17} />
                  </span>
                </div>
                <Link href="/attendees">Meet your guest list</Link>
              </article>
              <article className="bento-card bento-tasks" data-reveal>
                <span className="bento-icon">
                  <ListTodo size={23} />
                </span>
                <h3>
                  Less “did we?”
                  <br />
                  More “done.”
                </h3>
                <p>
                  Turn the to-dos into little victories, one check at a time.
                </p>
                <Link href="/tasks">See your checklist</Link>
                <div className="bento-checks" aria-hidden="true">
                  <span>
                    <Check size={13} />
                    <s>Find the perfect space</s>
                  </span>
                  <span>
                    <span />
                    Make the guest list
                  </span>
                </div>
              </article>
            </div>
          </section>
          <section className="landing-section interactive-section" id="preview">
            <div className="section-title" data-reveal>
              <div>
                <span className="landing-label">TAKE A LITTLE LOOK AROUND</span>
                <h2>
                  A workspace that
                  <br />
                  <em>feels like breathing room.</em>
                </h2>
              </div>
              <p>
                Switch views. Check a task. Create an event. This is a working
                preview — go ahead and make yourself at home.
              </p>
            </div>
            <FeaturePreview />
          </section>
          <EventDiscovery />
          <CategoryExplorer />
          <section className="story-section">
            <div className="landing-container story-grid">
              <div className="story-photo" data-reveal>
                <EventPhoto
                  image="workshop"
                  sizes="(max-width: 760px) 90vw, 50vw"
                />
                <div className="story-caption">
                  <span>
                    <HeartHandshake size={22} />
                  </span>
                  <p>
                    More connection.
                    <br />
                    <strong>Less coordination.</strong>
                  </p>
                </div>
              </div>
              <div className="story-copy" data-reveal>
                <span className="landing-label">
                  FROM A LITTLE IDEA TO A BIG MOMENT
                </span>
                <h2>
                  Keep the magic.
                  <br />
                  <em>Untangle the details.</em>
                </h2>
                <p>
                  You don’t need a hundred open tabs to bring people together.
                  Just a little structure, a clear next step, and room for your
                  own kind of extraordinary.
                </p>
                <div className="planning-steps">
                  <div>
                    <span>
                      <Sparkles size={20} />
                    </span>
                    <div>
                      <h3>Start with what moves you.</h3>
                      <p>
                        An idea, a purpose, a reason to gather. Explore a
                        template or describe your vision.
                      </p>
                    </div>
                  </div>
                  <div>
                    <span>
                      <Layers size={20} />
                    </span>
                    <div>
                      <h3>Give the details a home.</h3>
                      <p>
                        Make a draft, choose a date, review your tasks and keep
                        your budget in sight.
                      </p>
                    </div>
                  </div>
                  <div>
                    <span>
                      <HeartHandshake size={20} />
                    </span>
                    <div>
                      <h3>Make space for the experience.</h3>
                      <p>
                        With the plan in view, focus on what you want people to
                        remember.
                      </p>
                    </div>
                  </div>
                </div>
                <Link href="/ai-planner" className="landing-button">
                  <Sparkles size={16} />
                  Let’s shape your idea
                </Link>
              </div>
            </div>
          </section>
          <Templates />
          <section className="landing-section philosophy-section" data-reveal>
            <span className="philosophy-star" aria-hidden="true">
              ✦
            </span>
            <span className="landing-label">THE REASON BEHIND THE DETAILS</span>
            <h2>
              People may forget the agenda.
              <br />
              They remember <em>how it felt to be there.</em>
            </h2>
            <p>
              Plan the details with care. Leave a little room for the
              unexpected.
              <br />
              That’s where the good stuff happens.
            </p>
            <div>
              <span>
                <ShieldCheck size={17} />
                No signup to explore
              </span>
              <span>
                <MousePointer2 size={17} />
                Interactive by design
              </span>
              <span>
                <Clock size={17} />
                Go at your own pace
              </span>
            </div>
          </section>
          <section className="landing-section faq-section" id="faq">
            <div className="faq-intro" data-reveal>
              <span className="landing-label">A LITTLE CLARITY</span>
              <h2>
                Good questions.
                <br />
                <em>Thoughtful answers.</em>
              </h2>
              <p>Here’s what to know before you start making plans.</p>
              <Link href="/dashboard" className="landing-outline-button">
                Explore for yourself
              </Link>
            </div>
            <div className="faq-list" data-reveal>
              {faqs.map((faq, index) => (
                <details key={faq.question} open={index === 0}>
                  <summary>
                    {faq.question}
                    <span aria-hidden="true">+</span>
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
          <section className="final-cta-section">
            <div className="landing-container final-cta-inner" data-reveal>
              <span className="final-cta-spark" aria-hidden="true">
                ✦
              </span>
              <span className="landing-label">
                YOUR NEXT GREAT GATHERING STARTS HERE
              </span>
              <h2>
                You bring the idea.
                <br />
                <em>Let’s make it a moment.</em>
              </h2>
              <p>
                A workspace for your plans. A little inspiration for what comes
                next.
              </p>
              <div>
                <Link href="/ai-planner" className="landing-button">
                  <Sparkles size={17} />
                  Start something memorable
                </Link>
                <Link href="/dashboard" className="final-cta-secondary">
                  Take a look inside
                </Link>
              </div>
              <small>
                Frontend demo · No account, booking or payment required
              </small>
            </div>
          </section>
        </ScrollReveal>
      </main>
      <LandingFooter />
    </div>
  )
}
