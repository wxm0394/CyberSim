import { DeadAirState, SceneId } from '../game/types';

export type CloudSaveSlot = 'autosave' | 'slot1' | 'slot2' | 'slot3';

export interface CloudUser {
  id: string;
  username: string;
}

export interface CloudSaveSummary {
  slot: CloudSaveSlot;
  label: string;
  scene: SceneId;
  clockTime: string;
  evidenceCount: number;
  updatedAt: string;
}

export interface CloudSaveDetail extends CloudSaveSummary {
  state: DeadAirState;
}

export interface AuthResponse {
  user: CloudUser | null;
  storage?: 'postgres' | 'file' | 'memory';
  recoveryCode?: string;
}

export class CloudApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    ...init,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new CloudApiError('Cloud backend unavailable', res.status || 503);
  }

  const data = await res.json();
  if (!res.ok) {
    throw new CloudApiError(
      data?.error || `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export async function fetchAuthMe(): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/me', { method: 'GET' });
}

export async function registerAccount(
  username: string,
  password: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function loginAccount(
  username: string,
  password: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function resetPasswordWithRecovery(
  username: string,
  recoveryCode: string,
  newPassword: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ username, recoveryCode, newPassword }),
  });
}

export async function logoutAccount(): Promise<void> {
  await requestJson<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function listCloudSaves(): Promise<CloudSaveSummary[]> {
  const res = await requestJson<{ saves: CloudSaveSummary[] }>('/api/saves', {
    method: 'GET',
  });
  return res.saves || [];
}

export async function loadCloudSave(
  slot: CloudSaveSlot
): Promise<CloudSaveDetail> {
  const res = await requestJson<{ save: CloudSaveDetail }>(
    `/api/saves/${slot}`,
    { method: 'GET' }
  );
  return res.save;
}

export async function uploadCloudSave(
  slot: CloudSaveSlot,
  state: DeadAirState,
  label = ''
): Promise<CloudSaveSummary> {
  const res = await requestJson<{ save: CloudSaveSummary }>(
    `/api/saves/${slot}`,
    {
      method: 'PUT',
      body: JSON.stringify({ state, label }),
    }
  );
  return res.save;
}

export async function deleteCloudSave(slot: CloudSaveSlot): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/saves/${slot}`, {
    method: 'DELETE',
  });
}
