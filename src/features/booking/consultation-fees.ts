import type { BranchId } from '@/domain/branch'
import type { ProcedurePrice } from '@/domain/procedure'

// The price list has one "كشف" row per place, named like «🩺 كشف في العيادة - طنطا».
export function consultationFees(prices: ProcedurePrice[]): Partial<Record<BranchId, number>> {
  const fees: Partial<Record<BranchId, number>> = {}
  for (const price of prices) {
    if (price.kind !== 'consultation') continue
    const amount = price.tantaPriceEgp ?? price.cairoPriceEgp
    if (amount === null) continue
    if (price.name.includes('أونلاين')) fees.online = amount
    else if (price.name.includes('التجمع')) fees.tagamoa = price.cairoPriceEgp ?? amount
    else if (price.name.includes('طنطا')) fees.tanta = price.tantaPriceEgp ?? amount
  }
  return fees
}
