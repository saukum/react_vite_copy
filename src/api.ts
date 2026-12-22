import type { ConsultantResponse, HistoryMessage } from '../shared/consultant'
import type { ConfirmItem, ConfirmedOrder } from '../shared/order'
import type { OrderRequest, OrderResponse, Product } from '../shared/catalog'

export async function fetchProducts(): Promise<Product[]> {
  const response = await fetch('/api/products')
  if (!response.ok) throw new Error('Не удалось загрузить каталог')
  return response.json()
}

export async function createOrder(order: OrderRequest): Promise<OrderResponse> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  }).catch(() => {
    throw new Error('Нет связи с сервером. Попробуйте ещё раз.')
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string
    } | null
    throw new Error(body?.error ?? 'Не удалось оформить заказ')
  }
  return response.json()
}

export async function askConsultant(
  question: string,
  history: HistoryMessage[],
): Promise<ConsultantResponse> {
  const response = await fetch('/api/consultant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, history }),
  }).catch(() => {
    throw new Error('Нет связи с сервером. Попробуйте ещё раз.')
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string
    } | null
    throw new Error(body?.error ?? 'Консультант не ответил')
  }
  return response.json()
}

/** Подтверждение черновика: шлём только id и количество, сумму сервер считает сам. */
export async function confirmDraft(items: ConfirmItem[]): Promise<ConfirmedOrder> {
  const response = await fetch('/api/consultant/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  }).catch(() => {
    throw new Error('Нет связи с сервером. Попробуйте ещё раз.')
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string
    } | null
    throw new Error(body?.error ?? 'Не удалось подтвердить заказ')
  }
  return response.json()
}
