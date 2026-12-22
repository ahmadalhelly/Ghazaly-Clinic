'use client'

import { useState, type CSSProperties } from 'react'

import { Photo } from '@/components/ui/Photo/Photo'
import { PhotoViewer } from '@/components/ui/PhotoViewer/PhotoViewer'
import type { Picture } from '@/domain/media'

import styles from './Prose.module.css'

export function ProsePhoto({ picture }: { picture: Picture }) {
  const [viewing, setViewing] = useState<number | null>(null)
  return (
    <>
      <button
        type="button"
        className={styles.photo}
        style={{ aspectRatio: 'var(--ratio)', '--ratio': picture.width / picture.height } as CSSProperties}
        aria-label={`كبّر الصورة: ${picture.alt}`}
        onClick={() => setViewing(0)}
      >
        <Photo picture={picture} sizes="(min-width: 1001px) 680px, 100vw" />
      </button>
      <PhotoViewer photos={[picture]} label={picture.alt} index={viewing} onIndexChange={setViewing} onClose={() => setViewing(null)} />
    </>
  )
}
