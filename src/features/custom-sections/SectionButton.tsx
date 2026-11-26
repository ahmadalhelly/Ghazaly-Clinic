import { Button } from '@/components/ui/Button/Button'
import type { SectionAction } from '@/domain/custom-section'

export function SectionButton({ action, small }: { action: SectionAction; small?: boolean }) {
  if (action.kind === 'book') {
    return <Button variant="book" small={small} label={action.label} data-book="" data-book-procedure={action.procedure} />
  }
  return <Button variant="glass" small={small} label={action.label} href={action.href} />
}
