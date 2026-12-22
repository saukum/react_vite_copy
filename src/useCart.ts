import { useCallback, useEffect, useState } from 'react'
import { MAX_QUANTITY } from '../shared/catalog'

/** id товара → количество */
export type Cart = Record<string, number>

const STORAGE_KEY = 'cart'

function loadCart(): Cart {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return Object.fromEntries(
      Object.entries(Object(saved)).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) &&
          (entry[1] as number) > 0 &&
          (entry[1] as number) <= MAX_QUANTITY,
      ),
    )
  } catch {
    return {}
  }
}

export function useCart() {
  const [cart, setCart] = useState<Cart>(loadCart)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // Хранилище недоступно: корзина живёт до перезагрузки страницы.
    }
  }, [cart])

  const setQuantity = useCallback((id: string, quantity: number) => {
    setCart((current) => {
      const next = { ...current }
      if (quantity <= 0) delete next[id]
      else next[id] = Math.min(quantity, MAX_QUANTITY)
      return next
    })
  }, [])

  /** Добавляет товары к тому, что уже лежит в корзине (количество складывается). */
  const addItems = useCallback((items: { id: string; quantity: number }[]) => {
    setCart((current) => {
      const next = { ...current }
      for (const { id, quantity } of items) {
        next[id] = Math.min((next[id] ?? 0) + quantity, MAX_QUANTITY)
      }
      return next
    })
  }, [])

  const clear = useCallback(() => setCart({}), [])

  return { cart, setQuantity, addItems, clear }
}
