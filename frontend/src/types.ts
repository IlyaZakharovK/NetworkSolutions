export type Priority = 'high' | 'normal' | 'low';
export type Status = 'new' | 'in_progress' | 'done';

export interface Token {
  access_token: string;
  token_type: string;
  user_id: number;
  login: string;
  role: string;
}

export interface RequestItem {
  id: number;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  created_by: number;
  created_at: string;
  updated_at: string | null;
}

export interface RequestListOut {
  items: RequestItem[];
  page: number;
  limit: number;
  total: number;
}

export interface CreateRequestPayload {
  title: string;
  description?: string | null;
  priority: Priority;
}

export interface RequestQueryParams {
  status?: Status | '';
  priority?: Priority | '';
  page: number;
  limit: number;
  sort_date: boolean;
  sort_priority: boolean;
  title?: string;
  description?: string;
}
