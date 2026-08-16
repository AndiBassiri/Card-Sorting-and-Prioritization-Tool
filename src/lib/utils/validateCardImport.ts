/**
 * Validates a JSON card import payload.
 *
 * Expected shape:
 *   { "cards": [ { "id": "...", "label": "...", "description": "..." }, ... ] }
 *
 * Both the top-level wrapper and a bare array are accepted.
 */

export interface RawCard {
  id: string
  label: string
  description?: string | null
  metadata?: Record<string, string> | null
}

export interface CardImportResult {
  ok: boolean
  cards: RawCard[]
  errors: string[]
}

export function validateCardImport(raw: unknown): CardImportResult {
  const errors: string[] = []

  // Accept either { cards: [...] } or a bare array
  let items: unknown[]
  if (Array.isArray(raw)) {
    items = raw
  } else if (
    raw !== null &&
    typeof raw === 'object' &&
    'cards' in raw &&
    Array.isArray((raw as Record<string, unknown>).cards)
  ) {
    items = (raw as { cards: unknown[] }).cards
  } else {
    return {
      ok: false,
      cards: [],
      errors: [
        'Expected a JSON object with a "cards" array, e.g. { "cards": [ … ] }',
      ],
    }
  }

  if (items.length === 0) {
    return { ok: false, cards: [], errors: ['The cards array is empty.'] }
  }

  const cards: RawCard[] = []
  const seenIds = new Set<string>()

  items.forEach((item, idx) => {
    const pos = `Card ${idx + 1}`

    if (item === null || typeof item !== 'object') {
      errors.push(`${pos}: expected an object, got ${typeof item}.`)
      return
    }

    const obj = item as Record<string, unknown>

    // Required: id
    if (!obj.id || typeof obj.id !== 'string' || obj.id.trim() === '') {
      errors.push(`${pos}: "id" is required and must be a non-empty string.`)
    } else if (seenIds.has(obj.id.trim())) {
      errors.push(`${pos}: duplicate id "${obj.id.trim()}".`)
    } else {
      seenIds.add(obj.id.trim())
    }

    // Required: label
    if (!obj.label || typeof obj.label !== 'string' || obj.label.trim() === '') {
      errors.push(`${pos}: "label" is required and must be a non-empty string.`)
    }

    // Optional: description
    if (
      obj.description !== undefined &&
      obj.description !== null &&
      typeof obj.description !== 'string'
    ) {
      errors.push(`${pos}: "description" must be a string if provided.`)
    }

    // Optional: metadata — must be a plain object with string values
    if (obj.metadata !== undefined && obj.metadata !== null) {
      if (typeof obj.metadata !== 'object' || Array.isArray(obj.metadata)) {
        errors.push(`${pos}: "metadata" must be a plain object if provided.`)
      } else {
        const meta = obj.metadata as Record<string, unknown>
        for (const [k, v] of Object.entries(meta)) {
          if (typeof v !== 'string') {
            errors.push(
              `${pos}: metadata key "${k}" must have a string value.`
            )
          }
        }
      }
    }

    // Only push if this card had no critical errors
    if (
      obj.id &&
      typeof obj.id === 'string' &&
      obj.id.trim() &&
      !seenIds.has(`__dup_${obj.id.trim()}`) &&
      obj.label &&
      typeof obj.label === 'string' &&
      obj.label.trim()
    ) {
      cards.push({
        id: (obj.id as string).trim(),
        label: (obj.label as string).trim(),
        description:
          typeof obj.description === 'string' ? obj.description.trim() : null,
        metadata:
          obj.metadata && typeof obj.metadata === 'object' && !Array.isArray(obj.metadata)
            ? (obj.metadata as Record<string, string>)
            : null,
      })
    }
  })

  return {
    ok: errors.length === 0,
    cards,
    errors,
  }
}
