import type { BranchId } from './branch'

export type Closure = {
  notionPageId: string
  reason: string
  from: string
  to: string
  branch: BranchId | 'all'
  isActive: boolean
}
