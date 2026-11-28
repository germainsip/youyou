import { getDescendantCategoryIds, listAllCategories, listAllItems } from '~~/server/utils/stock'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const search = typeof query.q === 'string' ? query.q.trim().toLowerCase() : ''
  const categoryId = query.categoryId ? Number(query.categoryId) : null
  const filter = typeof query.filter === 'string' ? query.filter : 'all'
  const location = typeof query.location === 'string' ? query.location.trim() : ''

  const categories = listAllCategories()
  let items = listAllItems(categories)

  if (categoryId && Number.isInteger(categoryId)) {
    const allowedIds = getDescendantCategoryIds(categories, categoryId)
    items = items.filter((item) => allowedIds.has(item.categoryId))
  }

  if (search) {
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(search) ||
        item.categoryPath.some((p) => p.toLowerCase().includes(search)) ||
        (item.location && item.location.toLowerCase().includes(search)) ||
        (item.notes && item.notes.toLowerCase().includes(search))
    )
  }

  if (location) {
    items = items.filter((item) => item.location === location)
  }

  if (filter === 'alerts') {
    items = items.filter(
      (item) =>
        item.stockStatus === 'out' ||
        item.stockStatus === 'low' ||
        item.expiryStatus === 'expired' ||
        item.expiryStatus === 'soon'
    )
  } else if (filter === 'expiring') {
    items = items.filter((item) => item.expiryStatus === 'expired' || item.expiryStatus === 'soon')
  } else if (filter === 'low-stock') {
    items = items.filter((item) => item.stockStatus === 'out' || item.stockStatus === 'low')
  }

  return { items }
})
