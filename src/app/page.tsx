import type { Metadata } from "next"
import { LandingPage } from "@/features/landing/landing-page"
export const metadata: Metadata = {
  title: "Thoughtful plans. Unforgettable moments.",
  description:
    "Explore a thoughtful workspace for event planning, inspiring templates, guest lists, calendars and all the little details that bring people together.",
}
export default function HomePage() {
  return <LandingPage />
}
