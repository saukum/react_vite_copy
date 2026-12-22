import { SnowflakeIcon } from 'lucide-react'
import { FREE_DELIVERY_FROM, type Shape } from '../../shared/catalog'
import { Button } from '@/components/ui/button'
import { formatPrice } from '../format'
import { ToyArt } from './ToyArt'

// Игрушки висят на ниточках разной длины; на узком экране лишние скрыты
const toys: {
  shape: Shape
  colors: [string, string]
  string: number
  className?: string
}[] = [
  { shape: 'ball', colors: ['#ff6b6b', '#a80f2a'], string: 14 },
  { shape: 'star', colors: ['#fff0a8', '#e0a100'], string: 30 },
  { shape: 'striped', colors: ['#7cc8ff', '#1c5fa8'], string: 8 },
  { shape: 'bell', colors: ['#ffd966', '#a66c00'], string: 24 },
  { shape: 'dotted', colors: ['#4fd18b', '#0f6b43'], string: 12 },
  { shape: 'ball', colors: ['#ffe08a', '#b8790a'], string: 28, className: 'max-sm:hidden' },
  { shape: 'striped', colors: ['#ff8a8a', '#9c1c35'], string: 10, className: 'max-md:hidden' },
  { shape: 'star', colors: ['#fff0a8', '#e0a100'], string: 22, className: 'max-md:hidden' },
]

const flakes = [
  'top-14 left-[20%] size-3',
  'top-16 left-[62%] size-3',
  'bottom-3 left-[62%] size-4',
  'bottom-4 right-[7%] size-4',
]

interface Props {
  onShowCatalog: () => void
}

export function Banner({ onShowCatalog }: Props) {
  return (
    <section className="relative mt-3 mb-6 overflow-hidden rounded-xl bg-[oklch(0.34_0.07_160)] text-white shadow-xs ring-1 ring-foreground/10 dark:bg-[oklch(0.26_0.05_160)] sm:mt-4">
      {/* Гирлянда из игрушек из каталога: без анимации, чтобы не отвлекать */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-start justify-around px-2"
      >
        {toys.map((toy, i) => (
          <div key={i} className={`flex flex-col items-center ${toy.className ?? ''}`}>
            <div className="w-px bg-white/40" style={{ height: toy.string }} />
            <div className="size-9 sm:size-11">
              <ToyArt shape={toy.shape} colors={toy.colors} />
            </div>
          </div>
        ))}
      </div>

      {flakes.map((position) => (
        <SnowflakeIcon
          key={position}
          aria-hidden="true"
          className={`absolute text-white/25 ${position}`}
        />
      ))}

      <div className="relative grid justify-items-start gap-2 px-5 pt-5 pb-6 sm:gap-3 sm:px-8 sm:pt-8 sm:pb-10">
        <h1 className="max-w-[20ch] text-2xl font-semibold tracking-tight text-balance sm:text-4xl">
          Игрушки, с которых начинается праздник
        </h1>
        <p className="max-w-[44ch] text-sm text-white/75 sm:text-base">
          Шары, фигурки и гирлянды для вашей ёлки. Бесплатная доставка от{' '}
          {formatPrice(FREE_DELIVERY_FROM)}.
        </p>
        <Button
          className="mt-1 bg-brand text-brand-foreground hover:bg-brand/90"
          onClick={onShowCatalog}
        >
          Смотреть каталог
        </Button>
      </div>
    </section>
  )
}
