import { getStockOverview } from '~~/server/utils/stock'

export default defineEventHandler(() => {
  const { categories, categoryTree } = getStockOverview()
  return { categories, categoryTree }
})
