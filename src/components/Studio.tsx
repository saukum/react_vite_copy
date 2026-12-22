import {
  ArrowLeftIcon,
  CheckIcon,
  DownloadIcon,
  ImageUpIcon,
  LogOutIcon,
  SparklesIcon,
  Trash2Icon,
  Undo2Icon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { products } from '../../shared/catalog'
import {
  MAX_PROMPT_LENGTH,
  MAX_VERSIONS_PER_PRODUCT,
  type PhotoVersion,
  type StudioState,
} from '../../shared/studio'
import {
  StudioError,
  checkToken,
  deleteVersion,
  fetchImage,
  fetchState,
  generateVersion,
  loadToken,
  publishVersion,
  removeSource,
  saveToken,
  translatePrompt,
  unpublishProduct,
  uploadSource,
} from '../studioApi'
import { fitPhoto, svgToPng } from '../studioImage'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { ToyArt } from './ToyArt'

/** Картинки закрыты паролем: грузим с заголовком и показываем через blob-адрес. */
function useStudioImage(token: string, path: string | null, revision = 0) {
  const [image, setImage] = useState<{ url: string; type: string } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setImage(null)
    setFailed(false)
    if (!path) return
    let cancelled = false
    let objectUrl = ''
    fetchImage(token, path).then(
      (blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setImage({ url: objectUrl, type: blob.type })
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [token, path, revision])

  return { image, failed }
}

function extensionOf(type: string) {
  if (type === 'image/jpeg') return 'jpg'
  if (type === 'image/webp') return 'webp'
  return 'png'
}

function saveFile(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ---------- Вход ----------

function Login({ onEnter }: { onEnter: (token: string) => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!value || checking) return
    setChecking(true)
    setError(null)
    try {
      await checkToken(value)
      onEnter(value)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось войти')
    } finally {
      setChecking(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-sm gap-4 py-16">
      <h1 className="text-xl font-semibold">Фотостудия</h1>
      <p className="text-sm text-muted-foreground">
        Страница для владельца магазина. Введите пароль студии.
      </p>
      <div className="grid gap-2">
        <Label htmlFor="studio-password">Пароль</Label>
        <Input
          id="studio-password"
          type="password"
          autoComplete="current-password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
        />
      </div>
      {error && <Alert variant="destructive">{error}</Alert>}
      <Button type="submit" disabled={!value || checking}>
        {checking && <Spinner />}
        Войти
      </Button>
    </form>
  )
}

// ---------- Версия ----------

interface VersionCardProps {
  token: string
  productId: string
  version: PhotoVersion
  number: number
  published: boolean
  disabled: boolean
  onPublish: () => void
  onDelete: () => void
}

function VersionCard({
  token,
  productId,
  version,
  number,
  published,
  disabled,
  onPublish,
  onDelete,
}: VersionCardProps) {
  const { image, failed } = useStudioImage(
    token,
    `/api/studio/version/${productId}/${version.id}`,
  )

  return (
    <Card className="gap-0 py-0 shadow-xs dark:ring-foreground/15">
      <div className="relative grid aspect-square place-items-center border-b bg-muted/50">
        {image ? (
          <img
            src={image.url}
            alt={`Версия ${number}`}
            className="size-full object-contain"
          />
        ) : failed ? (
          <p className="px-4 text-center text-sm text-muted-foreground">
            Не удалось загрузить фото
          </p>
        ) : (
          <Spinner className="size-6 text-muted-foreground" aria-label="Загрузка фото" />
        )}
        {published && (
          <Badge className="absolute top-2 left-2">
            <CheckIcon /> На сайте
          </Badge>
        )}
      </div>

      <div className="grid gap-2 p-3">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Версия {number}</span>
          <span className="ml-auto">{formatDate(version.createdAt)}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="-my-1 -mr-1"
            disabled={disabled || published}
            onClick={onDelete}
            aria-label={`Удалить версию ${number}`}
            title={published ? 'Сначала верните прежнее фото на сайте' : 'Удалить версию'}
          >
            <Trash2Icon />
          </Button>
        </div>
        <p className="text-sm break-words">{version.prompt}</p>
        <p className="text-xs break-words text-muted-foreground">
          <span className="font-medium">Перевод:</span> {version.promptEn}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 p-3 pt-0">
        <Button
          variant="outline"
          size="sm"
          disabled={!image}
          onClick={() =>
            image &&
            saveFile(image.url, `${productId}-v${number}.${extensionOf(image.type)}`)
          }
        >
          <DownloadIcon />
          Скачать
        </Button>
        <Button
          size="sm"
          disabled={disabled || published}
          onClick={onPublish}
        >
          {published ? 'Стоит на сайте' : 'Заменить на сайте'}
        </Button>
      </div>
    </Card>
  )
}

// ---------- Рабочая область ----------

function Workspace({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [productId, setProductId] = useState(products[0].id)
  const product = products.find((item) => item.id === productId) ?? products[0]
  const [state, setState] = useState<StudioState | null>(null)
  const [loadFailed, setLoadFailed] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState<'translate' | 'generate' | null>(null)
  const [translation, setTranslation] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Что-то делается с версией или исходником: на это время кнопки выключены
  const [working, setWorking] = useState(false)
  const [sourceRevision, setSourceRevision] = useState(0)
  const artRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const source = useStudioImage(
    token,
    state?.hasSource ? `/api/studio/source/${productId}` : null,
    sourceRevision,
  )

  useEffect(() => {
    let cancelled = false
    setState(null)
    setLoadFailed(null)
    setTranslation(null)
    setError(null)
    fetchState(token, productId).then(
      (loaded) => {
        if (!cancelled) setState(loaded)
      },
      (cause: unknown) => {
        if (cancelled) return
        if (cause instanceof StudioError && cause.status === 401) return onLogout()
        setLoadFailed(cause instanceof Error ? cause.message : 'Не удалось загрузить')
      },
    )
    return () => {
      cancelled = true
    }
  }, [token, productId, reload, onLogout])

  function fail(cause: unknown) {
    if (cause instanceof StudioError && cause.status === 401) return onLogout()
    setError(cause instanceof Error ? cause.message : 'Что-то пошло не так')
  }

  const locked = busy !== null || working

  async function create() {
    const text = prompt.trim()
    if (!text || !state || locked) return
    setBusy('translate')
    setError(null)
    setTranslation(null)
    try {
      // 1. Переводим промпт и показываем перевод
      const english = await translatePrompt(token, text)
      setTranslation(english)
      setBusy('generate')

      // 2. Отправляем модели исходное фото и перевод
      let image: Blob | undefined
      if (!state.hasSource) {
        const svg = artRef.current?.querySelector('svg')
        if (!svg) throw new Error('Нет рисунка товара')
        image = await svgToPng(svg)
      }
      const version = await generateVersion(token, {
        product: productId,
        prompt: text,
        promptEn: english,
        image,
      })
      setState((current) =>
        current && { ...current, versions: [version, ...current.versions] },
      )
    } catch (cause) {
      fail(cause)
    } finally {
      setBusy(null)
    }
  }

  /** Выполняет действие над сервером и обновляет состояние. */
  async function act(action: () => Promise<void>, apply: (current: StudioState) => StudioState) {
    setWorking(true)
    setError(null)
    try {
      await action()
      setState((current) => current && apply(current))
    } catch (cause) {
      fail(cause)
    } finally {
      setWorking(false)
    }
  }

  async function chooseFile(file: File | undefined) {
    if (!file) return
    setWorking(true)
    setError(null)
    try {
      const fitted = await fitPhoto(file)
      await uploadSource(token, productId, fitted)
      setSourceRevision((n) => n + 1)
      setState((current) => current && { ...current, hasSource: true })
    } catch (cause) {
      fail(cause)
    } finally {
      setWorking(false)
    }
  }

  const versions = state?.versions ?? []
  const publishedNumber = state?.published
    ? versions.length - versions.findIndex((v) => v.id === state.published)
    : 0

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start">
      {/* Слева: выбор товара, исходное фото, промпт */}
      <section className="grid gap-4 lg:sticky lg:top-20">
        <div className="grid gap-2">
          <Label htmlFor="studio-product">Товар</Label>
          <NativeSelect
            id="studio-product"
            className="w-full"
            value={productId}
            disabled={locked}
            onChange={(event) => setProductId(event.target.value)}
          >
            {products.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <Card className="gap-0 py-0 shadow-xs dark:ring-foreground/15">
          <div className="grid aspect-square place-items-center border-b bg-muted/50 p-6">
            {state?.hasSource ? (
              source.image ? (
                <img
                  src={source.image.url}
                  alt={`Исходное фото: ${product.name}`}
                  className="size-full object-contain"
                />
              ) : source.failed ? (
                <p className="text-center text-sm text-muted-foreground">
                  Не удалось загрузить фото
                </p>
              ) : (
                <Spinner className="size-6 text-muted-foreground" />
              )
            ) : (
              <div ref={artRef} className="aspect-square w-full max-w-60">
                <ToyArt shape={product.shape} colors={product.colors} />
              </div>
            )}
          </div>
          <div className="grid gap-2 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium">Исходное фото</span>
              <span className="text-xs text-muted-foreground">
                {state?.hasSource ? 'своё фото' : 'рисунок с сайта'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  void chooseFile(file)
                }}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={locked || !state}
                onClick={() => fileRef.current?.click()}
              >
                <ImageUpIcon />
                Загрузить своё фото
              </Button>
              {state?.hasSource && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={locked}
                  onClick={() =>
                    void act(
                      () => removeSource(token, productId),
                      (current) => ({ ...current, hasSource: false }),
                    )
                  }
                >
                  Убрать своё
                </Button>
              )}
            </div>
          </div>
        </Card>

        <div className="grid gap-2">
          <Label htmlFor="studio-prompt">Что улучшить (по-русски)</Label>
          <Textarea
            id="studio-prompt"
            value={prompt}
            maxLength={MAX_PROMPT_LENGTH}
            disabled={busy !== null}
            placeholder="Например: светлый студийный фон, мягкий свет, блики на стекле"
            onChange={(event) => setPrompt(event.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground tabular-nums">
            {prompt.length} / {MAX_PROMPT_LENGTH}
          </p>
          <Button
            className="bg-brand text-brand-foreground hover:bg-brand/90"
            disabled={!prompt.trim() || !state || locked}
            onClick={() => void create()}
          >
            {busy ? <Spinner /> : <SparklesIcon />}
            {busy === 'translate'
              ? 'Перевожу промпт…'
              : busy === 'generate'
                ? 'Создаю фото…'
                : 'Создать'}
          </Button>
        </div>

        {translation && (
          <div className="grid gap-1 rounded-lg border bg-muted/40 p-3 text-sm">
            <span className="text-xs font-medium text-muted-foreground">
              Перевод для модели
            </span>
            <p className="break-words">{translation}</p>
          </div>
        )}

        {error && <Alert variant="destructive">{error}</Alert>}

        <div className="grid gap-2 rounded-lg border p-3 text-sm">
          <span className="text-xs font-medium text-muted-foreground">На сайте сейчас</span>
          {state?.published ? (
            <>
              <p>
                Фото из студии
                {publishedNumber > 0 && `, версия ${publishedNumber}`}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-fit"
                disabled={locked}
                onClick={() =>
                  void act(
                    () => unpublishProduct(token, productId),
                    (current) => ({ ...current, published: null }),
                  )
                }
              >
                <Undo2Icon />
                Вернуть прежнее
              </Button>
            </>
          ) : (
            <p>Рисунок товара</p>
          )}
        </div>
      </section>

      {/* Справа: все версии */}
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">
          Версии{state ? ` (${versions.length} из ${MAX_VERSIONS_PER_PRODUCT})` : ''}
        </h2>

        {loadFailed ? (
          <div role="alert" className="grid justify-items-center gap-3 py-8">
            <p>{loadFailed}</p>
            <Button onClick={() => setReload((n) => n + 1)}>Повторить</Button>
          </div>
        ) : !state ? (
          <div className="grid justify-items-center gap-3 py-12 text-muted-foreground">
            <Spinner className="size-8" aria-label="Загрузка версий" />
          </div>
        ) : (
          <>
            {busy === 'generate' && (
              <Card className="grid aspect-square max-h-40 place-items-center gap-2 py-6 text-center text-sm text-muted-foreground">
                <Spinner className="size-6" />
                Модель рисует фото. Это может занять до минуты.
              </Card>
            )}
            {versions.length === 0 && !busy ? (
              <p className="py-8 text-center text-muted-foreground">
                Версий пока нет. Опишите, что улучшить, и нажмите «Создать».
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {versions.map((version, index) => (
                  <li key={version.id}>
                    <VersionCard
                      token={token}
                      productId={productId}
                      version={version}
                      number={versions.length - index}
                      published={state.published === version.id}
                      disabled={locked}
                      onPublish={() =>
                        void act(
                          () => publishVersion(token, productId, version.id),
                          (current) => ({ ...current, published: version.id }),
                        )
                      }
                      onDelete={() => {
                        if (!confirm('Удалить эту версию? Это нельзя отменить.')) return
                        void act(
                          () => deleteVersion(token, productId, version.id),
                          (current) => ({
                            ...current,
                            versions: current.versions.filter((v) => v.id !== version.id),
                          }),
                        )
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  )
}

// ---------- Страница ----------

export function Studio() {
  const [token, setToken] = useState(loadToken)
  const [status, setStatus] = useState<'checking' | 'login' | 'ready'>(
    token ? 'checking' : 'login',
  )

  useEffect(() => {
    document.title = 'Фотостудия — Ёлкино'
  }, [])

  // Сохранённый в этой вкладке пароль проверяем один раз при открытии
  useEffect(() => {
    if (status !== 'checking') return
    checkToken(token).then(
      () => setStatus('ready'),
      () => setStatus('login'),
    )
  }, [status, token])

  const logout = useCallback(() => {
    saveToken('')
    setToken('')
    setStatus('login')
  }, [])

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="mx-auto flex h-14 max-w-300 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild>
              <a href="/" aria-label="Назад в магазин">
                <ArrowLeftIcon />
              </a>
            </Button>
            <span className="font-semibold">Фотостудия</span>
          </div>
          {status === 'ready' && (
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOutIcon />
              Выйти
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-300 px-3 py-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] sm:px-4">
        {status === 'checking' ? (
          <div className="grid justify-items-center py-16">
            <Spinner className="size-8" aria-label="Проверка пароля" />
          </div>
        ) : status === 'login' ? (
          <Login
            onEnter={(entered) => {
              saveToken(entered)
              setToken(entered)
              setStatus('ready')
            }}
          />
        ) : (
          <Workspace token={token} onLogout={logout} />
        )}
      </main>
    </>
  )
}
