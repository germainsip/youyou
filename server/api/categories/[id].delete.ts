import { getDb } from '~~/server/utils/db'

export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Identifiant de catégorie invalide.' })
  }

  const db = getDb()
  const existing = db.prepare('SELECT id, name, parent_id FROM categories WHERE id = ?').get(id) as
    | { id: number; name: string; parent_id: number | null }
    | undefined

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Catégorie introuvable.' })
  }

  const childCountRow = db.prepare('SELECT COUNT(*) AS count FROM categories WHERE parent_id = ?').get(id) as {
    count: number
  }
  if (childCountRow.count > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cette catégorie contient des sous-catégories. Supprimez-les ou déplacez-les d\'abord.'
    })
  }

  const query = getQuery(event)
  const reassignToIdRaw = query.reassignToId ? Number(query.reassignToId) : null

  const itemCountRow = db.prepare('SELECT COUNT(*) AS count FROM items WHERE category_id = ?').get(id) as {
    count: number
  }

  if (itemCountRow.count > 0) {
    if (reassignToIdRaw && Number.isInteger(reassignToIdRaw) && reassignToIdRaw !== id) {
      const target = db.prepare('SELECT id FROM categories WHERE id = ?').get(reassignToIdRaw)
      if (!target) {
        throw createError({ statusCode: 404, statusMessage: 'Catégorie de destination introuvable.' })
      }
      db.prepare('UPDATE items SET category_id = ?, updated_at = datetime(\'now\') WHERE category_id = ?').run(
        reassignToIdRaw,
        id
      )
    } else {
      throw createError({
        statusCode: 409,
        statusMessage: `Cette catégorie contient ${itemCountRow.count} article(s). Déplacez-les ou choisissez une catégorie de réaffectation.`
      })
    }
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id)
  return { deleted: true, id }
})
