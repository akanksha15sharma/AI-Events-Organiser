"use client"
import Image from "next/image"
import { useState } from "react"
import { CalendarDays } from "lucide-react"
import { eventImages } from "@/config/event-images"
type Props = {
  image: keyof typeof eventImages
  customSrc?: string
  className?: string
  sizes?: string
  preload?: boolean
}
function Photo({
  image,
  customSrc,
  className = "",
  sizes = "(max-width:760px) 100vw, 40vw",
  preload = false,
}: Props) {
  const [failed, setFailed] = useState(false)
  const photo = eventImages[image]
  return (
    <div className={`event-photo ${className}`}>
      {failed ? (
        <div className="photo-fallback">
          <CalendarDays size={32} />
          <span>Event cover unavailable</span>
        </div>
      ) : (
        <Image
          src={customSrc || photo.src}
          alt={customSrc ? "Custom cover for this event" : photo.alt}
          fill
          sizes={sizes}
          preload={preload}
          unoptimized
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
export function EventPhoto(props: Props) {
  return <Photo key={props.customSrc || props.image} {...props} />
}
