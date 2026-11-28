import { getDb } from '~~/server/utils/db'

export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Identifiant d\'article invalide.' })
  }

  const db = getDb()
  const result = db.prepare('DELETE FROM items WHERE id = ?').run(id)
  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Article introuvable.' })
  }

  return { deleted: true, id }
})
