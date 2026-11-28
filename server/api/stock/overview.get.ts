import { getStockOverview } from '~~/server/utils/stock'

export default defineEventHandler(() => {
  return getStockOverview()
})
