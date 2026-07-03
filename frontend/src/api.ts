import type {
  CreateRequestPayload,
  RequestItem,
  RequestListOut,
  RequestQueryParams,
  Status,
  Token
} from './types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

type FastApiValidationError = {
  loc?: Array<string | number>;
  msg: string;
  type?: string;
};

type ErrorPayload = {
  detail?: string | FastApiValidationError[];
  message?: string;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function normalizeError(payload: ErrorPayload | null, fallback: string): string {
  if (!payload) return fallback;

  if (typeof payload.detail === 'string') return payload.detail;

  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map((item) => {
        const path = item.loc?.join('.') || 'field';
        return `${path}: ${item.msg}`;
      })
      .join('; ');
  }

  if (typeof payload.message === 'string') return payload.message;

  return fallback;
}

async function parseJsonSafely(response: Response): Promise<ErrorPayload | null> {
  try {
    return (await response.json()) as ErrorPayload;
  } catch {
    return null;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, options);

  if (!response.ok) {
    const payload = await parseJsonSafely(response);
    throw new ApiError(response.status, normalizeError(payload, `HTTP ${response.status}`));
  }

  return (await response.json()) as T;
}

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`
  };
}

export async function login(loginValue: string, password: string): Promise<Token> {
  const body = new URLSearchParams();
  body.set('username', loginValue);
  body.set('password', password);

  return request<Token>('/api/v1/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });
}

export async function register(loginValue: string, password: string): Promise<Token> {
  return request<Token>('/api/v1/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ login: loginValue, password })
  });
}

export async function getMe(token: string): Promise<Record<string, unknown>> {
  return request<Record<string, unknown>>('/api/v1/auth/me', {
    headers: authHeaders(token)
  });
}

export async function listRequests(params: RequestQueryParams, token: string): Promise<RequestListOut> {
  const query = new URLSearchParams();

  query.set('page', String(params.page));
  query.set('limit', String(params.limit));
  query.set('sort_date', String(params.sort_date));
  query.set('sort_priority', String(params.sort_priority));

  if (params.status) query.set('status', params.status);
  if (params.priority) query.set('priority', params.priority);
  if (params.title?.trim()) query.set('title', params.title.trim());
  if (params.description?.trim()) query.set('description', params.description.trim());

  return request<RequestListOut>(`/api/v1/requests?${query.toString()}`, {
    headers: authHeaders(token)
  });
}

export async function createRequest(payload: CreateRequestPayload, token: string): Promise<RequestItem> {
  return request<RequestItem>('/api/v1/requests', {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      title: payload.title,
      description: payload.description?.trim() ? payload.description.trim() : null,
      priority: payload.priority
    })
  });
}

export async function updateRequestStatus(reqId: number, targetStatus: Status, token: string): Promise<RequestItem> {
  return request<RequestItem>('/api/v1/requests/status', {
    method: 'PATCH',
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ req_id: reqId, target_status: targetStatus })
  });
}

export async function deleteRequest(reqId: number, token: string): Promise<Record<string, number>> {
  return request<Record<string, number>>(`/api/v1/requests/${reqId}`, {
    method: 'DELETE',
    headers: authHeaders(token)
  });
}
