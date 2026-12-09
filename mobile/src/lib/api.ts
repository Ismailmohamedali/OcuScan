import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getItem, removeItem, setItem } from './storage';
import type { ModelInfo, Role, Scan, ScanStatus, ScanType, Stats, User } from './types';

const TOKEN_KEY = 'ocuscan.token';
const SERVER_KEY = 'ocuscan.server';
const API_PORT = 8000;

function guessServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:${API_PORT}`;
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) return `http://${hostUri.split(':')[0]}:${API_PORT}`;
  return Platform.OS === 'android' ? `http://10.0.2.2:${API_PORT}` : `http://localhost:${API_PORT}`;
}

let serverUrl = guessServerUrl();
let token: string | null = null;
let lang: 'en' | 'ar' = 'en';

export const setApiLang = (l: 'en' | 'ar') => (lang = l);

const clientMessages = {
  en: {
    unreachable: (url: string) => `Can't reach the server at ${url}. Is the backend running?`,
    failed: (status: number) => `Request failed (${status})`,
  },
  ar: {
    unreachable: (url: string) => `تعذّر الوصول إلى الخادم على ${url}. هل الخادم يعمل؟`,
    failed: (status: number) => `فشل الطلب (${status})`,
  },
};

export async function loadSaved() {
  serverUrl = (await getItem(SERVER_KEY)) || guessServerUrl();
  token = await getItem(TOKEN_KEY);
  return { serverUrl, token };
}

export const getServerUrl = () => serverUrl;
export const getDefaultServerUrl = guessServerUrl;

export async function setServerUrl(url: string) {
  serverUrl = url.trim().replace(/\/+$/, '');
  await setItem(SERVER_KEY, serverUrl);
}

export async function setToken(t: string | null) {
  token = t;
  if (t) await setItem(TOKEN_KEY, t);
  else await removeItem(TOKEN_KEY);
}
export const mediaUrl = (path: string | null | undefined) => (path ? `${serverUrl}${path}` : undefined);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let onUnauthorized: (() => void) | null = null;
export const setOnUnauthorized = (fn: () => void) => (onUnauthorized = fn);

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(options.headers as Record<string, string>) };
  if (token) headers.Authorization = `Bearer ${token}`;
  headers['Accept-Language'] = lang;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${serverUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, clientMessages[lang].unreachable(serverUrl));
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map((d: { msg: string }) => d.msg.replace(/^Value error, /, '')).join('\n')
      : detail || clientMessages[lang].failed(res.status);
    throw new ApiError(res.status, message);
  }
  return data as T;
}

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body ? JSON.stringify(body) : undefined });

type AuthResponse = { access_token: string; user: User };

export const api = {
  health: () => request<{ status: string; model: ModelInfo; models: Record<ScanType, ModelInfo> }>('/'),

  login: (email: string, password: string) => request<AuthResponse>('/auth/login', json('POST', { email, password })),
  register: (body: { name: string; email: string; password: string; age?: number; medical_history?: string }) =>
    request<AuthResponse>('/auth/register', json('POST', body)),
  me: () => request<User>('/auth/me'),
  updateMe: (body: Partial<Pick<User, 'name' | 'age' | 'phone' | 'medical_history'>>) =>
    request<User>('/auth/me', json('PATCH', body)),

  uploadScan: async (image: { uri: string; mimeType?: string | null; fileName?: string | null }, scanType: ScanType, eye: string, notes?: string) => {
    const form = new FormData();
    const name = image.fileName || 'retina.jpg';
    const type = image.mimeType || 'image/jpeg';
    if (Platform.OS === 'web') {
      const blob = await (await fetch(image.uri)).blob();
      form.append('image', blob, name);
    } else {
      form.append('image', { uri: image.uri, name, type } as unknown as Blob);
    }
    form.append('scan_type', scanType);
    form.append('eye', eye);
    if (notes) form.append('notes', notes);
    return request<Scan>('/scans', { method: 'POST', body: form });
  },
  myScans: () => request<Scan[]>('/scans/mine'),
  scan: (id: number) => request<Scan>(`/scans/${id}`),
  deleteScan: (id: number) => request<void>(`/scans/${id}`, { method: 'DELETE' }),

  doctorScans: (status: ScanStatus | '' = 'pending', mine = false) =>
    request<Scan[]>(`/doctor/scans?status=${status}${mine ? '&mine=true' : ''}`),
  doctorScan: (id: number) => request<Scan>(`/doctor/scans/${id}`),
  review: (id: number, body: { decision: 'confirmed' | 'rejected'; final_label?: string; notes?: string }) =>
    request<Scan>(`/doctor/scans/${id}/review`, json('POST', body)),

  users: (role?: Role) => request<User[]>(`/admin/users${role ? `?role=${role}` : ''}`),
  createUser: (body: { name: string; email: string; password: string; role: Role }) =>
    request<User>('/admin/users', json('POST', body)),
  updateUser: (id: number, body: Partial<Pick<User, 'role' | 'is_active' | 'name'>>) =>
    request<User>(`/admin/users/${id}`, json('PATCH', body)),
  stats: () => request<Stats>('/admin/stats'),
};
