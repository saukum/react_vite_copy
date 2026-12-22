import { SOURCE_SIDE } from '../shared/studio'

// Фон под прозрачным рисунком: модели удобнее нейтральный, а не чёрный
const BACKGROUND = '#f5f5f4'

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Не удалось прочитать картинку'))
    image.src = url
  })
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Не удалось подготовить фото'))),
      'image/png',
    )
  })
}

/** Рисунок товара с сайта (SVG) → PNG, который можно отправить модели. */
export async function svgToPng(svg: SVGSVGElement): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width', String(SOURCE_SIDE))
  copy.setAttribute('height', String(SOURCE_SIDE))
  copy.removeAttribute('style')

  const markup = new XMLSerializer().serializeToString(copy)
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
  try {
    const image = await loadImage(url)
    const canvas = document.createElement('canvas')
    canvas.width = SOURCE_SIDE
    canvas.height = SOURCE_SIDE
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Не удалось подготовить фото')
    context.fillStyle = BACKGROUND
    context.fillRect(0, 0, SOURCE_SIDE, SOURCE_SIDE)
    context.drawImage(image, 0, 0, SOURCE_SIDE, SOURCE_SIDE)
    return await toPng(canvas)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Своё фото: уменьшаем до размера, который принимает модель, и сохраняем как PNG. */
export async function fitPhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const scale = Math.min(1, SOURCE_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Не удалось подготовить фото')
    context.fillStyle = BACKGROUND
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await toPng(canvas)
  } finally {
    URL.revokeObjectURL(url)
  }
}
