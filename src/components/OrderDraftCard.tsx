import { CheckIcon, TriangleAlertIcon } from 'lucide-react'
import type { DraftStatus } from '../../shared/consultant'
import type { ConfirmedOrder, OrderDraft } from '../../shared/order'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { confirmDraft } from '../api'
import { formatPrice } from '../format'

/** Состояние черновика хранит чат: карточка исчезает, когда шторка закрыта */
export interface DraftState {
  status: DraftStatus
  sending?: boolean
  order?: ConfirmedOrder
  error?: string
}

/** Черновик заказа от консультанта. Заказ создаётся только кнопкой «Подтвердить». */
export function OrderDraftCard({
  draft,
  state,
  disabled,
  onChange,
  onAddToCart,
}: {
  draft: OrderDraft
  state: DraftState
  /** Пока консультант отвечает, черновик может смениться: кнопки ждут */
  disabled: boolean
  onChange: (next: DraftState) => void
  onAddToCart: (items: { id: string; quantity: number }[]) => void
}) {
  const { status, order, error } = state

  const confirm = async () => {
    onChange({ status: 'pending', sending: true })
    try {
      const items = draft.lines.map((line) => ({ id: line.id, quantity: line.quantity }))
      onChange({ status: 'confirmed', order: await confirmDraft(items) })
      // Заказ принят сервером: кладём те же товары в корзину сайта
      onAddToCart(items)
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Что-то пошло не так'
      onChange({ status: 'pending', error: message })
    }
  }

  if (order) {
    return (
      <Card size="sm" role="status">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckIcon className="size-4" />
            Заказ принят
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-1 text-sm">
          <p>
            Номер заказа: <strong>№ {order.orderId}</strong>
          </p>
          <p>
            Сумма: <strong>{formatPrice(order.total)}</strong>
          </p>
          <p>Товары добавлены в корзину.</p>
          <p className="text-xs text-muted-foreground">
            Это демо: заказ нигде не сохранён, оплата не списывается.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (status === 'cancelled' || status === 'replaced') {
    return (
      <Card size="sm" role="status">
        <CardContent className="text-sm text-muted-foreground">
          {status === 'cancelled' ? 'Черновик отменён' : 'Черновик заменён новым'}
        </CardContent>
      </Card>
    )
  }

  const busy = state.sending === true
  const locked = busy || disabled

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Черновик заказа</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <ul className="grid gap-1.5">
          {draft.lines.map((line) => (
            <li key={line.id} className="flex justify-between gap-3">
              <span className="min-w-0">
                {line.name}
                <span className="text-muted-foreground"> × {line.quantity}</span>
              </span>
              <span className="whitespace-nowrap">{formatPrice(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="grid gap-1 border-t pt-3">
          <div className="flex justify-between text-muted-foreground">
            <span>Товары</span>
            <span>{formatPrice(draft.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Доставка</span>
            <span>{draft.delivery === 0 ? 'Бесплатно' : formatPrice(draft.delivery)}</span>
          </div>
          <div className="flex justify-between pt-1 text-base font-bold">
            <span>Сумма</span>
            <span>{formatPrice(draft.total)}</span>
          </div>
        </div>
        {error && (
          <Alert variant="destructive" role="alert">
            <TriangleAlertIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
      <CardFooter className="gap-2">
        <Button className="flex-1" onClick={confirm} disabled={locked}>
          {busy && <Spinner />}
          Подтвердить
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => onChange({ status: 'cancelled' })}
          disabled={locked}
        >
          Отменить
        </Button>
      </CardFooter>
    </Card>
  )
}
