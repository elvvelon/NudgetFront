import type {
  AIBreakdownApplyResponse,
  AIBreakdownResponse,
  AIBreakdownTaskDraft,
  AIChatMessage,
  AIChatResponse,
  AuthTokens,
  Board,
  BoardDetail,
  BoardMember,
  BoardRole,
  CardDetail,
  Column,
  CreateBoardPayload,
  CreateCardPayload,
  CreateColumnPayload,
  LoginPayload,
  NudgeResponse,
  RegisterPayload,
  Subtask,
  UpdateBoardPayload,
  UpdateCardPayload,
  UpdateColumnPayload,
  UpdateProfilePayload,
  User,
} from '../types/api'

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api'

const ACCESS_KEY = 'nudget_access_token'
const REFRESH_KEY = 'nudget_refresh_token'

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (tokens: AuthTokens) => {
    localStorage.setItem(ACCESS_KEY, tokens.access)
    localStorage.setItem(REFRESH_KEY, tokens.refresh)
  },
  setAccess: (access: string) => {
    localStorage.setItem(ACCESS_KEY, access)
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export class ApiError extends Error {
  status: number
  data: unknown
  fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, data?: unknown, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
    this.fieldErrors = fieldErrors
  }
}

function parseErrorData(status: number, data: unknown): { message: string; fieldErrors: Record<string, string[]> } {
  const fieldErrors: Record<string, string[]> = {}
  if (!data) {
    return { message: `Request failed with status ${status}`, fieldErrors }
  }
  if (typeof data === 'string') {
    return { message: data, fieldErrors }
  }
  if (Array.isArray(data)) {
    const joined = data.map((item) => String(item)).join(' ')
    return { message: joined || `Request failed (${status})`, fieldErrors }
  }
  if (typeof data === 'object') {
    const record = data as Record<string, unknown>
    if (typeof record.detail === 'string') {
      return { message: record.detail, fieldErrors }
    }
    const messages: string[] = []
    for (const [key, value] of Object.entries(record)) {
      const list = Array.isArray(value) ? value.map(String) : [String(value)]
      fieldErrors[key] = list
      if (key === 'non_field_errors') {
        messages.push(...list)
      } else {
        messages.push(`${key.replace(/_/g, ' ')}: ${list.join(', ')}`)
      }
    }
    if (messages.length > 0) {
      return { message: messages[0], fieldErrors }
    }
  }
  return { message: `Request failed with status ${status}`, fieldErrors }
}

let refreshPromise: Promise<string | null> | null = null
let onAuthExpired: (() => void) | null = null

export function setAuthExpiredHandler(handler: () => void) {
  onAuthExpired = handler
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStorage.getRefresh()
  if (!refresh) return null

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        })
        if (!res.ok) {
          tokenStorage.clear()
          onAuthExpired?.()
          return null
        }
        const json = (await res.json()) as { access?: string }
        if (json.access) {
          tokenStorage.setAccess(json.access)
          return json.access
        }
        return null
      } catch {
        return null
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuth?: boolean
}

async function request<T>(path: string, options: RequestOptions = {}, isRetry = false): Promise<T> {
  const { body, skipAuth = false, headers: customHeaders, ...rest } = options
  const headers = new Headers(customHeaders)

  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (!skipAuth) {
    const token = tokenStorage.getAccess()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401 && !skipAuth && !isRetry && tokenStorage.getRefresh()) {
    const nextToken = await refreshAccessToken()
    if (nextToken) {
      return request<T>(path, options, true)
    }
  }

  if (res.status === 204) {
    return undefined as T
  }

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : await res.text().catch(() => null)

  if (!res.ok) {
    const { message, fieldErrors } = parseErrorData(res.status, data)
    throw new ApiError(res.status, message, data, fieldErrors)
  }

  return data as T
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    request<User>('/auth/register/', { method: 'POST', body: payload, skipAuth: true }),
  login: (payload: LoginPayload) =>
    request<AuthTokens>('/auth/login/', { method: 'POST', body: payload, skipAuth: true }),
  me: () => request<User>('/auth/me/'),
  updateMe: (payload: UpdateProfilePayload) =>
    request<User>('/auth/me/', { method: 'PATCH', body: payload }),
}

export const boardsApi = {
  list: () => request<Board[]>('/boards/'),
  get: (id: number) => request<BoardDetail>(`/boards/${id}/`),
  create: (payload: CreateBoardPayload) =>
    request<Board>('/boards/', { method: 'POST', body: payload }),
  update: (id: number, payload: UpdateBoardPayload) =>
    request<Board>(`/boards/${id}/`, { method: 'PATCH', body: payload }),
  remove: (id: number) => request<void>(`/boards/${id}/`, { method: 'DELETE' }),

  inviteMember: (boardId: number, payload: { username?: string; email?: string; role: Exclude<BoardRole, 'owner'> }) =>
    request<BoardMember>(`/boards/${boardId}/members/`, { method: 'POST', body: payload }),
  updateMemberRole: (boardId: number, memberId: number, role: BoardRole) =>
    request<BoardMember>(`/boards/${boardId}/members/${memberId}/`, { method: 'PATCH', body: { role } }),
  removeMember: (boardId: number, memberId: number) =>
    request<void>(`/boards/${boardId}/members/${memberId}/`, { method: 'DELETE' }),

  addColumn: (boardId: number, payload: CreateColumnPayload) =>
    request<Column>(`/boards/${boardId}/columns/`, { method: 'POST', body: payload }),

  aiChat: (boardId: number, payload: { message: string; history?: AIChatMessage[] }) =>
    request<AIChatResponse>(`/boards/${boardId}/ai-chat/`, { method: 'POST', body: payload }),

  aiBreakdown: (boardId: number, payload: { goal: string; column_id?: number | null }) =>
    request<AIBreakdownResponse>(`/boards/${boardId}/ai-breakdown/`, {
      method: 'POST',
      body: payload,
    }),

  aiBreakdownApply: (boardId: number, tasks: AIBreakdownTaskDraft[]) =>
    request<AIBreakdownApplyResponse>(`/boards/${boardId}/ai-breakdown/apply/`, {
      method: 'POST',
      body: { tasks },
    }),
}

export const columnsApi = {
  update: (columnId: number, payload: UpdateColumnPayload) =>
    request<Column>(`/columns/${columnId}/`, { method: 'PATCH', body: payload }),
  remove: (columnId: number) => request<void>(`/columns/${columnId}/`, { method: 'DELETE' }),
  createCard: (columnId: number, payload: CreateCardPayload) =>
    request<CardDetail>(`/columns/${columnId}/cards/`, { method: 'POST', body: payload }),
}

export const cardsApi = {
  get: (cardId: number) => request<CardDetail>(`/cards/${cardId}/`),
  update: (cardId: number, payload: UpdateCardPayload) =>
    request<CardDetail>(`/cards/${cardId}/`, { method: 'PATCH', body: payload }),
  remove: (cardId: number) => request<void>(`/cards/${cardId}/`, { method: 'DELETE' }),
  nudge: (cardId: number, userIds?: number[]) =>
    request<NudgeResponse>(`/cards/${cardId}/nudge/`, {
      method: 'POST',
      body: userIds && userIds.length > 0 ? { user_ids: userIds } : {},
    }),
  addSubtask: (cardId: number, payload: { title: string; position?: number }) =>
    request<Subtask>(`/cards/${cardId}/subtasks/`, { method: 'POST', body: payload }),
}

export const subtasksApi = {
  update: (subtaskId: number, payload: Partial<Pick<Subtask, 'title' | 'is_completed' | 'position'>>) =>
    request<Subtask>(`/subtasks/${subtaskId}/`, { method: 'PATCH', body: payload }),
  remove: (subtaskId: number) => request<void>(`/subtasks/${subtaskId}/`, { method: 'DELETE' }),
}
