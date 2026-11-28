import type { CreateCategoryInput } from '~~/shared/types/stock'
import { getDb } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody<CreateCategoryInput>(event)
  const name = body?.name?.trim()

  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Le nom de la catégorie est requis.' })
  }

  const db = getDb()
  const parentId = body.parentId ?? null

  if (parentId !== null) {
    const parent = db.prepare('SELECT id FROM categories WHERE id = ?').get(parentId)
    if (!parent) {
      throw createError({ statusCode: 404, statusMessage: 'Catégorie parente introuvable.' })
    }
  }

  const duplicate = db.prepare(`
    SELECT id FROM categories
    WHERE LOWER(name) = LOWER(?) AND parent_id IS ?
  `).get(name, parentId)

  if (duplicate) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Une catégorie portant ce nom existe déjà à ce niveau.'
    })
  }

  const icon = body.icon?.trim() || 'i-lucide-folder'
  const color = body.color || 'neutral'
  const isPerishable = body.isPerishableDefault ? 1 : 0

  const result = db.prepare(`
    INSERT INTO categories (name, parent_id, icon, color, is_perishable_default)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, parentId, icon, color, isPerishable)

  setResponseStatus(event, 201)
  return {
    id: Number(result.lastInsertRowid),
    name,
    parentId,
    icon,
    color,
    isPerishableDefault: Boolean(isPerishable)
  }
})
