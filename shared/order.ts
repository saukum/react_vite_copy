// Черновик заказа от консультанта: типы и расчёт суммы. Используется сайтом и Worker.
import { deliveryPrice, type Product } from './catalog'

/** Сколько штук одного товара можно положить в заказ консультанта */
export const MAX_DRAFT_QUANTITY = 20

export interface DraftLine {
  id: string
  name: string
  quantity: number
  /** Цена за штуку в тенге */
  price: number
  /** Цена за все штуки в тенге */
  lineTotal: number
}

export interface OrderDraft {
  lines: DraftLine[]
  /** Сумма товаров в тенге */
  subtotal: number
  /** Доставка в тенге: бесплатно от порога из каталога */
  delivery: number
  /** К оплате в тенге */
  total: number
}

export interface DraftItem {
  product: Product
  quantity: number
}

/** Цены и суммы считаем только здесь, по каталогу. От модели и от браузера их не берём. */
export function buildDraft(items: DraftItem[]): OrderDraft {
  const lines = items.map(({ product, quantity }) => ({
    id: product.id,
    name: product.name,
    quantity,
    price: product.price,
    lineTotal: product.price * quantity,
  }))
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0)
  const delivery = deliveryPrice(subtotal)
  return { lines, subtotal, delivery, total: subtotal + delivery }
}

/** Что сайт шлёт при нажатии «Подтвердить»: только id и количество, без цен. */
export interface ConfirmItem {
  id: string
  quantity: number
}

export interface ConfirmedOrder {
  orderId: string
  total: number
}
