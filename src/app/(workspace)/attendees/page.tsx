import type { Metadata } from "next"
import { AttendeesScreen } from "@/features/attendees/attendees-screen"
export const metadata: Metadata = { title: "Attendees" }
export default function Page() {
  return <AttendeesScreen />
}
