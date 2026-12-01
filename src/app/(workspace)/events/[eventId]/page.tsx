import type { Metadata } from "next"
import { EventDetailsScreen } from "@/features/events/event-details-screen"
export const metadata: Metadata = {
  title: "Event details",
  robots: { index: false, follow: false },
}
export default function EventDetailsPage() {
  return <EventDetailsScreen />
}
