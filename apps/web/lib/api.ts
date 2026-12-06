import type { HealthInput, LenderProduct, OfferRequest, Rules } from '@hl/engine';
import type {
  AdminOverview, AdminUser, AppConfig, Application, AuditEntry, PartnerApplication,
  SavedCheck, User, WaitlistEntry,
} from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: { path: string; message: string }[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network', 'Could not reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error;
    throw new ApiError(
      res.status,
      err?.code ?? 'server_error',
      err?.message ?? 'Something went wrong on the server. Please try again.',
      err?.details ?? [],
    );
  }
  if (data === null) throw new ApiError(res.status, 'bad_response', 'The server sent an unreadable reply.');
  return data as T;
}

const id = encodeURIComponent;

export const api = {
  config: () => request<AppConfig>('GET', '/config'),
  event: (body: object) => request<void>('POST', '/events', body),
  joinWaitlist: (email: string) => request<{ ok: true }>('POST', '/waitlist', { email, consent: true }),
  leaveWaitlist: (email: string) => request<{ ok: true }>('DELETE', '/waitlist', { email }),

  register: (body: { name: string; email: string; password: string }) =>
    request<{ ok: true }>('POST', '/auth/register', body),
  verify: (email: string, code: string, password: string) =>
    request<{ user: User }>('POST', '/auth/verify', { email, code, password }),
  resend: (email: string) => request<{ ok: true }>('POST', '/auth/resend', { email }),
  login: (email: string, password: string) => request<{ user: User }>('POST', '/auth/login', { email, password }),
  logout: () => request<void>('POST', '/auth/logout'),
  me: () => request<{ user: User | null }>('GET', '/auth/me'),

  checks: () => request<{ checks: SavedCheck[] }>('GET', '/me/checks'),
  saveCheck: (input: HealthInput, label?: string) =>
    request<{ check: SavedCheck }>('POST', '/me/checks', { label, input }),
  deleteCheck: (checkId: string) => request<void>('DELETE', `/me/checks/${id(checkId)}`),
  applications: () => request<{ applications: Application[] }>('GET', '/me/applications'),
  apply: (body: { productId: string; request: OfferRequest; phone: string; city: string; consent: true }) =>
    request<{ application: Application }>('POST', '/me/applications', body),
  withdraw: (appId: string) => request<{ application: Application }>('POST', `/me/applications/${id(appId)}/withdraw`),
  deleteAccount: () => request<void>('DELETE', '/me'),

  partnerApplications: () => request<{ applications: PartnerApplication[] }>('GET', '/partner/applications'),
  partnerSetStatus: (appId: string, status: 'contacted' | 'declined') =>
    request<{ application: Application }>('PATCH', `/partner/applications/${id(appId)}`, { status }),
  issuePreApproval: (
    appId: string,
    body: { amount: number; rate: number; tenureMonths: number; validUntil: string; reference: string },
  ) => request<{ application: Application }>('POST', `/partner/applications/${id(appId)}/pre-approval`, body),

  adminOverview: () => request<AdminOverview>('GET', '/admin/overview'),
  adminProducts: () => request<{ products: LenderProduct[] }>('GET', '/admin/products'),
  adminPutProduct: (product: LenderProduct) =>
    request<{ product: LenderProduct }>('PUT', `/admin/products/${id(product.id)}`, product),
  adminRules: () => request<{ rules: Rules; history: { version: string; createdAt: string }[] }>('GET', '/admin/rules'),
  adminPublishRules: (rules: Rules) => request<{ rules: Rules }>('POST', '/admin/rules', { rules }),
  adminWaitlist: () => request<{ entries: WaitlistEntry[] }>('GET', '/admin/waitlist'),
  adminUsers: () => request<{ users: AdminUser[] }>('GET', '/admin/users'),
  adminApplications: () => request<{ applications: Application[] }>('GET', '/admin/applications'),
  adminAudit: () => request<{ entries: AuditEntry[]; chainValid: boolean }>('GET', '/admin/audit'),
};

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const detail = e.details.map((d) => `${d.path}: ${d.message}`).join('; ');
    return detail ? `${e.message} (${detail})` : e.message;
  }
  return 'Something went wrong. Please try again.';
}

/** Field errors keyed by the last segment of the API's error path. */
export function fieldErrors(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError)) return {};
  return Object.fromEntries(e.details.map((d) => [d.path.split('.').pop() ?? d.path, d.message]));
}
