import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  Save,
  Trash2,
  User,
  UserPlus,
  LogIn,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { DeadAirState, SceneId } from '../game/types';
import { useLanguage } from '../i18n/LanguageContext';
import { useCloud } from '../cloud/CloudContext';
import { CloudSaveSlot } from '../cloud/cloudApi';

interface AccountSavesModalProps {
  currentState: DeadAirState;
  canSaveCurrent: boolean;
  onLoadCloudState: (loaded: DeadAirState) => void;
  onClose: () => void;
}

const SLOTS: { id: CloudSaveSlot; en: string; zh: string; isAuto?: boolean }[] =
  [
    { id: 'autosave', en: 'Auto-Save Slot', zh: '自动云存档', isAuto: true },
    { id: 'slot1', en: 'Manual Slot 01', zh: '手动存档槽 01' },
    { id: 'slot2', en: 'Manual Slot 02', zh: '手动存档槽 02' },
    { id: 'slot3', en: 'Manual Slot 03', zh: '手动存档槽 03' },
  ];

const SCENE_LABELS: Record<SceneId, { en: string; zh: string }> = {
  APARTMENT_NIGHT: { en: 'Apt 4B (Night)', zh: '4B 公寓（雨夜）' },
  STREET_NIGHT: { en: '4th Ave Street', zh: '第四大道街口' },
  LAUNDROMAT: { en: '24H Coin Laundry', zh: '24 小时洗衣房' },
  APARTMENT_RETURN: { en: 'Apt 4B (Return)', zh: '4B 公寓（深夜归来）' },
};

export const AccountSavesModal: React.FC<AccountSavesModalProps> = ({
  currentState,
  canSaveCurrent,
  onLoadCloudState,
  onClose,
}) => {
  const { pick, isZh } = useLanguage();
  const {
    user,
    cloudAvailable,
    storageMode,
    saves,
    syncStatus,
    register,
    login,
    logout,
    refreshSaves,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
  } = useCloud();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNoticeMsg(null);

    if (authTab === 'register' && password !== confirmPassword) {
      setErrorMsg(
        pick('Passwords do not match.', '两次输入的密码不一致。')
      );
      return;
    }

    setBusy(true);
    try {
      if (authTab === 'register') {
        await register(username.trim(), password);
        setNoticeMsg(
          pick(
            'Account created! You can now save and load progress across devices.',
            '账号注册成功！现在可以跨设备云端存档与读档。'
          )
        );
      } else {
        await login(username.trim(), password);
        setNoticeMsg(
          pick('Signed in successfully.', '登录成功，已同步你的云端存档列表。')
        );
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSlot = async (slot: CloudSaveSlot) => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      const sceneLabel = SCENE_LABELS[currentState.currentScene];
      await saveToSlot(
        slot,
        currentState,
        isZh ? sceneLabel.zh : sceneLabel.en
      );
      setNoticeMsg(
        pick(
          `Progress saved to ${slot.toUpperCase()}.`,
          `当前进度已上传至云端槽位（${
            SLOTS.find((s) => s.id === slot)?.zh || slot
          }）。`
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSlot = async (slot: CloudSaveSlot) => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      const detail = await loadFromSlot(slot);
      onLoadCloudState(detail.state);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSlot = async (slot: CloudSaveSlot) => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      await deleteSlot(slot);
      setNoticeMsg(
        pick('Cloud save slot cleared.', '已删除该云端存档槽位。')
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(isZh ? 'zh-CN' : 'en-US', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div
      data-testid="account-saves-modal"
      role="dialog"
      aria-modal="true"
      aria-label={pick('Account & Cloud Saves', '账号与云端存档')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[#4FA3B8]/50 bg-[#0C1117] text-[#E3E7EB] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#12171D] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            {cloudAvailable ? (
              <Cloud className="w-4 h-4 text-[#4FA3B8]" />
            ) : (
              <CloudOff className="w-4 h-4 text-[#D89B3C]" />
            )}
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#4FA3B8]">
                {pick('GREYOS CLOUD SYNC', 'GREYOS 云端存档中心')}
              </div>
              <h2 className="text-base font-semibold text-[#E3E7EB]">
                {pick('Account & Cloud Saves', '账号与云端存档')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-account-modal-btn"
            onClick={onClose}
            aria-label={pick('Close', '关闭')}
            className="p-1.5 rounded border border-white/10 hover:border-white/30 text-[#8E98A4] hover:text-[#E3E7EB] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {!cloudAvailable ? (
            <div className="p-4 rounded border border-[#D89B3C]/40 bg-[#D89B3C]/10 text-xs text-[#E3E7EB] space-y-2">
              <div className="font-mono font-semibold text-[#D89B3C] flex items-center gap-2">
                <CloudOff className="w-4 h-4" />
                <span>
                  {pick(
                    'STATIC HOSTING MODE (LOCAL SAVES ONLY)',
                    '当前为纯静态托管模式（仅本地存档）'
                  )}
                </span>
              </div>
              <p className="text-[#C2CAD3] leading-relaxed">
                {pick(
                  'No cloud API server was detected on this host. Your progress is automatically saved in this browser’s local storage. Deploy with the Node.js Express server (`npm start`) to enable cloud accounts and cross-device saves.',
                  '当前域名未检测到云端后端服务，你的游戏进度仍会自动保存在本机浏览器中。使用内置 Node.js Express 服务（npm start）部署后即可启用账号注册与跨设备云存档。'
                )}
              </p>
            </div>
          ) : !user ? (
            /* Login / Register Form */
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="auth-tab-login"
                  onClick={() => {
                    setAuthTab('login');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded border text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
                    authTab === 'login'
                      ? 'border-[#4FA3B8] bg-[#4FA3B8]/20 text-[#E3E7EB] font-semibold'
                      : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:text-[#E3E7EB]'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{pick('Sign In', '登录账号')}</span>
                </button>
                <button
                  type="button"
                  data-testid="auth-tab-register"
                  onClick={() => {
                    setAuthTab('register');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded border text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
                    authTab === 'register'
                      ? 'border-[#4FA3B8] bg-[#4FA3B8]/20 text-[#E3E7EB] font-semibold'
                      : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:text-[#E3E7EB]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{pick('Create Account', '注册新账号')}</span>
                </button>
              </div>

              <form
                onSubmit={handleAuthSubmit}
                className="p-4 rounded border border-white/10 bg-[#12171D] space-y-3.5"
              >
                <div>
                  <label className="block text-[11px] font-mono uppercase text-[#8E98A4] mb-1">
                    {pick('Username (3–24 chars: letters, digits, _ -)', '用户名（3–24 位字母、数字、下划线或连字符）')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    autoComplete="username"
                    data-testid="auth-username-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={pick('e.g. eli_ward', '例如：eli_ward')}
                    className="w-full px-3 py-2 rounded border border-white/15 bg-[#080B0E] text-sm font-mono text-[#E3E7EB] focus:border-[#4FA3B8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-[#8E98A4] mb-1">
                    {pick('Password (min 6 characters)', '密码（至少 6 位）')}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete={
                      authTab === 'register' ? 'new-password' : 'current-password'
                    }
                    data-testid="auth-password-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 rounded border border-white/15 bg-[#080B0E] text-sm font-mono text-[#E3E7EB] focus:border-[#4FA3B8] focus:outline-none"
                  />
                </div>

                {authTab === 'register' && (
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#8E98A4] mb-1">
                      {pick('Confirm Password', '确认密码')}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete="new-password"
                      data-testid="auth-confirm-password-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full px-3 py-2 rounded border border-white/15 bg-[#080B0E] text-sm font-mono text-[#E3E7EB] focus:border-[#4FA3B8] focus:outline-none"
                    />
                  </div>
                )}

                {errorMsg && (
                  <div className="flex items-center gap-2 p-2.5 rounded border border-[#C94B4B]/50 bg-[#C94B4B]/10 text-xs text-[#E07A7A]">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="auth-submit-btn"
                  className="w-full py-2.5 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] disabled:opacity-50 text-[#080B0E] font-mono font-semibold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  {busy
                    ? pick('Please wait...', '处理中...')
                    : authTab === 'register'
                    ? pick('Create Account & Enable Cloud Saves', '注册并开启云端存档')
                    : pick('Sign In', '立即登录')}
                </button>
              </form>

              <p className="text-[11px] text-[#8E98A4] leading-relaxed">
                {pick(
                  'You can also play as a guest using local browser storage. Signing in unlocks 1 auto-sync cloud slot and 3 manual cloud save slots accessible from any device.',
                  '你也可以不登录直接以游客身份在本地浏览器游玩。登录后将解锁 1 个自动云存档槽位与 3 个手动云存档槽位，支持跨设备随时读档续玩。'
                )}
              </p>
            </div>
          ) : (
            /* Signed-in Cloud Save Manager */
            <div className="space-y-4">
              {/* Signed-in Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded border border-[#469A6C]/40 bg-[#0D1814]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full border border-[#469A6C]/60 bg-[#080B0E] flex items-center justify-center text-[#469A6C]">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#E3E7EB] font-mono">
                      {user.username}
                    </div>
                    <div className="text-[11px] font-mono text-[#8E98A4] flex items-center gap-2">
                      <span className="text-[#469A6C]">
                        {storageMode === 'postgres'
                          ? pick('PostgreSQL Cloud DB', 'PostgreSQL 云数据库')
                          : pick('Server Storage Active', '服务器存储已连接')}
                      </span>
                      <span>·</span>
                      <span>
                        {syncStatus === 'saving'
                          ? pick('Syncing...', '同步中...')
                          : syncStatus === 'saved'
                          ? pick('Synced', '已同步')
                          : pick('Ready', '就绪')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => refreshSaves().catch(() => {})}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-white/15 bg-[#12171D] hover:border-[#4FA3B8] text-xs font-mono text-[#C2CAD3] cursor-pointer transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{pick('Refresh', '刷新')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    data-testid="auth-logout-btn"
                    onClick={() => logout()}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#C94B4B]/50 bg-[#1B1012] hover:bg-[#C94B4B]/20 text-xs font-mono text-[#E07A7A] cursor-pointer transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{pick('Sign Out', '退出登录')}</span>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 p-2.5 rounded border border-[#C94B4B]/50 bg-[#C94B4B]/10 text-xs text-[#E07A7A]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {noticeMsg && (
                <div className="flex items-center gap-2 p-2.5 rounded border border-[#469A6C]/50 bg-[#469A6C]/10 text-xs text-[#469A6C]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{noticeMsg}</span>
                </div>
              )}

              {/* 4 Cloud Save Slots */}
              <div className="space-y-2.5">
                {SLOTS.map((slotMeta) => {
                  const existing = saves.find((s) => s.slot === slotMeta.id);
                  const sceneInfo = existing
                    ? SCENE_LABELS[existing.scene]
                    : null;

                  return (
                    <div
                      key={slotMeta.id}
                      data-testid={`cloud-slot-${slotMeta.id}`}
                      className="p-3.5 rounded border border-white/10 bg-[#12171D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-[#4FA3B8]">
                            {pick(slotMeta.en, slotMeta.zh)}
                          </span>
                          {slotMeta.isAuto && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#4FA3B8]/15 text-[#4FA3B8]">
                              {pick('AUTO', '自动同步')}
                            </span>
                          )}
                        </div>
                        {existing ? (
                          <div className="text-xs font-mono text-[#C2CAD3] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                            <span>
                              {sceneInfo
                                ? pick(sceneInfo.en, sceneInfo.zh)
                                : existing.scene}
                            </span>
                            <span className="text-[#8E98A4]">·</span>
                            <span className="text-[#D89B3C]">
                              {existing.clockTime}
                            </span>
                            <span className="text-[#8E98A4]">·</span>
                            <span className="text-[#469A6C]">
                              {pick('Evidence', '证据')} {existing.evidenceCount}
                              /6
                            </span>
                            <span className="text-[#8E98A4]">·</span>
                            <span className="text-[#8E98A4]">
                              {formatTime(existing.updatedAt)}
                            </span>
                          </div>
                        ) : (
                          <div className="text-xs font-mono text-[#8E98A4]">
                            {pick('Empty slot', '空槽位')}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {canSaveCurrent && (
                          <button
                            type="button"
                            disabled={busy}
                            data-testid={`save-slot-${slotMeta.id}-btn`}
                            onClick={() => handleSaveSlot(slotMeta.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] disabled:opacity-50 text-[#080B0E] font-mono font-semibold text-xs transition cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{pick('Save', '存档')}</span>
                          </button>
                        )}

                        {existing && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              data-testid={`load-slot-${slotMeta.id}-btn`}
                              onClick={() => handleLoadSlot(slotMeta.id)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#469A6C]/60 bg-[#0E1915] hover:bg-[#469A6C]/20 disabled:opacity-50 text-[#469A6C] font-mono font-semibold text-xs transition cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{pick('Load', '读档')}</span>
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              data-testid={`delete-slot-${slotMeta.id}-btn`}
                              onClick={() => handleDeleteSlot(slotMeta.id)}
                              title={pick('Delete save', '删除存档')}
                              className="p-1.5 rounded border border-white/10 hover:border-[#C94B4B]/60 text-[#8E98A4] hover:text-[#E07A7A] transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 bg-[#12171D] border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded border border-white/15 bg-[#080B0E] hover:border-[#4FA3B8] text-[#E3E7EB] font-mono text-xs uppercase tracking-wider transition cursor-pointer"
          >
            {pick('Close', '关闭')}
          </button>
        </div>
      </div>
    </div>
  );
};
