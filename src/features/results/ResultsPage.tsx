import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button/Button'

import type { Results } from './load-cases'
import { ResultsBoard } from './ResultsBoard'
import styles from './ResultsPage.module.css'

type Props = { title: string; results: Results; gateText: string; showSound: boolean; whatsapp: string; videos?: ReactNode }

export function ResultsPage({ title, results, gateText, showSound, whatsapp, videos }: Props) {
  return (
    <div className={`wrap ${styles.page}`}>
      <header className={styles.head}>
        <h1>{title}</h1>
        <p>النتيجة بتختلف من شخص للتاني، والدكتور بيوضح لك المتوقع لحالتك في الكشف.</p>
      </header>
      {results.cases.length > 0 ? (
        <ResultsBoard results={results} gateText={gateText} showSound={showSound} videos={videos} />
      ) : (
        <div className={`glass ${styles.empty}`}>
          <h2>الحالات بتتجهز للنشر.</h2>
          <p>مش بننشر أي صورة غير بموافقة مكتوبة من صاحبها. لحد ما الصور تنزل، احجز كشف أو كلمنا على واتساب.</p>
          <div className={styles.actions}>
            <Button variant="book" label="احجز كشف" data-book="" />
            <Button variant="glass" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} label="كلمنا على واتساب" />
          </div>
        </div>
      )}
    </div>
  )
}
