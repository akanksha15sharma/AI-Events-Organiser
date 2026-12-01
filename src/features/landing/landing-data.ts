import type { EventDraftDefaults } from "@/features/workspace/types"
import { eventImages } from "@/config/event-images"
export const planningTemplates: {
  name: string
  category: string
  description: string
  duration: string
  image: keyof typeof eventImages
  defaults: EventDraftDefaults
  tags: string[]
}[] = [
  {
    name: "The creative conference",
    category: "Conference",
    description:
      "A day for big ideas, fresh perspectives and conversations that go somewhere.",
    duration: "Full day",
    image: "conference",
    defaults: {
      title: "Creative Conference",
      category: "Conference",
      capacity: 150,
      time: "09:00",
      location: "Venue to be confirmed",
    },
    tags: ["150 guests", "Keynotes & panels"],
  },
  {
    name: "The hands-on workshop",
    category: "Workshop",
    description:
      "Bring curious minds together. Leave with something you made, learned or discovered.",
    duration: "Half day",
    image: "workshop",
    defaults: {
      title: "Creative Workshop",
      category: "Workshop",
      capacity: 30,
      time: "10:00",
      location: "Studio to be confirmed",
    },
    tags: ["30 guests", "Learn by doing"],
  },
  {
    name: "The golden-hour gathering",
    category: "Celebration",
    description:
      "Good company, a beautiful setting and all the little details that feel like you.",
    duration: "An evening",
    image: "celebration",
    defaults: {
      title: "Golden Hour Gathering",
      category: "Celebration",
      capacity: 60,
      time: "18:00",
      location: "Garden venue to be confirmed",
    },
    tags: ["60 guests", "Dinner & connection"],
  },
]
export const faqs = [
  {
    question: "What can I try in this workspace?",
    answer:
      "Create draft events, browse a calendar, manage a sample attendee directory, complete tasks, explore a sample budget and preview a planning template. Everything is available without an account.",
  },
  {
    question: "Is the AI Planner connected to a real AI model?",
    answer:
      "This version is a frontend preview. The planner uses event-specific local rules to generate editable schedules, tasks, checklists and budget estimates. You can save drafts and apply selected sections to your event and workspace. It does not contact an AI provider or send your brief to a server.",
  },
  {
    question: "Will my events be saved when I leave?",
    answer:
      "Events, covers, tasks, guest RSVPs, check-ins, expenses and workspace preferences are saved in browser local storage. They survive refreshes on this device. They are not synced to an account or other devices. The app warns if browser storage is full, blocked or unreadable.",
  },
  {
    question: "Can I use a template for my own event?",
    answer:
      "Yes. Choose a planning template to open an editable draft with the name, category, capacity and time already filled in. Add a date, adjust the details and create the draft. No booking or payment is made.",
  },
  {
    question: "Are the featured events real or bookable?",
    answer:
      "The first visit starts with illustrative events and profiles. Featured cards and budget totals then reflect your own browser workspace records. The bundled event photographs are generated illustrations. The event cards let you inspect these examples and explore planning workflows; tickets and registrations are not sold here.",
  },
  {
    question: "Does this work on my phone and in dark mode?",
    answer:
      "The interface adapts from wide desktop layouts to stacked mobile sections, with a mobile navigation drawer and touch-friendly controls. Light, dark and system themes are available from the header and workspace settings.",
  },
]
