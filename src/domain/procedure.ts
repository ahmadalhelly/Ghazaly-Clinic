export type ProcedurePrice = {
  notionPageId: string
  name: string
  kind: 'consultation' | 'operation' | 'injection' | 'unknown'
  category: string
  tantaPriceEgp: number | null
  cairoPriceEgp: number | null
  isActiveInBot: boolean
}
