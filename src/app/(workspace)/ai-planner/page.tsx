import type { Metadata } from "next"
import { PlannerScreen } from "@/features/planner/planner-screen"
export const metadata: Metadata = { title: "AI Planner" }
export default function Page() {
  return <PlannerScreen />
}
