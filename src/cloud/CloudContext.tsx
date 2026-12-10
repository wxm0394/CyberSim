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
  register: (username: string, password: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSaves: () => Promise<void>;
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

  const refreshSaves = useCallback(async () => {
    const list = await listCloudSaves();
    setSaves(list);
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

  const register = useCallback(
    async (username: string, password: string) => {
      const res = await registerAccount(username, password);
      setCloudAvailable(true);
      if (res.storage) setStorageMode(res.storage);
      setUser(res.user);
      setSaves([]);
    },
    []
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await loginAccount(username, password);
      setCloudAvailable(true);
      if (res.storage) setStorageMode(res.storage);
      setUser(res.user);
      if (res.user) {
        const list = await listCloudSaves();
        setSaves(list);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } finally {
      setUser(null);
      setSaves([]);
      setSyncStatus('idle');
      setLastSyncedAt(null);
    }
  }, []);

  const saveToSlot = useCallback(
    async (slot: CloudSaveSlot, state: DeadAirState, label = '') => {
      setSyncStatus('saving');
      try {
        const summary = await uploadCloudSave(slot, state, label);
        setSaves((prev) => {
          const rest = prev.filter((s) => s.slot !== slot);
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
    setSaves((prev) => prev.filter((s) => s.slot !== slot));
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
      register,
      login,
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
      register,
      login,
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
    throw new Error('useCloud must be used inside a <CloudProvider>');
  }
  return ctx;
}
