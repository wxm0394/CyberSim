import React from 'react';
import { Globe, Volume2, VolumeX, Keyboard, Terminal, X, Settings } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface SettingsModalProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  soundEnabled,
  onToggleSound,
  onClose,
}) => {
  const { lang, setLang, pick } = useLanguage();

  return (
    <div
      data-testid="settings-modal"
      role="dialog"
      aria-modal="true"
      aria-label={pick('Settings', '系统设置')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#4FA3B8]/50 bg-[#0C1117] text-[#E3E7EB] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#12171D] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-[#4FA3B8]" />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#4FA3B8]">
                {pick('GREYOS SYSTEM PREFERENCES', 'GREYOS 系统偏好设置')}
              </div>
              <h2 className="text-base font-semibold text-[#E3E7EB]">
                {pick('Settings', '游戏设置')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-settings-btn"
            onClick={onClose}
            aria-label={pick('Close Settings', '关闭设置')}
            className="p-1.5 rounded border border-white/10 hover:border-white/30 text-[#8E98A4] hover:text-[#E3E7EB] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Language Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#4FA3B8]">
              <Globe className="w-3.5 h-3.5" />
              <span>{pick('INTERFACE & STORY LANGUAGE', '界面与剧情语言')}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="lang-option-zh"
                onClick={() => setLang('zh')}
                className={`px-4 py-3 rounded border text-left transition cursor-pointer ${
                  lang === 'zh'
                    ? 'border-[#4FA3B8] bg-[#4FA3B8]/20 text-[#E3E7EB] shadow-md shadow-[#4FA3B8]/10'
                    : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:border-white/30 hover:text-[#E3E7EB]'
                }`}
              >
                <div className="text-sm font-semibold">简体中文</div>
                <div className="text-[11px] font-mono text-[#8E98A4] mt-0.5">
                  全中文界面与剧情文本
                </div>
              </button>

              <button
                type="button"
                data-testid="lang-option-en"
                onClick={() => setLang('en')}
                className={`px-4 py-3 rounded border text-left transition cursor-pointer ${
                  lang === 'en'
                    ? 'border-[#4FA3B8] bg-[#4FA3B8]/20 text-[#E3E7EB] shadow-md shadow-[#4FA3B8]/10'
                    : 'border-white/10 bg-[#12171D] text-[#8E98A4] hover:border-white/30 hover:text-[#E3E7EB]'
                }`}
              >
                <div className="text-sm font-semibold">English</div>
                <div className="text-[11px] font-mono text-[#8E98A4] mt-0.5">
                  Full English UI &amp; narrative
                </div>
              </button>
            </div>

            <div className="flex items-start gap-2 p-2.5 rounded border border-white/10 bg-[#080B0E] text-[11px] text-[#8E98A4]">
              <Terminal className="w-3.5 h-3.5 text-[#4FA3B8] shrink-0 mt-0.5" />
              <span>
                {pick(
                  'Terminal CLI commands (e.g. ls, cat, nmap, verify) remain in standard English in both language modes. Switching language takes effect immediately without affecting your save.',
                  '终端命令行指令（如 ls、cat、nmap、verify 等）在两种语言模式下均保持标准英文。切换语言立即生效，不会影响当前存档进度。'
                )}
              </span>
            </div>
          </div>

          {/* Audio Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded border border-white/10 bg-[#12171D]">
            <div className="flex items-center gap-3">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#4FA3B8]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8E98A4]" />
              )}
              <div>
                <div className="text-xs font-semibold text-[#E3E7EB]">
                  {pick('Sound Effects & Audio', '音效与环境提示音')}
                </div>
                <div className="text-[11px] text-[#8E98A4]">
                  {pick(
                    'UI clicks, terminal keystrokes, and phone alerts',
                    '界面交互、终端输入与手机提醒音效'
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="settings-sound-toggle"
              onClick={onToggleSound}
              className={`px-3.5 py-1.5 rounded text-xs font-mono font-semibold border transition cursor-pointer ${
                soundEnabled
                  ? 'border-[#469A6C] bg-[#469A6C]/20 text-[#469A6C]'
                  : 'border-white/15 bg-[#080B0E] text-[#8E98A4]'
              }`}
            >
              {soundEnabled
                ? pick('ON', '已开启')
                : pick('MUTED', '已静音')}
            </button>
          </div>

          {/* Shortcuts Reference */}
          <div className="p-3.5 rounded border border-white/10 bg-[#080B0E] space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#8E98A4]">
              <Keyboard className="w-3.5 h-3.5 text-[#4FA3B8]" />
              <span>{pick('KEYBOARD SHORTCUTS', '快捷键一览')}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono text-[#C2CAD3]">
              <div>
                <span className="text-[#4FA3B8]">[P]</span>{' '}
                {pick('Smartphone', '加密手机')}
              </div>
              <div>
                <span className="text-[#4FA3B8]">[C]</span>{' '}
                {pick('Workstation OS', '工作站终端')}
              </div>
              <div>
                <span className="text-[#4FA3B8]">[J]</span>{' '}
                {pick('Forensic Journal', '调查日志')}
              </div>
              <div>
                <span className="text-[#4FA3B8]">[M]</span>{' '}
                {pick('Field Manual', '外勤手册')}
              </div>
              <div className="col-span-2">
                <span className="text-[#4FA3B8]">[ESC]</span>{' '}
                {pick('Close active window / overlay', '关闭当前窗口或面板')}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 bg-[#12171D] border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] text-[#080B0E] font-mono font-semibold text-xs uppercase tracking-wider transition cursor-pointer"
          >
            {pick('Done', '完成')}
          </button>
        </div>
      </div>
    </div>
  );
};
