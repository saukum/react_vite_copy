import { MinusIcon, PlusIcon } from 'lucide-react'
import { MAX_QUANTITY } from '../../shared/catalog'
import { Button } from '@/components/ui/button'

interface Props {
  name: string
  quantity: number
  onChange: (quantity: number) => void
}

export function QuantityControl({ name, quantity, onChange }: Props) {
  return (
    <div className="flex items-center justify-between gap-1">
      <Button
        variant="secondary"
        size="icon"
        onClick={() => onChange(quantity - 1)}
        aria-label={`Убрать одну штуку: ${name}`}
      >
        <MinusIcon />
      </Button>
      <span aria-live="polite" className="min-w-7 text-center font-bold">
        {quantity}
      </span>
      <Button
        variant="secondary"
        size="icon"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`Добавить ещё одну штуку: ${name}`}
      >
        <PlusIcon />
      </Button>
    </div>
  )
}
