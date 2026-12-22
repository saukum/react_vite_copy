import {
  MessageCircleIcon,
  MinusIcon,
  RotateCcwIcon,
  SendIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react'
import {
  MAX_HISTORY_MESSAGES,
  MAX_QUESTION_LENGTH,
  type ConsultantResponse,
  type HistoryMessage,
  type ToolCallLog,
} from '../../shared/consultant'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { askConsultant } from '../api'
import { OrderDraftCard, type DraftState } from './OrderDraftCard'

interface Props {
  open: boolean
  onClose: () => void
  /** Развернуть свёрнутый чат */
  onOpen: () => void
  /** Подтверждённый черновик: положить его товары в корзину сайта */
  onAddToCart: (items: { id: string; quantity: number }[]) => void
}

/** Один вопрос покупателя и ответ на него */
interface Turn {
  question: string
  reply: ConsultantResponse
  draftState: DraftState
}

function toHistory(turns: Turn[]): HistoryMessage[] {
  return turns
    .flatMap(({ question, reply, draftState }): HistoryMessage[] => [
      { role: 'user', text: question },
      {
        role: 'assistant',
        text: reply.answer,
        ...(reply.draft && {
          draft: {
            items: reply.draft.lines.map(({ id, quantity }) => ({ id, quantity })),
            status: draftState.status,
          },
        }),
      },
    ])
    .slice(-MAX_HISTORY_MESSAGES)
}

function CallLine({ call }: { call: ToolCallLog }) {
  const args = call.args === null ? call.rawArgs || '—' : JSON.stringify(call.args)
  return (
    <li className="grid gap-1 rounded-md border bg-muted/40 p-2.5 text-xs">
      <div>
        Функция: <code className="font-mono font-medium">{call.name}</code>
      </div>
      <div className="break-words">
        Аргументы: <code className="font-mono">{args}</code>
      </div>
      {call.found !== undefined && (
        <div>
          Товаров вернул код: <strong>{call.found}</strong>
        </div>
      )}
      {call.result && (
        <div>
          Вернул код: <strong>{call.result}</strong>
        </div>
      )}
      {call.error && <div className="text-destructive">Ошибка: {call.error}</div>}
    </li>
  )
}

function Question({ text }: { text: string }) {
  return (
    <p className="max-w-[85%] justify-self-end rounded-2xl bg-muted px-3.5 py-2 break-words whitespace-pre-wrap">
      {text}
    </p>
  )
}

export function Consultant({ open, onClose, onOpen, onAddToCart }: Props) {
  // На телефоне шторка выезжает снизу, на широком экране — справа
  const wide = useMediaQuery('(min-width: 640px)')
  const [question, setQuestion] = useState('')
  // Память чата живёт только здесь: перезагрузка страницы или «Новый чат» её стирают
  const [turns, setTurns] = useState<Turn[]>([])
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  // Ответ, который пришёл после «Нового чата», относится к старому: его выбрасываем
  const chat = useRef(0)
  const end = useRef<HTMLDivElement | null>(null)
  // Развёрнутый заново чат показываем с последнего сообщения
  const setEnd = useCallback((node: HTMLDivElement | null) => {
    end.current = node
    node?.scrollIntoView({ block: 'end' })
  }, [])
  // Сколько ответов покупатель видел, когда сворачивал чат
  const [seen, setSeen] = useState(0)

  const waiting = pending !== ''
  const confirming = turns.some((turn) => turn.draftState.sending)
  const tooLong = question.length > MAX_QUESTION_LENGTH
  const canSend = question.trim().length > 0 && !tooLong && !waiting && !confirming

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [turns.length, pending, error])

  const unread = turns.length > seen
  const collapse = () => {
    setSeen(turns.length)
    onClose()
  }

  const setDraftState = (index: number, draftState: DraftState) => {
    setTurns((previous) =>
      previous.map((turn, i) => (i === index ? { ...turn, draftState } : turn)),
    )
  }

  const startOver = () => {
    chat.current += 1
    setTurns([])
    setSeen(0)
    setQuestion('')
    setPending('')
    setError('')
  }

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = async (event) => {
    event.preventDefault()
    if (!canSend) return
    const text = question.trim()
    const chatId = chat.current
    setQuestion('')
    setPending(text)
    setError('')
    try {
      const reply = await askConsultant(text, toHistory(turns))
      if (chatId !== chat.current) return
      setTurns((previous) => [
        // Новый черновик заменяет прежний: у старого кнопки «Подтвердить» больше нет
        ...previous.map((turn) =>
          reply.draft && turn.draftState.status === 'pending'
            ? { ...turn, draftState: { status: 'replaced' as const } }
            : turn,
        ),
        { question: text, reply, draftState: { status: 'pending' } },
      ])
    } catch (caught) {
      if (chatId !== chat.current) return
      // Вопрос возвращаем в поле, чтобы его можно было отправить ещё раз
      setQuestion((current) => current || text)
      setError(caught instanceof Error ? caught.message : 'Что-то пошло не так')
    }
    setPending('')
  }

  return (
    <>
      {!open && (turns.length > 0 || waiting) && (
        <Button
          onClick={onOpen}
          className="fixed right-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 h-12 rounded-full px-5 shadow-lg sm:right-4"
        >
          {waiting ? <Spinner /> : <MessageCircleIcon />}
          <span role="status">
            {waiting ? 'Консультант думает…' : unread ? 'Новый ответ' : 'Вернуться в чат'}
          </span>
          {unread && !waiting && <span className="size-2 rounded-full bg-brand" />}
        </Button>
      )}
      <Sheet open={open} onOpenChange={(next) => !next && collapse()}>
        <SheetContent
          side={wide ? 'right' : 'bottom'}
          showCloseButton={false}
          aria-describedby={undefined}
          className="h-[92dvh] gap-0 rounded-t-3xl pb-[env(safe-area-inset-bottom)] sm:h-full sm:rounded-none"
        >
          <SheetHeader className="flex-row items-center justify-between gap-2">
            <SheetTitle className="text-xl">Консультант</SheetTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={startOver}
                disabled={(turns.length === 0 && !waiting) || confirming}
              >
                <RotateCcwIcon />
                Новый чат
              </Button>
              <SheetClose asChild>
                <Button variant="ghost" size="icon" aria-label="Свернуть чат" title="Свернуть чат">
                  <MinusIcon />
                </Button>
              </SheetClose>
            </div>
          </SheetHeader>

          <div
            className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 pb-4"
            aria-live="polite"
          >
            {turns.length === 0 && !waiting && (
              <p className="text-sm text-muted-foreground">
                Помогу выбрать игрушки и собрать заказ. Разговор запоминается, пока вы не
                начнёте новый чат или не перезагрузите страницу.
              </p>
            )}

            {turns.map(({ question, reply, draftState }, index) => (
              <section key={index} className="grid gap-3">
                <Question text={question} />
                <p className="text-base leading-relaxed whitespace-pre-wrap">{reply.answer}</p>

                {reply.draft && (
                  <OrderDraftCard
                    draft={reply.draft}
                    state={draftState}
                    onChange={(next) => setDraftState(index, next)}
                    disabled={waiting}
                    onAddToCart={onAddToCart}
                  />
                )}

                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer py-1">
                    Журнал:{' '}
                    {reply.calls.length === 0
                      ? 'без функции'
                      : reply.calls.map((call) => call.name).join(', ')}
                  </summary>
                  {reply.calls.length > 0 && (
                    <ul className="grid gap-2 pt-1 text-foreground">
                      {reply.calls.map((call, callIndex) => (
                        <CallLine key={callIndex} call={call} />
                      ))}
                    </ul>
                  )}
                </details>
              </section>
            ))}

            {waiting && (
              <>
                <Question text={pending} />
                <p className="text-sm text-muted-foreground" role="status">
                  Консультант думает…
                </p>
              </>
            )}

            {error && (
              <Alert variant="destructive" role="alert">
                <TriangleAlertIcon />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div ref={setEnd} />
          </div>

          <form onSubmit={handleSubmit} className="grid gap-2 border-t p-4">
            <Textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                // Enter отправляет, Shift+Enter переносит строку. Пока идёт набор
                // через IME, Enter только подтверждает слово
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              enterKeyHint="send"
              placeholder={
                turns.length === 0 ? 'Например: что подарить до 3000 ₸?' : 'Ваш ответ'
              }
              aria-label="Вопрос консультанту"
              aria-invalid={tooLong}
              className="max-h-32"
            />
            <div className="flex items-center justify-between gap-2">
              <span
                className={
                  tooLong ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
                }
              >
                {question.length} / {MAX_QUESTION_LENGTH}
              </span>
              <Button type="submit" disabled={!canSend}>
                {waiting ? <Spinner /> : <SendIcon />}
                Спросить
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
