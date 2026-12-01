import {
  LayoutDashboard,
  CalendarDays,
  CalendarRange,
  Sparkles,
  Users,
  ListTodo,
  Wallet,
  Settings,
} from "lucide-react"
export const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Events", href: "/events", icon: CalendarDays },
  { label: "Calendar", href: "/calendar", icon: CalendarRange },
  { label: "AI Planner", href: "/ai-planner", icon: Sparkles },
  { label: "Attendees", href: "/attendees", icon: Users },
  { label: "Tasks", href: "/tasks", icon: ListTodo },
  { label: "Budget", href: "/budget", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings },
]
