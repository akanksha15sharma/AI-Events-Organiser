export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export async function prepareCover(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error(
      "Choose a JPEG, PNG or WebP image. SVG and other formats are not supported."
    )
  if (file.size > MAX_UPLOAD_BYTES)
    throw new Error("Choose an image smaller than 5 MB.")
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255
  const png =
    header[0] === 137 &&
    header[1] === 80 &&
    header[2] === 78 &&
    header[3] === 71
  const webp =
    String.fromCharCode(...header.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...header.slice(8, 12)) === "WEBP"
  if (!jpeg && !png && !webp)
    throw new Error("This file does not contain a supported image.")
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () =>
        reject(
          new Error("This image could not be decoded. Choose another file.")
        )
      img.src = url
    })
    if (image.naturalWidth * image.naturalHeight > 40000000)
      throw new Error("Choose an image below 40 megapixels.")
    const canvas = document.createElement("canvas")
    const ratio = Math.min(
      1,
      1600 / image.naturalWidth,
      1000 / image.naturalHeight
    )
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("This browser cannot prepare a cover image.")
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.82, 0.65, 0.45, 0.28]) {
      const result = canvas.toDataURL("image/webp", quality)
      if (result.length <= 550000) return result
    }
    throw new Error(
      "This image remains too large after compression. Choose a simpler or smaller image."
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}
