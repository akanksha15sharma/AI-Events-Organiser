import type { EventCategory } from "@/features/workspace/types"
export const eventImages = {
  conference: {
    src: "/images/conference.webp",
    alt: "An audience gathered beneath violet stage lights in a modern conference auditorium",
  },
  celebration: {
    src: "/images/celebration.webp",
    alt: "An elegant garden banquet with flowers, candlelight and warm string lights",
  },
  workshop: {
    src: "/images/workshop.webp",
    alt: "Designers sharing ideas around a sunlit creative workshop table",
  },
} as const
export function getEventImage(
  category: EventCategory
): keyof typeof eventImages {
  return category === "Celebration"
    ? "celebration"
    : category === "Workshop"
      ? "workshop"
      : "conference"
}
