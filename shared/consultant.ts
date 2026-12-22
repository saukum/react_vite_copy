// Общее для сайта и Worker: ограничения и формат ответа консультанта.

import type { ConfirmItem, OrderDraft } from './order'

export const MAX_QUESTION_LENGTH = 500

/** Сколько последних сообщений чата уходит модели: более ранние она не видит */
export const MAX_HISTORY_MESSAGES = 40
/** Длиннее этого прошлое сообщение обрезается */
export const MAX_HISTORY_TEXT = 1500

/** Что стало с черновиком: ждёт кнопки, заменён новым, подтверждён или отменён */
export const DRAFT_STATUSES = ['pending', 'replaced', 'confirmed', 'cancelled'] as const
export type DraftStatus = (typeof DRAFT_STATUSES)[number]

/**
 * Прошлое сообщение того же чата. Историю хранит только вкладка браузера и присылает
 * с каждым вопросом: на сервере ничего не остаётся, и чаты не могут смешаться.
 */
export type HistoryMessage =
  | { role: 'user'; text: string }
  | {
      role: 'assistant'
      text: string
      draft?: { items: ConfirmItem[]; status: DraftStatus }
    }

/** Что модель попросила вызвать и что вернул наш код. */
export interface ToolCallLog {
  /** Имя функции, которую запросила модель */
  name: string
  /** Аргументы как их прочитал код; null, если они не читаются как JSON */
  args: Record<string, unknown> | null
  /** Сырой текст аргументов, если их не удалось прочитать (обрезан) */
  rawArgs?: string
  /** Сколько товаров вернул код (для поиска по каталогу) */
  found?: number
  /** Что вернул код, если это не список товаров (например, время) */
  result?: string
  /** Что не так, если вызов не удался */
  error?: string
}

export interface ConsultantResponse {
  answer: string
  /** Черновик заказа, если модель его подготовила. Заказ ещё не оформлен. */
  draft?: OrderDraft
  /** Пустой список — модель не вызывала функцию */
  calls: ToolCallLog[]
}
