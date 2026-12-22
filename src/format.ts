const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })

// Знак тенге ставим сами: в локали ru-RU браузеры выводят «KZT»
export function formatPrice(value: number) {
  return `${number.format(value)} ₸`
}
