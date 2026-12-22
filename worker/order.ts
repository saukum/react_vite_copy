import { orderLimitError, products, type Product } from '../shared/catalog'
import {
  MAX_DRAFT_QUANTITY,
  buildDraft,
  type ConfirmedOrder,
  type DraftItem,
  type OrderDraft,
} from '../shared/order'

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidQuantity(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_DRAFT_QUANTITY
  )
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'“”„.,;:!?()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const allNames = products.map((product) => product.name).join('; ')

/** Ищем товар по названию от модели: точное совпадение или единственный подходящий. */
function findByName(name: string): { product: Product } | { error: string } {
  const wanted = normalize(name)
  if (wanted.length < 2) return { error: `Нет такого товара: «${name}»` }

  const exact = products.filter((product) => normalize(product.name) === wanted)
  if (exact.length === 1) return { product: exact[0] }

  // Слова могут идти в другом порядке: «рубиновый шар» вместо «Шар «Рубиновый»»
  const words = wanted.split(' ')
  const similar = products.filter((product) => {
    // Покупатель и модель называют товар и с цветом: «Пика «Классика», красный»
    const full = normalize(`${product.name} ${product.color}`)
    return words.every((word) => full.includes(word))
  })
  if (similar.length === 1) return { product: similar[0] }
  if (similar.length > 1) {
    return {
      error: `Название «${name}» подходит нескольким товарам: ${similar
        .map((product) => product.name)
        .join('; ')}. Укажи точное название`,
    }
  }
  return { error: `Нет такого товара: «${name}». Названия в каталоге: ${allNames}` }
}

/** Склеиваем повторы одного товара и следим, чтобы штук не стало больше лимита. */
function merge(items: DraftItem[]): DraftItem[] | { error: string } {
  const merged = new Map<string, DraftItem>()
  for (const { product, quantity } of items) {
    const total = (merged.get(product.id)?.quantity ?? 0) + quantity
    if (total > MAX_DRAFT_QUANTITY) {
      return { error: `«${product.name}»: не больше ${MAX_DRAFT_QUANTITY} штук в заказе` }
    }
    merged.set(product.id, { product, quantity: total })
  }
  return [...merged.values()]
}

export type PrepareResult =
  | { draft: OrderDraft; forModel: unknown; error?: never }
  | { error: string }

/**
 * Функция prepare_order. Только готовит черновик: ничего не создаёт и не сохраняет.
 * Аргументы от модели проверяются здесь: цены и сумму она не присылает, их считает код.
 */
export function prepareOrder(args: Record<string, unknown>): PrepareResult {
  const { items } = args
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'items должен быть непустым списком из объектов {name, quantity}' }
  }
  if (items.length > products.length) {
    return { error: `В списке не больше ${products.length} позиций` }
  }

  const problems: string[] = []
  const found: DraftItem[] = []
  for (const item of items) {
    if (!isPlainObject(item) || typeof item.name !== 'string' || item.name.trim() === '' || item.name.length > 100) {
      problems.push('Каждая позиция должна быть объектом {name, quantity} с названием товара')
      continue
    }
    const product = findByName(item.name)
    if ('error' in product) {
      problems.push(product.error)
      continue
    }
    if (!isValidQuantity(item.quantity)) {
      problems.push(
        `Количество у «${item.name}» должно быть целым числом от 1 до ${MAX_DRAFT_QUANTITY}`,
      )
      continue
    }
    found.push({ product: product.product, quantity: item.quantity })
  }
  if (problems.length > 0) return { error: problems.join('. ') }

  const merged = merge(found)
  if (!Array.isArray(merged)) return merged

  const draft = buildDraft(merged)
  const overLimit = orderLimitError(draft.subtotal)
  if (overLimit) return { error: overLimit }
  return {
    draft,
    forModel: {
      status:
        'Черновик готов. Заказ НЕ оформлен: покупатель сам подтвердит его кнопкой «Подтвердить» на сайте.',
      lines: draft.lines.map((line) => ({
        name: line.name,
        quantity: line.quantity,
        price_tenge: line.price,
        line_total_tenge: line.lineTotal,
      })),
      subtotal_tenge: draft.subtotal,
      delivery_tenge: draft.delivery,
      total_tenge: draft.total,
    },
  }
}

function fail(message: string) {
  return Response.json({ error: message }, { status: 400 })
}

/**
 * Подтверждение заказа: сайт присылает только id и количество. Товары проверяются
 * заново и сумма считается заново. Демо: заказ никуда не сохраняется.
 */
export async function handleOrderConfirm(request: Request) {
  const text = await request.text()
  let items: unknown
  try {
    items = text.length <= 4000 ? Object(JSON.parse(text)).items : undefined
  } catch {
    return fail('Некорректный запрос')
  }

  if (!Array.isArray(items) || items.length === 0 || items.length > products.length) {
    return fail('Проверьте состав заказа')
  }

  const checked: DraftItem[] = []
  const seen = new Set<string>()
  for (const item of items) {
    const product = isPlainObject(item)
      ? products.find((candidate) => candidate.id === item.id)
      : undefined
    if (!product || !isPlainObject(item) || !isValidQuantity(item.quantity) || seen.has(product.id)) {
      return fail('Проверьте состав заказа')
    }
    seen.add(product.id)
    checked.push({ product, quantity: item.quantity })
  }

  const draft = buildDraft(checked)
  const overLimit = orderLimitError(draft.subtotal)
  if (overLimit) return fail(overLimit)

  const order: ConfirmedOrder = {
    orderId: crypto.randomUUID().slice(0, 8).toUpperCase(),
    total: draft.total,
  }
  return Response.json(order, { status: 201 })
}
