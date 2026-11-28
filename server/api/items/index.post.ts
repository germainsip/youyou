import type { CreateItemInput } from '~~/shared/types/stock'
import { getDb } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody<CreateItemInput>(event)
  const name = body?.name?.trim()

  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Le nom du produit est requis.' })
  }

  const categoryId = Number(body.categoryId)
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'La catégorie est requise.' })
  }

  const db = getDb()
  const catExists = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)
  if (!catExists) {
    throw createError({ statusCode: 404, statusMessage: 'Catégorie introuvable.' })
  }

  const quantity = Number(body.quantity ?? 0)
  const minQuantity = Number(body.minQuantity ?? 1)
  if (Number.isNaN(quantity) || quantity < 0) {
    throw createError({ statusCode: 400, statusMessage: 'La quantité doit être un nombre positif ou nul.' })
  }
  if (Number.isNaN(minQuantity) || minQuantity < 0) {
    throw createError({ statusCode: 400, statusMessage: 'Le seuil minimum doit être positif ou nul.' })
  }

  const idealQuantity =
    body.idealQuantity !== undefined && body.idealQuantity !== null && body.idealQuantity !== ('' as unknown)
      ? Number(body.idealQuantity)
      : null
  const unit = body.unit?.trim() || 'unité(s)'
  const expirationDate = body.expirationDate?.trim() || null
  const expiryAlertDays = Math.max(0, Number(body.expiryAlertDays ?? 7))
  const location = body.location?.trim() || null
  const notes = body.notes?.trim() || null

  const result = db.prepare(`
    INSERT INTO items (
      name, category_id, quantity, unit, min_quantity, ideal_quantity,
      expiration_date, expiry_alert_days, location, notes
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, categoryId, quantity, unit, minQuantity, idealQuantity, expirationDate, expiryAlertDays, location, notes)

  setResponseStatus(event, 201)
  return { id: Number(result.lastInsertRowid) }
})
