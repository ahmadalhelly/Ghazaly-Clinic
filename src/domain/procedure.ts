import type { Picture } from './media'

export type ProcedurePrice = {
  notionPageId: string
  name: string
  kind: 'consultation' | 'operation' | 'injection' | 'unknown'
  category: string
  tantaPriceEgp: number | null
  cairoPriceEgp: number | null
  isActiveInBot: boolean
}

export type ProcedureLink = { slug: string; title: string; term: string }

export type Specialty = {
  id: number
  name: string
  term: string
  summary: string
  photo: Picture
  procedures: ProcedureLink[]
}
