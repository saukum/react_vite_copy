import { ArrowLeftIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react'
import { useEffect, useState, type ComponentProps } from 'react'
import {
  FREE_DELIVERY_FROM,
  deliveryPrice,
  type OrderResponse,
  type Product,
} from '../../shared/catalog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useMediaQuery } from '@/hooks/use-media-query'
import { createOrder } from '../api'
import { formatPrice } from '../format'
import { QuantityControl } from './QuantityControl'
import { ToyArt } from './ToyArt'

export interface CartLine {
  product: Product
  quantity: number
}

interface Props {
  open: boolean
  lines: CartLine[]
  onClose: () => void
  onQuantityChange: (id: string, quantity: number) => void
  onOrdered: () => void
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={bold ? 'flex justify-between pt-1 text-lg font-bold' : 'flex justify-between'}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

export function CartDrawer({
  open,
  lines,
  onClose,
  onQuantityChange,
  onOrdered,
}: Props) {
  // На телефоне корзина выезжает снизу, на широком экране — справа
  const wide = useMediaQuery('(min-width: 640px)')
  const [checkout, setCheckout] = useState(false)
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  // После закрытия сбрасываем состояние, но не раньше конца анимации
  useEffect(() => {
    if (open) return
    const timer = setTimeout(() => {
      setCheckout(false)
      setOrder(null)
      setError('')
    }, 300)
    return () => clearTimeout(timer)
  }, [open])

  const subtotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  )
  const delivery = deliveryPrice(subtotal)

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSending(true)
    setError('')
    try {
      const created = await createOrder({
        name: String(form.get('name')),
        phone: String(form.get('phone')),
        address: String(form.get('address')),
        items: lines.map((line) => ({
          id: line.product.id,
          quantity: line.quantity,
        })),
      })
      setOrder(created)
      onOrdered()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Что-то пошло не так')
    } finally {
      setSending(false)
    }
  }

  const title = order ? 'Спасибо!' : checkout ? 'Оформление' : 'Корзина'

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side={wide ? 'right' : 'bottom'}
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[92dvh] overflow-y-auto rounded-t-3xl pb-[env(safe-area-inset-bottom)] sm:max-h-none sm:rounded-none"
      >
        <SheetHeader className="flex-row items-center justify-between pb-0">
          <SheetTitle className="text-xl">{title}</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" aria-label="Закрыть корзину">
              <XIcon />
            </Button>
          </SheetClose>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4 pb-6">
          {order ? (
            <div className="grid justify-items-center gap-4 py-2 text-center">
              <p>
                Заказ <strong>№ {order.orderId}</strong> на сумму{' '}
                <strong>{formatPrice(order.total)}</strong> принят.
              </p>
              <Alert className="text-left">
                <InfoIcon />
                <AlertDescription>
                  Это демо-версия магазина: заказ никуда не отправлен, оплата не
                  списывается.
                </AlertDescription>
              </Alert>
              <Button onClick={onClose}>Вернуться в каталог</Button>
            </div>
          ) : lines.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              Пока пусто. Выберите игрушки для ёлки!
            </p>
          ) : (
            <>
              {!checkout && (
                <ul>
                  {lines.map(({ product, quantity }, index) => (
                    <li key={product.id}>
                      {index > 0 && <Separator />}
                      <div className="flex items-center gap-3 py-2">
                        <div className="size-12 shrink-0">
                          <ToyArt shape={product.shape} colors={product.colors} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div>{product.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatPrice(product.price * quantity)}
                          </div>
                        </div>
                        <QuantityControl
                          name={product.name}
                          quantity={quantity}
                          onChange={(next) => onQuantityChange(product.id, next)}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid gap-1">
                <Row label="Товары" value={formatPrice(subtotal)} />
                <Row
                  label="Доставка"
                  value={delivery ? formatPrice(delivery) : 'Бесплатно'}
                />
                <Separator className="my-1" />
                <Row label="Итого" value={formatPrice(subtotal + delivery)} bold />
              </div>

              {delivery > 0 && (
                <div className="grid gap-2">
                  <p className="text-sm text-muted-foreground">
                    До бесплатной доставки {formatPrice(FREE_DELIVERY_FROM - subtotal)}
                  </p>
                  <Progress
                    value={(subtotal / FREE_DELIVERY_FROM) * 100}
                    aria-label="Прогресс до бесплатной доставки"
                    className="h-1.5"
                  />
                </div>
              )}

              {checkout ? (
                <form className="grid gap-4" onSubmit={handleSubmit}>
                  <Alert>
                    <TriangleAlertIcon />
                    <AlertDescription>
                      Демо-режим: не вводите настоящие личные данные.
                    </AlertDescription>
                  </Alert>
                  <Field label="Имя">
                    <Input name="name" autoComplete="name" required maxLength={100} />
                  </Field>
                  <Field label="Телефон">
                    <Input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+7 900 000-00-00"
                      required
                      maxLength={30}
                    />
                  </Field>
                  <Field label="Адрес доставки">
                    <Textarea
                      name="address"
                      autoComplete="street-address"
                      rows={2}
                      required
                      maxLength={300}
                    />
                  </Field>
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription className="text-destructive">
                        {error}
                      </AlertDescription>
                    </Alert>
                  )}
                  <Button type="submit" size="lg" disabled={sending}>
                    {sending && <Spinner />}
                    {sending ? 'Отправляем…' : 'Подтвердить заказ'}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setCheckout(false)}>
                    <ArrowLeftIcon />
                    Назад в корзину
                  </Button>
                </form>
              ) : (
                <Button size="lg" onClick={() => setCheckout(true)}>
                  Оформить заказ
                </Button>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
