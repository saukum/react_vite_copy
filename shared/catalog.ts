// Каталог и правила магазина. Используется и сайтом, и Worker.

export const categories = {
  balls: 'Шары',
  figures: 'Фигурки',
  toppers: 'Верхушки',
  garlands: 'Гирлянды',
} as const

export type Category = keyof typeof categories

export type Shape =
  | 'ball'
  | 'striped'
  | 'dotted'
  | 'bell'
  | 'snowman'
  | 'house'
  | 'tree'
  | 'star'
  | 'spire'
  | 'lights'
  | 'beads'

export interface Product {
  id: string
  name: string
  description: string
  category: Category
  /** Цена в тенге */
  price: number
  shape: Shape
  /** Цвет словами: по нему консультант подбирает товар */
  color: string
  colors: [string, string]
  badge?: string
  /** Адрес фото, если владелец заменил рисунок через «Фотостудию»; задаёт сервер */
  photo?: string
}

export const products: Product[] = [
  {
    id: 'ruby-ball',
    name: 'Шар «Рубиновый»',
    description: 'Глянцевое стекло, диаметр 8 см',
    category: 'balls',
    price: 2300,
    shape: 'ball',
    color: 'красный',
    colors: ['#ff6b6b', '#a80f2a'],
    badge: 'Хит',
  },
  {
    id: 'frost-ball',
    name: 'Шар «Морозный узор»',
    description: 'Матовое стекло с белыми полосами, 8 см',
    category: 'balls',
    price: 2700,
    shape: 'striped',
    color: 'синий с белыми полосами',
    colors: ['#7cc8ff', '#1c5fa8'],
  },
  {
    id: 'confetti-ball',
    name: 'Шар «Конфетти»',
    description: 'Ручная роспись в горошек, 7 см',
    category: 'balls',
    price: 2500,
    shape: 'dotted',
    color: 'зелёный в горошек',
    colors: ['#4fd18b', '#0f6b43'],
  },
  {
    id: 'gold-ball',
    name: 'Шар «Золотой век»',
    description: 'Зеркальное напыление, 10 см',
    category: 'balls',
    price: 3500,
    shape: 'ball',
    color: 'золотой',
    colors: ['#ffe08a', '#b8790a'],
    badge: 'Новинка',
  },
  {
    id: 'snowman',
    name: 'Снеговик Тимоша',
    description: 'Подвесная фигурка в вязаном шарфе, 11 см',
    category: 'figures',
    price: 3900,
    shape: 'snowman',
    color: 'белый с красным',
    colors: ['#ffffff', '#d64545'],
  },
  {
    id: 'gingerbread-house',
    name: 'Пряничный домик',
    description: 'Расписное дерево, 9 см',
    category: 'figures',
    price: 3100,
    shape: 'house',
    color: 'коричневый',
    colors: ['#d9914f', '#8a4b1f'],
  },
  {
    id: 'little-tree',
    name: 'Ёлочка с огоньками',
    description: 'Стеклянная фигурка, 12 см',
    category: 'figures',
    price: 2900,
    shape: 'tree',
    color: 'зелёный',
    colors: ['#3fbf74', '#0d5c36'],
  },
  {
    id: 'bell',
    name: 'Колокольчик',
    description: 'Латунный, с настоящим звоном, 7 см',
    category: 'figures',
    price: 2200,
    shape: 'bell',
    color: 'золотистый',
    colors: ['#ffd966', '#a66c00'],
  },
  {
    id: 'star-topper',
    name: 'Звезда на макушку',
    description: 'С блёстками, высота 22 см',
    category: 'toppers',
    price: 5300,
    shape: 'star',
    color: 'золотой',
    colors: ['#fff0a8', '#e0a100'],
    badge: 'Хит',
  },
  {
    id: 'spire-topper',
    name: 'Пика «Классика»',
    description: 'Выдувное стекло, высота 30 см',
    category: 'toppers',
    price: 6900,
    shape: 'spire',
    color: 'красный',
    colors: ['#ff8a8a', '#9c1c35'],
  },
  {
    id: 'warm-lights',
    name: 'Гирлянда «Тёплый свет»',
    description: '100 светодиодов, 10 метров',
    category: 'garlands',
    price: 5900,
    shape: 'lights',
    color: 'тёплый жёлтый',
    colors: ['#ffd45c', '#ff7a45'],
  },
  {
    id: 'beads',
    name: 'Бусы «Клюква»',
    description: 'Ёлочные бусы, 5 метров',
    category: 'garlands',
    price: 2000,
    shape: 'beads',
    color: 'красный',
    colors: ['#ff5d73', '#8f0e2c'],
  },
]

export const MAX_QUANTITY = 99
/** Правило магазина: на сайте один заказ не дороже этой суммы за товары, в тенге */
export const MAX_ORDER_SUBTOTAL = 100000
export const DELIVERY_PRICE = 2100
export const FREE_DELIVERY_FROM = 18000

export function deliveryPrice(subtotal: number) {
  return subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_PRICE
}

/** Текст отказа, если сумма товаров больше лимита; иначе null. */
export function orderLimitError(subtotal: number): string | null {
  if (subtotal <= MAX_ORDER_SUBTOTAL) return null
  const money = (value: number) => `${value.toLocaleString('ru-RU')} ₸`
  return `Заказ на сайте не может быть дороже ${money(MAX_ORDER_SUBTOTAL)}, а здесь товаров на ${money(subtotal)}. Уменьшите количество`
}

export interface OrderItem {
  id: string
  quantity: number
}

export interface OrderRequest {
  name: string
  phone: string
  address: string
  items: OrderItem[]
}

export interface OrderResponse {
  orderId: string
  total: number
}
