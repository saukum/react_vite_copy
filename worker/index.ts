import { handleConsultant } from './consultant'
import { handleOrderConfirm } from './order'
import { handlePhoto, handleStudio, sitePhotos } from './studio'
import {
  MAX_QUANTITY,
  deliveryPrice,
  orderLimitError,
  products,
  type OrderResponse,
} from '../shared/catalog'

function error(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

function isFilled(value: unknown, maxLength: number): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= maxLength
  )
}

// Цены считаются здесь по каталогу: суммам из браузера доверять нельзя.
function subtotalOf(items: unknown): number | null {
  if (!Array.isArray(items) || items.length === 0) return null
  if (items.length > products.length) return null

  let subtotal = 0
  for (const item of items) {
    const product = products.find((p) => p.id === item?.id)
    const quantity: unknown = item?.quantity
    if (
      !product ||
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY
    ) {
      return null
    }
    subtotal += product.price * quantity
  }
  return subtotal
}

async function createOrder(request: Request) {
  let body: Record<string, unknown>
  try {
    body = Object(await request.json())
  } catch {
    return error('Некорректный запрос')
  }

  if (!isFilled(body.name, 100)) return error('Укажите имя')
  if (
    !isFilled(body.phone, 30) ||
    body.phone.replace(/\D/g, '').length < 10
  ) {
    return error('Укажите телефон полностью')
  }
  if (!isFilled(body.address, 300)) return error('Укажите адрес доставки')

  const subtotal = subtotalOf(body.items)
  if (subtotal === null) return error('Проверьте состав корзины')
  const overLimit = orderLimitError(subtotal)
  if (overLimit) return error(overLimit)

  // Демо: заказ проверяется, но пока никуда не сохраняется.
  const order: OrderResponse = {
    orderId: crypto.randomUUID().slice(0, 8).toUpperCase(),
    total: subtotal + deliveryPrice(subtotal),
  }
  return Response.json(order, { status: 201 })
}

// Фото, которые владелец поставил на сайт через «Фотостудию», заменяют рисунок товара
async function listProducts(env: Env): Promise<Response> {
  const photos = await sitePhotos(env)
  return Response.json(
    products.map((product) => ({ ...product, photo: photos.get(product.id) })),
  )
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url)

    if (pathname === '/api/products' && request.method === 'GET') {
      return listProducts(env)
    }

    if (pathname.startsWith('/api/photo/') && request.method === 'GET') {
      return handlePhoto(request, env, pathname)
    }

    const studio = await handleStudio(request, env, pathname)
    if (studio) return studio

    if (pathname === '/api/orders' && request.method === 'POST') {
      return createOrder(request)
    }

    if (pathname === '/api/consultant' && request.method === 'POST') {
      return handleConsultant(request, env)
    }

    if (pathname === '/api/consultant/order' && request.method === 'POST') {
      return handleOrderConfirm(request)
    }

    return error('Не найдено', 404)
  },
} satisfies ExportedHandler<Env>
