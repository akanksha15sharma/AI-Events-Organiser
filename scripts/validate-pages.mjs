import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"

const output = ".next/server/app"
const workspaceRoutes = [
  "dashboard",
  "events",
  "calendar",
  "ai-planner",
  "attendees",
  "tasks",
  "budget",
  "settings",
]
function readPage(route) {
  const candidates = [
    join(output, `${route || "index"}.html`),
    join(output, "(workspace)", `${route}.html`),
  ]
  const file = candidates.find(existsSync)
  assert.ok(
    file,
    `Build output missing for /${route}. Run npm run build first.`
  )
  return readFileSync(file, "utf8")
}
function validateStructure(html, route) {
  assert.equal(
    (html.match(/<h1(?:\s|>)/g) || []).length,
    1,
    `${route}: expected one main heading`
  )
  assert.equal(
    (html.match(/<main(?:\s|>)/g) || []).length,
    1,
    `${route}: expected one main landmark`
  )
  assert.ok(
    html.includes('id="main-content"'),
    `${route}: skip-link target missing`
  )
  assert.match(html, /<title>[^<]+<\/title>/, `${route}: metadata missing`)
  for (const target of workspaceRoutes)
    assert.ok(
      html.includes(`href="/${target}"`),
      `${route}: navigation to ${target} missing`
    )
}
const landing = readPage("")
validateStructure(landing, "/")
assert.ok(
  !landing.includes('class="dashboard-app"'),
  "Marketing page must not render the workspace shell"
)
for (const anchor of [
  "discover",
  "features",
  "templates",
  "categories",
  "preview",
  "faq",
]) {
  assert.ok(
    landing.includes(`id="${anchor}"`),
    `Landing section missing: ${anchor}`
  )
}
assert.equal(
  (landing.match(/<details(?:\s|>)/g) || []).length,
  6,
  "Expected six functional native FAQs"
)
assert.ok(
  landing.includes('role="tablist"'),
  "Interactive preview tabs missing"
)
assert.ok(
  landing.includes("/planning-checklist.txt"),
  "Checklist download link missing"
)
assert.ok(
  existsSync("public/planning-checklist.txt"),
  "Checklist download file missing"
)
for (const image of ["conference", "celebration", "workshop"]) {
  const path = `public/images/${image}.webp`
  const data = readFileSync(path)
  assert.equal(
    data.toString("ascii", 0, 4),
    "RIFF",
    `${image}: invalid WebP header`
  )
  assert.equal(
    data.toString("ascii", 8, 12),
    "WEBP",
    `${image}: invalid image format`
  )
  assert.ok(
    statSync(path).size > 10000 && statSync(path).size < 500000,
    `${image}: unexpected asset size`
  )
  assert.ok(
    landing.includes(`/images/${image}.webp`),
    `${image}: not referenced on landing page`
  )
}
for (const route of workspaceRoutes) {
  const html = readPage(route)
  validateStructure(html, `/${route}`)
  assert.ok(
    html.includes('class="dashboard-app"'),
    `${route}: workspace shell missing`
  )
  const anchors = html.match(/<a\b[^>]*>/g) || []
  assert.ok(
    anchors.some(
      (anchor) =>
        anchor.includes(`href="/${route}"`) &&
        anchor.includes('aria-current="page"')
    ),
    `${route}: matching active navigation missing`
  )
  console.log(
    `PASS /${route}: generated page, landmarks, metadata and workspace navigation`
  )
}
assert.ok(
  readPage("dashboard").includes("Good morning"),
  "The original overview must remain at /dashboard"
)
assert.ok(readPage("events").includes("Your events"), "Events screen lost")
assert.ok(
  readPage("ai-planner").includes("Planner simulation"),
  "Planner simulation disclosure lost"
)
console.log(
  "PASS /: marketing shell, six FAQs, preview, anchor targets and download"
)
console.log("PASS local WebP assets: format, size and page references")
console.log(
  "These checks validate generated HTML and assets, not live browser interactions."
)

const appPaths = JSON.parse(
  readFileSync(".next/server/app-paths-manifest.json", "utf8")
)
assert.ok(
  Object.keys(appPaths).some((path) => path.includes("events/[eventId]/page")),
  "Dynamic browser-local detail route missing from build"
)
assert.ok(
  !landing.includes("Refreshing or closing the tab resets the demo"),
  "Landing persistence copy is outdated"
)
console.log("PASS dynamic detail route and browser-persistence disclosure")

for (const [route, markers] of Object.entries({
  attendees: ["Add attendee", "RSVP", "Guest directory"],
  tasks: ["Add task", "Your planning checklist", "Board"],
  calendar: ["Include task deadlines", "Agenda", "Create event"],
  budget: ["Add expense", "Your expense ledger", "Pending commitments"],
})) {
  const html = readPage(route)
  for (const marker of markers)
    assert.ok(
      html.includes(marker),
      `${route}: management workflow marker missing: ${marker}`
    )
}
console.log("PASS attendee, task, calendar and expense management controls")

for (const marker of ["Rule-based planning", 'id="planner-event"']) {
  assert.ok(
    readPage("ai-planner").includes(marker),
    `Planner control missing: ${marker}`
  )
}
console.log("PASS planner event selector and rule-based disclosure")
