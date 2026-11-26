export type Picture = {
  src: string
  alt: string
  width: number
  height: number
  /** CSS object-position, from the focal point set in the dashboard. */
  focus?: string
}
