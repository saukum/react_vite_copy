import type {
  PhotoVersion,
  StudioState,
  TranslateResponse,
} from '../shared/studio'

const TOKEN_KEY = 'studio-token'

export class StudioError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

// Пароль живёт только в открытой вкладке
export function loadToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveToken(token: string) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // без sessionStorage пароль придётся вводить после перезагрузки
  }
}

async function call(token: string, path: string, init: RequestInit = {}) {
  const response = await fetch(path, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
  }).catch(() => {
    throw new StudioError('Нет связи с сервером. Попробуйте ещё раз.', 0)
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string
    } | null
    throw new StudioError(body?.error ?? 'Что-то пошло не так', response.status)
  }
  return response
}

function post(token: string, path: string, body: unknown) {
  return call(token, path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function checkToken(token: string) {
  await call(token, '/api/studio/check')
}

export async function fetchState(token: string, product: string): Promise<StudioState> {
  return (await call(token, `/api/studio/state/${product}`)).json()
}

export async function translatePrompt(token: string, text: string): Promise<string> {
  const response = await post(token, '/api/studio/translate', { text })
  return ((await response.json()) as TranslateResponse).english
}

export async function generateVersion(
  token: string,
  input: { product: string; prompt: string; promptEn: string; image?: Blob },
): Promise<PhotoVersion> {
  const form = new FormData()
  form.append('product', input.product)
  form.append('prompt', input.prompt)
  form.append('promptEn', input.promptEn)
  if (input.image) form.append('image', input.image, 'source.png')
  const response = await call(token, '/api/studio/generate', {
    method: 'POST',
    body: form,
  })
  return response.json()
}

/** Картинки закрыты паролем, поэтому грузим их с заголовком и показываем через blob-адрес. */
export async function fetchImage(token: string, path: string): Promise<Blob> {
  return (await call(token, path)).blob()
}

export async function uploadSource(token: string, product: string, image: Blob) {
  await call(token, `/api/studio/source/${product}`, {
    method: 'PUT',
    headers: { 'Content-Type': image.type || 'image/png' },
    body: image,
  })
}

export async function removeSource(token: string, product: string) {
  await call(token, `/api/studio/source/${product}`, { method: 'DELETE' })
}

export async function publishVersion(token: string, product: string, version: string) {
  await post(token, '/api/studio/publish', { product, version })
}

export async function unpublishProduct(token: string, product: string) {
  await post(token, `/api/studio/unpublish/${product}`, {})
}

export async function deleteVersion(token: string, product: string, version: string) {
  await call(token, `/api/studio/version/${product}/${version}`, { method: 'DELETE' })
}
