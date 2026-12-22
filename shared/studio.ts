// Общее для сайта и Worker: ограничения и формат ответов «Фотостудии».

/** Модель, которая переделывает фото по английскому промпту (Workers AI, binding AI) */
export const IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b'
/** Модель, которая переводит промпт с русского на английский */
export const TRANSLATE_MODEL = '@cf/google/gemma-4-26b-a4b-it'

/** Длина русского промпта: вместе с переводом должна влезть в метаданные R2 (2 КБ) */
export const MAX_PROMPT_LENGTH = 300
export const MAX_PROMPT_EN_LENGTH = 600
/** Сколько версий можно хранить у одного товара: лишние нужно удалить */
export const MAX_VERSIONS_PER_PRODUCT = 20
/** Исходное фото уменьшается до этой стороны перед отправкой модели */
export const SOURCE_SIDE = 512
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

/** Одна версия фото: что получилось и по какому промпту */
export interface PhotoVersion {
  id: string
  /** ISO-время создания */
  createdAt: string
  /** Промпт, как его написал владелец (по-русски) */
  prompt: string
  /** Перевод, который ушёл модели */
  promptEn: string
}

export interface StudioState {
  versions: PhotoVersion[]
  /** Загружено своё исходное фото (иначе исходное — рисунок товара на сайте) */
  hasSource: boolean
  /** Какая версия сейчас стоит на сайте; null — на сайте рисунок или другое фото */
  published: string | null
}

export interface TranslateResponse {
  english: string
}
