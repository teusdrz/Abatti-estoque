/**
 * Cliente HTTP unico. Envia o cookie de sessao, converte erros da API em ApiError
 * e avisa a aplicacao quando a sessao expira.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
    public details?: { code?: string } & Record<string, unknown>,
  ) {
    super(message);
  }
}

type Listener = (event: 'unauthorized' | 'must-change-password') => void;
const listeners = new Set<Listener>();
export const onAuthEvent = (fn: Listener) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function toQuery(params: object): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...rest,
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor. Verifique se a API está rodando.');
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new ApiError(res.status, data.error ?? 'Não foi possível concluir a operação.', data.fields, data.details);
    if (res.status === 401 && !path.startsWith('/auth/')) listeners.forEach((l) => l('unauthorized'));
    if (res.status === 403 && data.details?.code === 'MUST_CHANGE_PASSWORD') listeners.forEach((l) => l('must-change-password'));
    throw err;
  }
  return data as T;
}
