import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DeadAirState } from '../game/types';
import {
  CloudSaveDetail,
  CloudSaveSlot,
  CloudSaveSummary,
  CloudUser,
  deleteCloudSave,
  fetchAuthMe,
  listCloudSaves,
  loadCloudSave,
  loginAccount,
  logoutAccount,
  registerAccount,
  resetPasswordWithRecovery,
  uploadCloudSave,
} from './cloudApi';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface CloudContextValue {
  user: CloudUser | null;
  cloudAvailable: boolean;
  storageMode: 'postgres' | 'file' | 'memory' | null;
  initializing: boolean;
  saves: CloudSaveSummary[];
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  pendingRecoveryCode: string | null;
  cloudSyncPaused: boolean;
  setCloudSyncPaused: (paused: boolean) => void;
  dismissRecoveryCode: () => void;
  register: (
    username: string,
    password: string
  ) => Promise<{ recoveryCode: string | null }>;
  login: (
    username: string,
    password: string
  ) => Promise<{ saves: CloudSaveSummary[] }>;
  resetPassword: (
    username: string,
    recoveryCode: string,
    newPassword: string
  ) => Promise<{ recoveryCode: string | null; saves: CloudSaveSummary[] }>;
  logout: () => Promise<void>;
  refreshSaves: () => Promise<CloudSaveSummary[]>;
  saveToSlot: (
    slot: CloudSaveSlot,
    state: DeadAirState,
    label?: string
  ) => Promise<CloudSaveSummary>;
  loadFromSlot: (slot: CloudSaveSlot) => Promise<CloudSaveDetail>;
  deleteSlot: (slot: CloudSaveSlot) => Promise<void>;
}

const CloudContext = createContext<CloudContextValue | null>(null);

export const CloudProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<CloudUser | null>(null);
  const [cloudAvailable, setCloudAvailable] = useState(false);
  const [storageMode, setStorageMode] = useState<
    'postgres' | 'file' | 'memory' | null
  >(null);
  const [initializing, setInitializing] = useState(true);
  const [saves, setSaves] = useState<CloudSaveSummary[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingRecoveryCode, setPendingRecoveryCode] = useState<string | null>(
    null
  );
  const [cloudSyncPaused, setCloudSyncPaused] = useState(false);

  const refreshSaves = useCallback(async () => {
    const list = await listCloudSaves();
    setSaves(list);
    return list;
  }, []);

  const dismissRecoveryCode = useCallback(() => {
    setPendingRecoveryCode(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchAuthMe();
        if (!active) return;
        setCloudAvailable(true);
        setStorageMode(res.storage || null);
        setUser(res.user);
        if (res.user) {
          try {
            const list = await listCloudSaves();
            if (active) setSaves(list);
          } catch {
            // Ignore initial list failure
          }
        }
      } catch {
        if (!active) return;
        // Static deployment (e.g., GitHub Pages) without /api backend
        setCloudAvailable(false);
        setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    const res = await registerAccount(username, password);
    setCloudAvailable(true);
    setStorageMode(res.storage || null);
    setUser(res.user);
    setSaves([]);
    const code = res.recoveryCode || null;
    if (code) {
      setPendingRecoveryCode(code);
    }
    return { recoveryCode: code };
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      // Pause auto-save briefly until caller resolves any guest/cloud merge choice
      setCloudSyncPaused(true);
      try {
        const res = await loginAccount(username, password);
        setCloudAvailable(true);
        setStorageMode(res.storage || null);
        setUser(res.user);
        const list = await refreshSaves();
        return { saves: list };
      } catch (err) {
        setCloudSyncPaused(false);
        throw err;
      }
    },
    [refreshSaves]
  );

  const resetPassword = useCallback(
    async (username: string, recoveryCode: string, newPassword: string) => {
      setCloudSyncPaused(true);
      try {
        const res = await resetPasswordWithRecovery(
          username,
          recoveryCode,
          newPassword
        );
        setCloudAvailable(true);
        setStorageMode(res.storage || null);
        setUser(res.user);
        const code = res.recoveryCode || null;
        if (code) {
          setPendingRecoveryCode(code);
        }
        const list = await refreshSaves();
        return { recoveryCode: code, saves: list };
      } catch (err) {
        setCloudSyncPaused(false);
        throw err;
      }
    },
    [refreshSaves]
  );

  const logout = useCallback(async () => {
    await logoutAccount();
    setUser(null);
    setSaves([]);
    setSyncStatus('idle');
    setLastSyncedAt(null);
    setPendingRecoveryCode(null);
    setCloudSyncPaused(false);
  }, []);

  const saveToSlot = useCallback(
    async (slot: CloudSaveSlot, state: DeadAirState, label = '') => {
      setSyncStatus('saving');
      try {
        const summary = await uploadCloudSave(slot, state, label);
        setSaves((prev) => {
          const rest = prev.filter((item) => item.slot !== slot);
          return [summary, ...rest].sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
          );
        });
        setSyncStatus('saved');
        setLastSyncedAt(summary.updatedAt);
        return summary;
      } catch (err) {
        setSyncStatus('error');
        throw err;
      }
    },
    []
  );

  const loadFromSlot = useCallback(async (slot: CloudSaveSlot) => {
    return loadCloudSave(slot);
  }, []);

  const deleteSlot = useCallback(async (slot: CloudSaveSlot) => {
    await deleteCloudSave(slot);
    setSaves((prev) => prev.filter((item) => item.slot !== slot));
  }, []);

  const value = useMemo<CloudContextValue>(
    () => ({
      user,
      cloudAvailable,
      storageMode,
      initializing,
      saves,
      syncStatus,
      lastSyncedAt,
      pendingRecoveryCode,
      cloudSyncPaused,
      setCloudSyncPaused,
      dismissRecoveryCode,
      register,
      login,
      resetPassword,
      logout,
      refreshSaves,
      saveToSlot,
      loadFromSlot,
      deleteSlot,
    }),
    [
      user,
      cloudAvailable,
      storageMode,
      initializing,
      saves,
      syncStatus,
      lastSyncedAt,
      pendingRecoveryCode,
      cloudSyncPaused,
      dismissRecoveryCode,
      register,
      login,
      resetPassword,
      logout,
      refreshSaves,
      saveToSlot,
      loadFromSlot,
      deleteSlot,
    ]
  );

  return (
    <CloudContext.Provider value={value}>{children}</CloudContext.Provider>
  );
};

export function useCloud(): CloudContextValue {
  const ctx = useContext(CloudContext);
  if (!ctx) {
    throw new Error('useCloud must be used within a CloudProvider');
  }
  return ctx;
}
