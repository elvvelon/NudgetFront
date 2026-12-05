export type BoardRole = 'owner' | 'member' | 'viewer'
export type CardPriority = 'low' | 'medium' | 'high' | 'critical'
export type ActivityActionType = 'created' | 'updated' | 'moved' | 'assigned' | 'nudged'

export interface User {
  id: number
  email: string
  username: string
  display_name: string
  discord_id: string | null
  profile_img_url: string
}

export interface UserShort {
  id: number
  username: string
  display_name: string
  profile_img_url: string
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface RegisterPayload {
  email: string
  username: string
  password: string
  display_name?: string
  discord_id?: string | null
}

export interface LoginPayload {
  username: string
  password: string
}

export interface UpdateProfilePayload {
  display_name?: string
  discord_id?: string | null
  profile_img_url?: string
}

export interface Board {
  id: number
  title: string
  description: string
  discord_webhook_url: string
  auto_nudge_enabled: boolean
  nudge_cooldown_hours: number
  max_auto_nudges: number
  created_at: string
  my_role: BoardRole
}

export interface BoardMember {
  id: number
  user: UserShort
  role: BoardRole
  joined_at: string
}

export interface CardOnBoard {
  id: number
  title: string
  priority: CardPriority
  position: number
  due_date: string | null
  assignees: UserShort[]
  subtasks_total: number
  subtasks_done: number
  updated_at: string
}

export interface Column {
  id: number
  title: string
  position: number
  is_done_column: boolean
  stagnation_days: number
}

export interface ColumnWithCards extends Column {
  cards: CardOnBoard[]
}

export interface BoardDetail extends Board {
  members: BoardMember[]
  columns: ColumnWithCards[]
}

export interface Subtask {
  id: number
  title: string
  is_completed: boolean
  position: number
}

export interface ColumnShort {
  id: number
  title: string
}

export interface CardActivity {
  id: number
  action_type: ActivityActionType
  user: UserShort | null
  target_user: UserShort | null
  source_column: ColumnShort | null
  destination_column: ColumnShort | null
  created_at: string
}

export interface CardDetail {
  id: number
  column_id: number
  title: string
  description: string
  priority: CardPriority
  position: number
  due_date: string | null
  assignees: UserShort[]
  last_nudged_at: string | null
  auto_nudge_count: number
  updated_at: string
  subtasks: Subtask[]
  activities: CardActivity[]
}

export interface CreateBoardPayload {
  title: string
  description?: string
  discord_webhook_url?: string
  auto_nudge_enabled?: boolean
  nudge_cooldown_hours?: number
  max_auto_nudges?: number
}

export interface UpdateBoardPayload extends Partial<CreateBoardPayload> {}

export interface CreateColumnPayload {
  title: string
  position?: number
  is_done_column?: boolean
  stagnation_days?: number
}

export interface UpdateColumnPayload extends Partial<CreateColumnPayload> {}

export interface CreateCardPayload {
  title: string
  description?: string
  priority?: CardPriority
  position?: number
  due_date?: string | null
  assignee_ids?: number[]
}

export interface UpdateCardPayload extends Partial<CreateCardPayload> {
  column_id?: number
}

export interface NudgeResponse {
  detail: string
  last_nudged_at: string
}

export interface AIChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AIChatResponse {
  reply: string
  model: string
}

export interface AIBreakdownTaskDraft {
  title: string
  description: string
  priority: CardPriority
  column_id: number | null
  assignee_ids: number[]
  subtasks: string[]
  due_date?: string | null
}

export interface AIBreakdownResponse {
  summary: string
  tasks: AIBreakdownTaskDraft[]
  model: string
}

export interface AIBreakdownApplyResponse {
  created_count: number
  cards: CardDetail[]
}
