import type { UpdateItemInput } from '~~/shared/types/stock'
import { getDb } from '~~/server/utils/db'

interface ExistingItem {
  id: number
  name: string
  category_id: number
  quantity: number
  unit: string
  min_quantity: number
  ideal_quantity: number | null
  expiration_date: string | null
  expiry_alert_days: number
  location: string | null
  notes: string | null
}

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Identifiant d\'article invalide.' })
  }

  const db = getDb()
  const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ExistingItem | undefined
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Article introuvable.' })
  }

  const body = await readBody<UpdateItemInput>(event)

  const name = body.name !== undefined ? body.name.trim() : existing.name
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Le nom du produit ne peut pas être vide.' })
  }

  const categoryId = body.categoryId !== undefined ? Number(body.categoryId) : existing.category_id
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Catégorie invalide.' })
  }
  const catExists = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)
  if (!catExists) {
    throw createError({ statusCode: 404, statusMessage: 'Catégorie introuvable.' })
  }

  const quantity = body.quantity !== undefined ? Math.max(0, Number(body.quantity)) : existing.quantity
  const minQuantity = body.minQuantity !== undefined ? Math.max(0, Number(body.minQuantity)) : existing.min_quantity
  if (Number.isNaN(quantity) || Number.isNaN(minQuantity)) {
    throw createError({ statusCode: 400, statusMessage: 'Quantité invalide.' })
  }

  const idealQuantity =
    body.idealQuantity !== undefined
      ? (body.idealQuantity === null || body.idealQuantity === ('' as unknown) ? null : Math.max(0, Number(body.idealQuantity)))
      : existing.ideal_quantity

  const unit = body.unit !== undefined ? (body.unit.trim() || 'unité(s)') : existing.unit
  const expirationDate =
    body.expirationDate !== undefined ? (body.expirationDate ? body.expirationDate.trim() : null) : existing.expiration_date
  const expiryAlertDays =
    body.expiryAlertDays !== undefined ? Math.max(0, Number(body.expiryAlertDays)) : existing.expiry_alert_days
  const location = body.location !== undefined ? (body.location ? body.location.trim() : null) : existing.location
  const notes = body.notes !== undefined ? (body.notes ? body.notes.trim() : null) : existing.notes

  db.prepare(`
    UPDATE items
    SET name = ?, category_id = ?, quantity = ?, unit = ?, min_quantity = ?, ideal_quantity = ?,
        expiration_date = ?, expiry_alert_days = ?, location = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    name,
    categoryId,
    quantity,
    unit,
    minQuantity,
    idealQuantity,
    expirationDate,
    expiryAlertDays,
    location,
    notes,
    id
  )

  return { id, updated: true }
})
