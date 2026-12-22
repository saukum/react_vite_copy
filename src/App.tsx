import { MessageCircleIcon, SearchIcon, ShoppingCartIcon, TreePineIcon } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import {
  categories,
  type Category,
  type Product,
} from '../shared/catalog'
import { fetchProducts } from './api'
import { Banner } from './components/Banner'
import type { CartLine } from './components/CartDrawer'
import { ProductCard } from './components/ProductCard'
import { ThemeSwitch } from './components/ThemeSwitch'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCart } from './useCart'
import { useTheme } from './useTheme'

// Корзина нужна не сразу: грузим её отдельным куском, чтобы ускорить старт
const loadCartDrawer = () => import('./components/CartDrawer')
const CartDrawer = lazy(() =>
  loadCartDrawer().then((module) => ({ default: module.CartDrawer })),
)

// Консультант тоже нужен не сразу
const loadConsultant = () => import('./components/Consultant')
const Consultant = lazy(() =>
  loadConsultant().then((module) => ({ default: module.Consultant })),
)

const sortOptions = {
  popular: 'Популярные',
  cheap: 'Подешевле',
  expensive: 'Подороже',
} as const

type Sort = keyof typeof sortOptions

function App() {
  const { theme: mode, chooseTheme } = useTheme()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('popular')
  const [cartOpen, setCartOpen] = useState(false)
  const [cartMounted, setCartMounted] = useState(false)
  const [consultantOpen, setConsultantOpen] = useState(false)
  const [consultantMounted, setConsultantMounted] = useState(false)
  const { cart, setQuantity, addItems, clear } = useCart()

  // Код корзины подтягиваем заранее, как только палец или курсор потянулись к кнопке
  const prefetchCart = () => void loadCartDrawer()

  const openCart = () => {
    setCartMounted(true)
    setCartOpen(true)
  }

  const openConsultant = () => {
    setConsultantMounted(true)
    setConsultantOpen(true)
  }

  useEffect(() => {
    fetchProducts().then(setProducts, () => setFailed(true))
  }, [attempt])

  const lines: CartLine[] = (products ?? [])
    .filter((product) => cart[product.id])
    .map((product) => ({ product, quantity: cart[product.id] }))
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)

  const needle = query.trim().toLowerCase()
  const visible = (products ?? []).filter(
    (product) =>
      (category === 'all' || product.category === category) &&
      product.name.toLowerCase().includes(needle),
  )
  if (sort === 'cheap') visible.sort((a, b) => a.price - b.price)
  if (sort === 'expensive') visible.sort((a, b) => b.price - a.price)

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="mx-auto flex h-14 max-w-300 items-center justify-between gap-2 px-3 sm:px-4">
          <a
            href="/"
            aria-label="Ёлкино"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return
              event.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            className="flex items-center gap-2 font-semibold whitespace-nowrap">
            <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
              <TreePineIcon className="size-4" />
            </span>
            {/* На самых узких экранах остаётся только значок: иначе не помещается кнопка «Консультант» */}
            <span className="max-[359px]:hidden">Ёлкино</span>
          </a>

          <div className="flex items-center gap-2">
            <ThemeSwitch mode={mode} onChange={chooseTheme} />
            <Button
              variant="outline"
              onClick={openConsultant}
              onPointerEnter={() => void loadConsultant()}
              onFocus={() => void loadConsultant()}
              onTouchStart={() => void loadConsultant()}
            >
              <MessageCircleIcon />
              Консультант
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="relative sm:hidden"
              onClick={openCart}
              onPointerEnter={prefetchCart}
              onFocus={prefetchCart}
              onTouchStart={prefetchCart}
              aria-label={`Корзина, товаров: ${count}`}
            >
              <ShoppingCartIcon />
              <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-medium text-brand-foreground">
                {count}
              </span>
            </Button>
            <Button
              variant="outline"
              className="hidden sm:inline-flex"
              onClick={openCart}
              onPointerEnter={prefetchCart}
              onFocus={prefetchCart}
            >
              <ShoppingCartIcon />
              Корзина ({count})
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-300 px-3 sm:px-4">
        <Banner onShowCatalog={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })} />

        <main id="catalog" className="scroll-mt-20 pb-12">
          <Tabs
            value={category}
            onValueChange={(value) => setCategory(value as Category | 'all')}
            className="gap-0"
          >
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0 mask-[linear-gradient(to_right,black_88%,transparent)] md:mask-none">
                {/* На телефоне вкладки прокручиваются по горизонтали */}
                <TabsList
                  aria-label="Категории"
                  className="h-auto w-full justify-start overflow-x-auto [scrollbar-width:none] sm:w-fit [&::-webkit-scrollbar]:hidden"
                >
                  <TabsTrigger value="all" className="h-10 flex-none px-4 sm:h-8">
                    Все
                  </TabsTrigger>
                  {(Object.keys(categories) as Category[]).map((key) => (
                    <TabsTrigger
                      key={key}
                      value={key}
                      className="h-10 flex-none px-4 sm:h-8"
                    >
                      {categories[key]}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Поиск"
                    aria-label="Поиск по названию"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="pl-9"
                  />
                </div>
                <NativeSelect
                  aria-label="Сортировка"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                  className="w-[52%] md:w-44"
                >
                  {Object.entries(sortOptions).map(([value, label]) => (
                    <NativeSelectOption key={value} value={value}>
                      {label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
            </div>

            {/* Минимальная высота не даёт подвалу прыгать, пока грузится каталог */}
            <TabsContent value={category} tabIndex={-1} className="min-h-[70svh] text-base">
              {failed ? (
                <div role="alert" className="grid justify-items-center gap-4 py-12">
                  <p>Не удалось загрузить каталог.</p>
                  <Button
                    onClick={() => {
                      setFailed(false)
                      setAttempt((n) => n + 1)
                    }}
                  >
                    Повторить
                  </Button>
                </div>
              ) : !products ? (
                <div className="grid justify-items-center gap-4 py-12 text-muted-foreground">
                  <Spinner className="size-8" aria-label="Загрузка каталога" />
                  <p>Распаковываем игрушки…</p>
                </div>
              ) : visible.length === 0 ? (
                <p className="py-12 text-center text-muted-foreground">
                  Ничего не нашлось. Попробуйте иначе.
                </p>
              ) : (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
                  {visible.map((product) => (
                    <li key={product.id}>
                      <ProductCard
                        product={product}
                        quantity={cart[product.id] ?? 0}
                        onQuantityChange={(next) => setQuantity(product.id, next)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </main>
      </div>

      <footer className="border-t px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center text-sm text-muted-foreground">
        Ёлкино — демонстрационный магазин новогодних игрушек
      </footer>

      {consultantMounted && (
        <Suspense fallback={null}>
          <Consultant
            open={consultantOpen}
            onClose={() => setConsultantOpen(false)}
            onOpen={openConsultant}
            onAddToCart={addItems}
          />
        </Suspense>
      )}

      {cartMounted && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            lines={lines}
            onClose={() => setCartOpen(false)}
            onQuantityChange={setQuantity}
            onOrdered={clear}
          />
        </Suspense>
      )}
    </>
  )
}

export default App
