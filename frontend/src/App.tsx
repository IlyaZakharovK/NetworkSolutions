import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  createRequest,
  deleteRequest,
  getMe,
  listRequests,
  login,
  register,
  updateRequestStatus
} from './api';
import type { Priority, RequestItem, RequestListOut, Status, Token } from './types';

const AUTH_STORAGE_KEY = 'network_solution_auth';

const statusLabels: Record<Status, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  done: 'Выполнена'
};

const priorityLabels: Record<Priority, string> = {
  high: 'Высокий',
  normal: 'Обычный',
  low: 'Низкий'
};

function getSavedToken(): Token | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as Token;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

function saveToken(token: Token) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(token));
}

function removeToken() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(value));
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Неизвестная ошибка';
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedValue(value), delayMs);
    return () => window.clearTimeout(timeoutId);
  }, [value, delayMs]);

  return debouncedValue;
}

function AuthBlock({ onAuth }: { onAuth: (token: Token) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = mode === 'login' ? await login(loginValue, password) : await register(loginValue, password);
      saveToken(token);
      onAuth(token);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminLogin() {
    setLoginValue('admin');
    setPassword('admin');
    setError('');
    setLoading(true);

    try {
      const token = await login('admin', 'admin');
      saveToken(token);
      onAuth(token);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <div>
        <p className="eyebrow">Network Solution</p>
        <h1>Учёт внутренних заявок</h1>
        <p className="muted">Войдите, чтобы создавать и просматривать заявки. Админ может удалять заявки, кроме заявок в статусе done.</p>
      </div>

      <form className="card form" onSubmit={handleSubmit}>
        <div className="tabs" role="tablist" aria-label="Режим авторизации">
          <button
            type="button"
            className={mode === 'login' ? 'tab active' : 'tab'}
            onClick={() => setMode('login')}
          >
            Вход
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'tab active' : 'tab'}
            onClick={() => setMode('register')}
          >
            Регистрация
          </button>
        </div>

        <label>
          Логин
          <input
            value={loginValue}
            onChange={(event) => setLoginValue(event.target.value)}
            placeholder="user или admin"
            autoComplete="username"
            required
          />
        </label>

        <label>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Введите пароль"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
          />
        </label>

        {error && <div className="alert error">{error}</div>}

        <button className="primary" type="submit" disabled={loading}>
          {loading ? 'Подождите...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
        </button>
        <button className="secondary" type="button" onClick={handleAdminLogin} disabled={loading}>
          Войти как admin/admin
        </button>
      </form>
    </section>
  );
}

function CreateRequestForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('normal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await createRequest({ title, description, priority }, token);
      setTitle('');
      setDescription('');
      setPriority('normal');
      setSuccess('Заявка создана');
      onCreated();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <div className="section-title">
        <h2>Создать заявку</h2>
      </div>

      <form className="form compact" onSubmit={handleSubmit}>
        <label>
          Заголовок
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="От 3 до 120 символов"
            minLength={3}
            maxLength={120}
            required
          />
        </label>

        <label>
          Описание
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Необязательно, до 1000 символов"
            maxLength={1000}
            rows={4}
          />
        </label>

        <label>
          Приоритет
          <select value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
            <option value="high">Высокий</option>
            <option value="normal">Обычный</option>
            <option value="low">Низкий</option>
          </select>
        </label>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <button className="primary" type="submit" disabled={loading}>
          {loading ? 'Создание...' : 'Создать'}
        </button>
      </form>
    </section>
  );
}

function StatusSelect({
  request,
  disabled,
  onChange
}: {
  request: RequestItem;
  disabled: boolean;
  onChange: (status: Status) => void;
}) {
  return (
    <select
      value={request.status}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as Status)}
      title={request.status === 'done' ? 'Заявку в done нельзя переводить в другой статус' : undefined}
    >
      <option value="new">Новая</option>
      <option value="in_progress">В работе</option>
      <option value="done">Выполнена</option>
    </select>
  );
}

function RequestsTable({
  token,
  role,
  data,
  onChanged
}: {
  token: string;
  role: string;
  data: RequestListOut;
  onChanged: () => void;
}) {
  const [rowLoadingId, setRowLoadingId] = useState<number | null>(null);
  const [rowError, setRowError] = useState('');

  async function handleStatusChange(request: RequestItem, status: Status) {
    if (request.status === status) return;

    setRowError('');
    setRowLoadingId(request.id);

    try {
      await updateRequestStatus(request.id, status, token);
      onChanged();
    } catch (err) {
      setRowError(getErrorMessage(err));
    } finally {
      setRowLoadingId(null);
    }
  }

  async function handleDelete(request: RequestItem) {
    const confirmed = window.confirm(`Удалить заявку #${request.id} «${request.title}»?`);
    if (!confirmed) return;

    setRowError('');
    setRowLoadingId(request.id);

    try {
      await deleteRequest(request.id, token);
      onChanged();
    } catch (err) {
      setRowError(getErrorMessage(err));
    } finally {
      setRowLoadingId(null);
    }
  }

  if (data.items.length === 0) {
    return <div className="empty">Заявок не найдено. Измените фильтры или создайте первую заявку.</div>;
  }

  return (
    <>
      {rowError && <div className="alert error">{rowError}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Заявка</th>
              <th>Статус</th>
              <th>Приоритет</th>
              <th>Создана</th>
              <th>Обновлена</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((request) => {
              const isDone = request.status === 'done';
              const isAdmin = role === 'admin';
              const loading = rowLoadingId === request.id;

              return (
                <tr key={request.id}>
                  <td>#{request.id}</td>
                  <td>
                    <strong>{request.title}</strong>
                    {request.description && <p className="description">{request.description}</p>}
                  </td>
                  <td>
                    <StatusSelect
                      request={request}
                      disabled={loading || isDone}
                      onChange={(status) => handleStatusChange(request, status)}
                    />
                  </td>
                  <td>
                    <span className={`badge priority-${request.priority}`}>{priorityLabels[request.priority]}</span>
                  </td>
                  <td>{formatDate(request.created_at)}</td>
                  <td>{formatDate(request.updated_at)}</td>
                  <td>
                    {isAdmin ? (
                      <button
                        className="danger"
                        type="button"
                        disabled={loading || isDone}
                        onClick={() => handleDelete(request)}
                        title={isDone ? 'Заявку в done нельзя удалить' : 'Удалить заявку'}
                      >
                        {loading ? '...' : 'Удалить'}
                      </button>
                    ) : (
                      <span className="muted">Только админ</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function App() {
  const [auth, setAuth] = useState<Token | null>(() => getSavedToken());
  const [requests, setRequests] = useState<RequestListOut | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState<Status | ''>('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [sortDate, setSortDate] = useState(true);
  const [sortPriority, setSortPriority] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 10;

  const token = auth?.access_token ?? '';
  const totalPages = useMemo(() => {
    if (!requests) return 1;
    return Math.max(1, Math.ceil(requests.total / requests.limit));
  }, [requests]);

  const loadRequests = useCallback(async () => {
    if (!auth) return;

    setLoading(true);
    setError('');

    try {
      await getMe(auth.access_token);
      const result = await listRequests(
        {
          status,
          priority,
          page,
          limit,
          sort_date: sortDate,
          sort_priority: sortPriority,
          title: debouncedSearch,
          description: debouncedSearch
        },
        auth.access_token
      );
      setRequests(result);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);

      if (err instanceof ApiError && err.status === 401) {
        removeToken();
        setAuth(null);
      }
    } finally {
      setLoading(false);
    }
  }, [auth, debouncedSearch, page, priority, sortDate, sortPriority, status]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, priority, sortDate, sortPriority]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  function handleLogout() {
    removeToken();
    setAuth(null);
    setRequests(null);
  }

  if (!auth) {
    return <AuthBlock onAuth={setAuth} />;
  }

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Внутренние заявки</p>
          <h1>Панель заявок</h1>
        </div>
        <div className="user-panel">
          <span>
            {auth.login} · <strong>{auth.role}</strong>
          </span>
          <button className="secondary" type="button" onClick={handleLogout}>
            Выйти
          </button>
        </div>
      </header>

      <div className="layout">
        <CreateRequestForm token={token} onCreated={loadRequests} />

        <section className="card list-card">
          <div className="section-title">
            <div>
              <h2>Список заявок</h2>
              {requests && <p className="muted">Всего: {requests.total}</p>}
            </div>
            <button className="secondary" type="button" onClick={loadRequests} disabled={loading}>
              Обновить
            </button>
          </div>

          <div className="filters">
            <label className="search-field">
              Поиск
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Искать по title и description"
              />
            </label>

            <label>
              Статус
              <select value={status} onChange={(event) => setStatus(event.target.value as Status | '')}>
                <option value="">Все</option>
                <option value="new">Новая</option>
                <option value="in_progress">В работе</option>
                <option value="done">Выполнена</option>
              </select>
            </label>

            <label>
              Приоритет
              <select value={priority} onChange={(event) => setPriority(event.target.value as Priority | '')}>
                <option value="">Все</option>
                <option value="high">Высокий</option>
                <option value="normal">Обычный</option>
                <option value="low">Низкий</option>
              </select>
            </label>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={sortDate}
                onChange={(event) => setSortDate(event.target.checked)}
              />
              Сортировать по дате
            </label>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={sortPriority}
                onChange={(event) => setSortPriority(event.target.checked)}
              />
              Сортировать по приоритету
            </label>
          </div>

          {error && <div className="alert error">{error}</div>}
          {loading && <div className="loading">Загрузка заявок...</div>}

          {!loading && requests && (
            <RequestsTable token={token} role={auth.role} data={requests} onChanged={loadRequests} />
          )}

          {requests && (
            <div className="pagination">
              <button
                className="secondary"
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Назад
              </button>
              <span>
                Страница {page} из {totalPages}
              </span>
              <button
                className="secondary"
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              >
                Вперёд
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
