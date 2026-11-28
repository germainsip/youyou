import type { UpdateCategoryInput } from '~~/shared/types/stock'
import { getDb } from '~~/server/utils/db'
import { getDescendantCategoryIds, listAllCategories } from '~~/server/utils/stock'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Identifiant de catégorie invalide.' })
  }

  const db = getDb()
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as
    | { id: number; name: string; parent_id: number | null; icon: string; color: string; is_perishable_default: number }
    | undefined

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Catégorie introuvable.' })
  }

  const body = await readBody<UpdateCategoryInput>(event)
  const nextName = body.name !== undefined ? body.name.trim() : existing.name
  if (!nextName) {
    throw createError({ statusCode: 400, statusMessage: 'Le nom de la catégorie ne peut pas être vide.' })
  }

  const nextParentId = body.parentId !== undefined ? body.parentId : existing.parent_id

  if (nextParentId !== null) {
    if (nextParentId === id) {
      throw createError({ statusCode: 400, statusMessage: 'Une catégorie ne peut pas être son propre parent.' })
    }
    const categories = listAllCategories()
    const descendants = getDescendantCategoryIds(categories, id)
    if (descendants.has(nextParentId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Impossible de déplacer une catégorie dans une de ses sous-catégories.'
      })
    }
    const parentExists = categories.some((c) => c.id === nextParentId)
    if (!parentExists) {
      throw createError({ statusCode: 404, statusMessage: 'Catégorie parente introuvable.' })
    }
  }

  const nextIcon = body.icon !== undefined ? (body.icon.trim() || 'i-lucide-folder') : existing.icon
  const nextColor = body.color !== undefined ? body.color : existing.color
  const nextPerishable =
    body.isPerishableDefault !== undefined
      ? (body.isPerishableDefault ? 1 : 0)
      : existing.is_perishable_default

  db.prepare(`
    UPDATE categories
    SET name = ?, parent_id = ?, icon = ?, color = ?, is_perishable_default = ?
    WHERE id = ?
  `).run(nextName, nextParentId, nextIcon, nextColor, nextPerishable, id)

  return {
    id,
    name: nextName,
    parentId: nextParentId,
    icon: nextIcon,
    color: nextColor,
    isPerishableDefault: Boolean(nextPerishable)
  }
})
