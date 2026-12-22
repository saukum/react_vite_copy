import type { Product } from '../../shared/catalog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card'
import { formatPrice } from '../format'
import { QuantityControl } from './QuantityControl'
import { ToyArt } from './ToyArt'

interface Props {
  product: Product
  quantity: number
  onQuantityChange: (quantity: number) => void
}

export function ProductCard({ product, quantity, onQuantityChange }: Props) {
  return (
    <Card className="h-full gap-0 py-0 shadow-xs dark:ring-foreground/15">
      <div className="relative grid place-items-center border-b bg-muted/50 p-4 sm:p-6">
        {product.badge && (
          <Badge variant="outline" className="absolute top-2 left-2 bg-background">
            {product.badge}
          </Badge>
        )}
        <div className="aspect-square w-full max-w-37.5">
          {product.photo ? (
            <img
              src={product.photo}
              alt={product.name}
              loading="lazy"
              className="size-full rounded-md object-contain"
            />
          ) : (
            <ToyArt shape={product.shape} colors={product.colors} />
          )}
        </div>
      </div>

      <CardHeader className="flex-1 gap-1 p-3 sm:p-4">
        <h2 className="text-sm leading-snug font-medium sm:text-base">
          {product.name}
        </h2>
        <CardDescription className="text-xs sm:text-sm">
          {product.description}
        </CardDescription>
      </CardHeader>

      <CardFooter className="flex-col items-stretch gap-2 bg-transparent p-3 pt-0 sm:flex-row sm:items-center sm:justify-between sm:p-4 sm:pt-0 border-t-0">
        <span className="text-base font-semibold tabular-nums sm:text-lg">
          {formatPrice(product.price)}
        </span>
        {quantity > 0 ? (
          <div className="sm:w-32">
            <QuantityControl
              name={product.name}
              quantity={quantity}
              onChange={onQuantityChange}
            />
          </div>
        ) : (
          <Button
            className="bg-brand text-brand-foreground hover:bg-brand/90"
            onClick={() => onQuantityChange(1)}
            aria-label={`Добавить в корзину: ${product.name}`}
          >
            В корзину
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
