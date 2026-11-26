import Image from 'next/image'
import type { CSSProperties } from 'react'

import type { Picture } from '@/domain/media'

type Props = {
  picture: Picture
  sizes: string
  className?: string
  priority?: boolean
  zoom?: number
  decorative?: boolean
}

// Fills its positioned parent; the parent sets the shape (aspect ratio and radius).
export function Photo({ picture, sizes, className, priority, zoom, decorative }: Props) {
  const style: CSSProperties = {}
  if (picture.focus) {
    style.objectPosition = picture.focus
    style.transformOrigin = picture.focus
  }
  if (zoom) (style as Record<string, string | number>)['--zoom'] = zoom
  return (
    <Image
      src={picture.src}
      alt={decorative ? '' : picture.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={className}
      style={style}
    />
  )
}
