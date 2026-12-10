import React, { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  Upload,
  LogOut,
  Save,
  Trash2,
  User,
  UserPlus,
  LogIn,
  KeyRound,
  Copy,
  Check,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileJson,
  GitMerge,
} from 'lucide-react';
import { DeadAirState, SceneId } from '../game/types';
import { useLanguage } from '../i18n/LanguageContext';
import { useCloud } from '../cloud/CloudContext';
import { CloudSaveSlot, CloudSaveSummary } from '../cloud/cloudApi';
import {
  exportDeadAirSaveJson,
  parseImportedDeadAirSave,
} from '../persistence/storage';

interface AccountSavesModalProps {
  currentState: DeadAirState;
  canSaveCurrent: boolean;
  onLoadCloudState: (loaded: DeadAirState) => void;
  onClose: () => void;
}

type MergePromptState =
  | null
  | {
      kind: 'upload_guest';
    }
  | {
      kind: 'conflict';
      cloudTarget: CloudSaveSummary;
    }
  | {
      kind: 'resume_cloud';
      cloudTarget: CloudSaveSummary;
    };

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

function hasMeaningfulProgress(state: DeadAirState): boolean {
  return (
    state.flags.evidence_count > 0 ||
    state.flags.voicemail_played ||
    state.currentScene !== 'APARTMENT_NIGHT' ||
    state.shellState === 'gameover'
  );
}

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
    pendingRecoveryCode,
    dismissRecoveryCode,
    setCloudSyncPaused,
    register,
    login,
    resetPassword,
    logout,
    refreshSaves,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
  } = useCloud();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>(
    'login'
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [mergePrompt, setMergePrompt] = useState<MergePromptState>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const localHasProgress = hasMeaningfulProgress(currentState);

  const evaluateMergePrompt = (cloudSaves: CloudSaveSummary[]) => {
    const primaryCloud =
      cloudSaves.find((s) => s.slot === 'autosave') || cloudSaves[0] || null;

    if (localHasProgress && primaryCloud) {
      setMergePrompt({ kind: 'conflict', cloudTarget: primaryCloud });
      setCloudSyncPaused(true);
    } else if (localHasProgress && !primaryCloud) {
      setMergePrompt({ kind: 'upload_guest' });
      setCloudSyncPaused(true);
    } else if (!localHasProgress && primaryCloud) {
      setMergePrompt({ kind: 'resume_cloud', cloudTarget: primaryCloud });
      setCloudSyncPaused(false);
    } else {
      setMergePrompt(null);
      setCloudSyncPaused(false);
    }
  };

  const handleCloseModal = () => {
    // If user closes modal without clicking a conflict button, unpause only if no conflict is active
    if (!mergePrompt) {
      setCloudSyncPaused(false);
    }
    onClose();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNoticeMsg(null);

    if (
      (authTab === 'register' || authTab === 'reset') &&
      password !== confirmPassword
    ) {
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
            'Account created! Please save your one-time recovery code below.',
            '注册成功！请务必妥善保存下方的一次性找回恢复码。'
          )
        );
        if (localHasProgress) {
          setMergePrompt({ kind: 'upload_guest' });
          setCloudSyncPaused(true);
        }
      } else if (authTab === 'reset') {
        const result = await resetPassword(
          username.trim(),
          recoveryInput.trim(),
          password
        );
        setNoticeMsg(
          pick(
            'Password reset! Your recovery code has been rotated — save the new code below.',
            '密码已重置并自动登录！旧恢复码已失效，请保存下方的新恢复码。'
          )
        );
        evaluateMergePrompt(result.saves);
      } else {
        const result = await login(username.trim(), password);
        setNoticeMsg(pick('Signed in successfully.', '登录成功。'));
        evaluateMergePrompt(result.saves);
      }
      setPassword('');
      setConfirmPassword('');
      setRecoveryInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRecoveryCode = async () => {
    if (!pendingRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(pendingRecoveryCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback: ignore clipboard denial
    }
  };

  const handleMergeUploadLocal = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await saveToSlot('autosave', currentState);
      setMergePrompt(null);
      setCloudSyncPaused(false);
      setNoticeMsg(
        pick(
          'Local guest progress uploaded to Cloud Auto-Save.',
          '已将本地游客进度上传至自动云存档。'
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleMergeLoadCloud = async (slot: CloudSaveSlot) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const detail = await loadFromSlot(slot);
      setMergePrompt(null);
      setCloudSyncPaused(false);
      onLoadCloudState(detail.state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDismissMerge = () => {
    setMergePrompt(null);
    setCloudSyncPaused(false);
  };

  const handleLogout = async () => {
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    setMergePrompt(null);
    try {
      await logout();
      setNoticeMsg(
        pick(
          'Signed out. Local progress remains in this browser.',
          '已退出登录，本地浏览器存档仍会保留。'
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSlot = async (slot: CloudSaveSlot) => {
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await saveToSlot(slot, currentState);
      setCloudSyncPaused(false);
      setNoticeMsg(
        pick(`Saved progress to ${slot}.`, `已将当前进度保存至 ${slot}。`)
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSlot = async (slot: CloudSaveSlot) => {
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const detail = await loadFromSlot(slot);
      setMergePrompt(null);
      setCloudSyncPaused(false);
      onLoadCloudState(detail.state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSlot = async (slot: CloudSaveSlot) => {
    setBusy(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await deleteSlot(slot);
      setNoticeMsg(pick(`Cleared ${slot}.`, `已清除云存档槽 ${slot}。`));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    setErrorMsg(null);
    try {
      const jsonStr = exportDeadAirSaveJson(currentState);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}${String(now.getDate()).padStart(2, '0')}-${String(
        now.getHours()
      ).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = `cybersim-save-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setNoticeMsg(
        pick(
          'Exported save backup as JSON file.',
          '已导出本地 JSON 存档备份文件。'
        )
      );
    } catch {
      setErrorMsg(
        pick('Failed to export save file.', '导出存档文件失败，请重试。')
      );
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setNoticeMsg(null);

    if (file.size > 1024 * 1024) {
      setErrorMsg(
        pick(
          'Save file is too large (max 1 MB).',
          '存档文件过大（最大支持 1 MB）。'
        )
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseImportedDeadAirSave(raw);
      if (!parsed.ok) {
        setErrorMsg(
          parsed.error === 'INVALID_JSON'
            ? pick(
                'Invalid JSON file. Please select a CyberSim save backup.',
                'JSON 格式无效，请选择有效的 CyberSim 存档文件。'
              )
            : pick(
                'Save file failed integrity validation and cannot be loaded.',
                '存档结构校验未通过，无法导入（可能已损坏或版本不兼容）。'
              )
        );
        return;
      }
      setMergePrompt(null);
      setCloudSyncPaused(false);
      onLoadCloudState(parsed.state);
    };
    reader.onerror = () => {
      setErrorMsg(
        pick('Could not read the selected file.', '读取所选文件失败。')
      );
    };
    reader.readAsText(file);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(isZh ? 'zh-CN' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const getSceneLabel = (scene: SceneId) => {
    const entry = SCENE_LABELS[scene];
    return entry ? pick(entry.en, entry.zh) : scene;
  };

  return (
    <div
      data-testid="account-saves-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={handleCloseModal}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-[#4FA3B8]/40 bg-[#0B0F14] text-[#E3E7EB] shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#10161D] shrink-0">
          <div className="flex items-center gap-2.5">
            {cloudAvailable ? (
              <Cloud className="w-4 h-4 text-[#4FA3B8]" />
            ) : (
              <CloudOff className="w-4 h-4 text-[#8E98A4]" />
            )}
            <h2 className="text-sm font-mono font-semibold uppercase tracking-[0.16em] text-[#E3E7EB]">
              {pick('ACCOUNT & CLOUD SAVES', '账号与云存档')}
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-account-modal-btn"
            onClick={handleCloseModal}
            className="p-1.5 rounded hover:bg-white/10 text-[#8E98A4] hover:text-[#E3E7EB] transition cursor-pointer"
            aria-label={pick('Close', '关闭')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Status / Error banners */}
          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded border border-[#C94B4B]/50 bg-[#C94B4B]/10 text-xs text-[#E3E7EB]">
              <AlertCircle className="w-4 h-4 text-[#C94B4B] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {noticeMsg && (
            <div className="flex items-start gap-2 p-3 rounded border border-[#469A6C]/50 bg-[#469A6C]/10 text-xs text-[#E3E7EB]">
              <CheckCircle2 className="w-4 h-4 text-[#469A6C] shrink-0 mt-0.5" />
              <span>{noticeMsg}</span>
            </div>
          )}

          {/* One-time Recovery Code Banner */}
          {pendingRecoveryCode && (
            <div
              data-testid="recovery-code-banner"
              className="p-4 rounded border border-[#D89B3C]/60 bg-[#D89B3C]/10 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#D89B3C] uppercase tracking-wider">
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {pick(
                      'ONE-TIME PASSWORD RECOVERY CODE',
                      '一次性密码找回恢复码'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={dismissRecoveryCode}
                  className="text-[11px] font-mono text-[#8E98A4] hover:text-[#E3E7EB] underline cursor-pointer"
                >
                  {pick("I've saved it", '我已保存')}
                </button>
              </div>
              <p className="text-xs text-[#C2CAD3] leading-relaxed">
                {pick(
                  'Save this code somewhere safe. It is shown only once and is the only way to reset your password if you forget it.',
                  '请立即截图或复制保存这串恢复码。它仅显示这一次，若以后忘记密码，可凭此恢复码自助重置密码。'
                )}
              </p>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#080B0E] border border-[#D89B3C]/40">
                <code className="font-mono text-sm tracking-[0.18em] text-[#E3E7EB] select-all">
                  {pendingRecoveryCode}
                </code>
                <button
                  type="button"
                  onClick={handleCopyRecoveryCode}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#D89B3C]/20 hover:bg-[#D89B3C]/30 text-[#D89B3C] text-xs font-mono cursor-pointer transition"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{pick('Copied', '已复制')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{pick('Copy', '复制')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Guest Progress Merge / Cloud Conflict Prompt */}
          {user && mergePrompt && (
            <div
              data-testid="guest-merge-prompt"
              className="p-4 rounded border border-[#4FA3B8]/60 bg-[#4FA3B8]/10 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#4FA3B8] uppercase tracking-wider">
                <GitMerge className="w-4 h-4" />
                <span>
                  {mergePrompt.kind === 'conflict'
                    ? pick(
                        'LOCAL & CLOUD PROGRESS DETECTED',
                        '检测到本地游客进度与云端存档'
                      )
                    : mergePrompt.kind === 'upload_guest'
                    ? pick(
                        'SYNC LOCAL GUEST PROGRESS?',
                        '是否同步本地游客进度到云端？'
                      )
                    : pick('CLOUD SAVE AVAILABLE', '发现云端存档')}
                </span>
              </div>

              {mergePrompt.kind === 'conflict' && (
                <>
                  <p className="text-xs text-[#C2CAD3] leading-relaxed">
                    {pick(
                      'Choose which progress to keep before automatic cloud sync resumes:',
                      '在恢复自动云同步前，请选择你要保留哪一份进度（避免误覆盖）：'
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                    <div className="p-2.5 rounded bg-[#080B0E]/80 border border-white/10">
                      <div className="text-[#D89B3C] mb-1">
                        {pick('LOCAL BROWSER', '本地浏览器进度')}
                      </div>
                      <div className="text-[#E3E7EB]">
                        {getSceneLabel(currentState.currentScene)}
                      </div>
                      <div className="text-[11px] text-[#8E98A4] mt-0.5 tabular-nums">
                        {currentState.clockTime} ·{' '}
                        {pick('Evidence', '证据')}{' '}
                        {currentState.flags.evidence_count}/6
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[#080B0E]/80 border border-[#4FA3B8]/30">
                      <div className="text-[#4FA3B8] mb-1">
                        {pick('CLOUD SAVE', '云端存档')} (
                        {mergePrompt.cloudTarget.slot})
                      </div>
                      <div className="text-[#E3E7EB]">
                        {getSceneLabel(mergePrompt.cloudTarget.scene)}
                      </div>
                      <div className="text-[11px] text-[#8E98A4] mt-0.5 tabular-nums">
                        {mergePrompt.cloudTarget.clockTime} ·{' '}
                        {pick('Evidence', '证据')}{' '}
                        {mergePrompt.cloudTarget.evidenceCount}/6
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleMergeLoadCloud(mergePrompt.cloudTarget.slot)
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] text-[#080B0E] font-mono font-semibold text-xs cursor-pointer transition disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{pick('Load Cloud Save', '读取云端存档')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleMergeUploadLocal}
                      className="flex items-center gap-1.5 px-3 py-2 rounded border border-[#D89B3C]/60 bg-[#D89B3C]/15 hover:bg-[#D89B3C]/25 text-[#E3E7EB] font-mono text-xs cursor-pointer transition disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#D89B3C]" />
                      <span>
                        {pick(
                          'Keep Local & Sync to Cloud',
                          '保留本地并覆盖云端'
                        )}
                      </span>
                    </button>
                  </div>
                </>
              )}

              {mergePrompt.kind === 'upload_guest' && (
                <>
                  <p className="text-xs text-[#C2CAD3] leading-relaxed">
                    {pick(
                      `You have local progress (${getSceneLabel(
                        currentState.currentScene
                      )}, ${
                        currentState.flags.evidence_count
                      }/6 evidence). Upload it to your Cloud Auto-Save now?`,
                      `你当前浏览器已有本地进度（${getSceneLabel(
                        currentState.currentScene
                      )}，证据 ${
                        currentState.flags.evidence_count
                      }/6）。是否立即同步到你的云端自动存档？`
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleMergeUploadLocal}
                      className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#469A6C] hover:bg-[#52ad7b] text-[#080B0E] font-mono font-semibold text-xs cursor-pointer transition disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {pick('Upload Local Progress', '同步本地进度到云端')}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDismissMerge}
                      className="px-3 py-2 rounded border border-white/15 bg-[#12171D] hover:border-white/30 text-xs font-mono text-[#C2CAD3] cursor-pointer transition"
                    >
                      {pick('Not Now', '暂不')}
                    </button>
                  </div>
                </>
              )}

              {mergePrompt.kind === 'resume_cloud' && (
                <>
                  <p className="text-xs text-[#C2CAD3] leading-relaxed">
                    {pick(
                      `Found cloud progress at ${getSceneLabel(
                        mergePrompt.cloudTarget.scene
                      )} (${mergePrompt.cloudTarget.clockTime}, ${
                        mergePrompt.cloudTarget.evidenceCount
                      }/6 evidence). Resume it now?`,
                      `检测到云端进度：${getSceneLabel(
                        mergePrompt.cloudTarget.scene
                      )}（${mergePrompt.cloudTarget.clockTime}，证据 ${
                        mergePrompt.cloudTarget.evidenceCount
                      }/6）。是否立即读取？`
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleMergeLoadCloud(mergePrompt.cloudTarget.slot)
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] text-[#080B0E] font-mono font-semibold text-xs cursor-pointer transition disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{pick('Resume Cloud Save', '立即读取云存档')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDismissMerge}
                      className="px-3 py-2 rounded border border-white/15 bg-[#12171D] hover:border-white/30 text-xs font-mono text-[#C2CAD3] cursor-pointer transition"
                    >
                      {pick('Later', '稍后')}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Static hosting fallback notice */}
          {!cloudAvailable ? (
            <div className="p-4 rounded border border-white/10 bg-[#12171D] space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#D89B3C]">
                {pick(
                  'LOCAL BROWSER MODE (STATIC HOST)',
                  '本地浏览器存档模式（纯静态托管）'
                )}
              </div>
              <p className="text-xs text-[#C2CAD3] leading-relaxed">
                {pick(
                  'This deployment is serving static files without the Express cloud backend. Your game progress is saved automatically in this browser, and you can export or import JSON backups below.',
                  '当前站点为纯静态部署，未连接云存档后端。你的游戏进度会自动保存在当前浏览器中，也可以使用下方的 JSON 导入/导出功能跨设备转移存档。'
                )}
              </p>
            </div>
          ) : !user ? (
            /* Sign-In / Register / Reset Password Panel */
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded border text-xs font-mono uppercase tracking-wider cursor-pointer transition ${
                    authTab === 'login'
                      ? 'border-[#4FA3B8] bg-[#4FA3B8]/15 text-[#E3E7EB]'
                      : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:text-[#E3E7EB]'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{pick('Sign In', '登录')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded border text-xs font-mono uppercase tracking-wider cursor-pointer transition ${
                    authTab === 'register'
                      ? 'border-[#4FA3B8] bg-[#4FA3B8]/15 text-[#E3E7EB]'
                      : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:text-[#E3E7EB]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{pick('Register', '注册')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('reset');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded border text-xs font-mono uppercase tracking-wider cursor-pointer transition ${
                    authTab === 'reset'
                      ? 'border-[#D89B3C] bg-[#D89B3C]/15 text-[#E3E7EB]'
                      : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:text-[#E3E7EB]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{pick('Reset', '找回密码')}</span>
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-[#8E98A4] mb-1">
                    {pick('Username (3–24 chars)', '用户名（3–24 位字母/数字/下划线）')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={pick('e.g. eli_ward', '例如 eli_ward')}
                    className="w-full px-3 py-2 rounded border border-white/15 bg-[#080B0E] text-sm font-mono text-[#E3E7EB] focus:outline-none focus:border-[#4FA3B8]"
                  />
                </div>

                {authTab === 'reset' && (
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-[#D89B3C] mb-1">
                      {pick(
                        'One-Time Recovery Code',
                        '注册时保存的一次性恢复码'
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      value={recoveryInput}
                      onChange={(e) => setRecoveryInput(e.target.value)}
                      placeholder="XXXX-XXXX-XXXX-XXXX"
                      className="w-full px-3 py-2 rounded border border-[#D89B3C]/40 bg-[#080B0E] text-sm font-mono uppercase tracking-widest text-[#E3E7EB] focus:outline-none focus:border-[#D89B3C]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-[#8E98A4] mb-1">
                    {authTab === 'reset'
                      ? pick('New Password (min 6 chars)', '新密码（至少 6 位）')
                      : pick('Password (min 6 chars)', '密码（至少 6 位）')}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete={
                      authTab === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-white/15 bg-[#080B0E] text-sm font-mono text-[#E3E7EB] focus:outline-none focus:border-[#4FA3B8]"
                  />
                </div>

                {(authTab === 'register' || authTab === 'reset') && (
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-[#8E98A4] mb-1">
                      {pick('Confirm Password', '确认密码')}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded border border-white/15 bg-[#080B0E] text-sm font-mono text-[#E3E7EB] focus:outline-none focus:border-[#4FA3B8]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] disabled:opacity-50 text-[#080B0E] font-mono font-semibold text-xs uppercase tracking-[0.16em] transition cursor-pointer"
                >
                  {busy
                    ? pick('PROCESSING...', '处理中...')
                    : authTab === 'register'
                    ? pick('CREATE ACCOUNT & SYNC', '创建账号并开启云存档')
                    : authTab === 'reset'
                    ? pick('RESET PASSWORD & SIGN IN', '重置密码并登录')
                    : pick('SIGN IN TO CLOUD SAVES', '登录读取云存档')}
                </button>
              </form>

              <p className="text-[11px] text-[#8E98A4] leading-relaxed">
                {pick(
                  'Signing in is optional — guest play stays saved locally in this browser. Registering gives you a one-time recovery code and 4 cloud save slots across devices.',
                  '登录为可选项：游客进度仍保存在本机浏览器。注册账号后将获得一次性密码恢复码，并可在多设备间同步 4 个云存档槽位。'
                )}
              </p>
            </div>
          ) : (
            /* Signed-In Account & 4 Cloud Save Slots */
            <div className="space-y-4">
              {/* Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded border border-[#469A6C]/40 bg-[#469A6C]/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#4FA3B8]/20 border border-[#4FA3B8]/50 flex items-center justify-center">
                    <User className="w-4 h-4 text-[#4FA3B8]" />
                  </div>
                  <div>
                    <div className="text-sm font-mono font-semibold text-[#E3E7EB]">
                      {user.username}
                    </div>
                    <div className="text-[11px] font-mono text-[#8E98A4]">
                      {storageMode === 'postgres'
                        ? pick('Cloud DB: PostgreSQL', '云端存储：PostgreSQL')
                        : pick('Cloud DB: Local Server', '云端存储：服务端文件')}{' '}
                      ·{' '}
                      {syncStatus === 'saving'
                        ? pick('Syncing...', '正在同步...')
                        : syncStatus === 'saved'
                        ? pick('Synced', '已同步')
                        : pick('Ready', '就绪')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => refreshSaves().catch(() => {})}
                    title={pick('Refresh Cloud Saves', '刷新云存档列表')}
                    className="p-2 rounded border border-white/15 bg-[#12171D] hover:border-[#4FA3B8]/60 text-[#C2CAD3] hover:text-[#E3E7EB] transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/15 bg-[#12171D] hover:border-[#C94B4B]/60 text-xs font-mono text-[#C2CAD3] hover:text-[#E3E7EB] transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{pick('Sign Out', '退出登录')}</span>
                  </button>
                </div>
              </div>

              {/* 4 Cloud Save Slots */}
              <div className="space-y-2.5">
                {SLOTS.map((slotDef) => {
                  const existing = saves.find((s) => s.slot === slotDef.id);
                  return (
                    <div
                      key={slotDef.id}
                      data-testid={`cloud-slot-${slotDef.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded border border-white/10 bg-[#12171D]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-[#E3E7EB]">
                            {pick(slotDef.en, slotDef.zh)}
                          </span>
                          {slotDef.isAuto && (
                            <span className="px-1.5 py-0.5 rounded bg-[#4FA3B8]/15 text-[#4FA3B8] text-[10px] font-mono uppercase">
                              AUTO
                            </span>
                          )}
                        </div>
                        {existing ? (
                          <div className="text-[11px] font-mono text-[#8E98A4] mt-1 tabular-nums">
                            {getSceneLabel(existing.scene)} ·{' '}
                            {existing.clockTime} ·{' '}
                            {pick('Evidence', '证据')}{' '}
                            {existing.evidenceCount}/6 ·{' '}
                            {formatDate(existing.updatedAt)}
                          </div>
                        ) : (
                          <div className="text-[11px] font-mono text-[#8E98A4]/70 mt-1">
                            {pick('Empty Slot', '空存档槽')}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {canSaveCurrent && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveSlot(slotDef.id)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#4FA3B8]/50 bg-[#4FA3B8]/10 hover:bg-[#4FA3B8]/20 text-xs font-mono text-[#E3E7EB] transition cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5 text-[#4FA3B8]" />
                            <span>{pick('Save', '存档')}</span>
                          </button>
                        )}
                        {existing && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleLoadSlot(slotDef.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#469A6C]/20 hover:bg-[#469A6C]/30 border border-[#469A6C]/50 text-xs font-mono text-[#E3E7EB] transition cursor-pointer disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5 text-[#469A6C]" />
                              <span>{pick('Load', '读取')}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteSlot(slotDef.id)}
                              title={pick('Delete Slot', '删除存档')}
                              className="p-1.5 rounded border border-white/10 hover:border-[#C94B4B]/60 text-[#8E98A4] hover:text-[#C94B4B] transition cursor-pointer disabled:opacity-50"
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

          {/* Always-Available Local JSON Backup (Export / Import) */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded border border-white/10 bg-[#0E1319]">
              <div className="flex items-center gap-2.5">
                <FileJson className="w-4 h-4 text-[#4FA3B8] shrink-0" />
                <div>
                  <div className="text-xs font-mono font-semibold text-[#E3E7EB]">
                    {pick('LOCAL JSON BACKUP', '本地 JSON 存档备份')}
                  </div>
                  <div className="text-[11px] text-[#8E98A4]">
                    {pick(
                      'Export your current progress as a file or restore from a backup.',
                      '将当前进度导出为文件保存，或从历史备份文件恢复。'
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="export-save-json-btn"
                  onClick={handleExportJson}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/15 bg-[#12171D] hover:border-[#4FA3B8]/60 text-xs font-mono text-[#E3E7EB] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#4FA3B8]" />
                  <span>{pick('Export JSON', '导出存档')}</span>
                </button>
                <button
                  type="button"
                  data-testid="import-save-json-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/15 bg-[#12171D] hover:border-[#469A6C]/60 text-xs font-mono text-[#E3E7EB] transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#469A6C]" />
                  <span>{pick('Import JSON', '导入存档')}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
