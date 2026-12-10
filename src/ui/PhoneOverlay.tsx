import React from 'react';
import { DeadAirState, FirstPhoneChoice } from '../game/types';
import { canAccessWorkstation } from '../game/storyEngine';
import { useLanguage } from '../i18n/LanguageContext';
import {
  PhoneCall,
  MessageSquareWarning,
  ShieldAlert,
  Radio,
  Laptop,
  Users,
  X,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface PhoneOverlayProps {
  state: DeadAirState;
  onSelectFirstChoice: (choice: FirstPhoneChoice) => void;
  onOpenWorkstation: () => void;
  onClose: () => void;
}

export const PhoneOverlay: React.FC<PhoneOverlayProps> = ({
  state,
  onSelectFirstChoice,
  onOpenWorkstation,
  onClose,
}) => {
  const { pick, translatePhoneRole, translateFirstChoice } = useLanguage();
  const unlockedMessages = state.phoneMessages.filter((m) => m.unlocked);
  const currentChoice = state.flags.first_choice;
  const isLocked =
    state.flags.first_choice_locked || state.flags.first_choice !== null;

  const choiceOptions: {
    id: Exclude<FirstPhoneChoice, null>;
    title: string;
    titleZh: string;
    effect: string;
    effectZh: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'CALL_NADIA',
      title: '1. Call Nadia Back Immediately',
      titleZh: '1. 立即回拨 Nadia 的电话',
      effect:
        'Unlocks cellular dead-air handoff trace (+10% Nadia Trust, +15% Corporate Suspicion, +15% Exposure)',
      effectZh:
        '解锁蜂窝信号静默切换追踪（Nadia 信任 +10%，企业怀疑度 +15%，暴露度 +15%）',
      icon: <PhoneCall className="w-4 h-4 text-[#D89B3C]" />,
    },
    {
      id: 'TRACE_SMS',
      title: '2. Trace the Anonymous Warning SMS Header',
      titleZh: '2. 对匿名警告短信执行 SS7 信令溯源',
      effect:
        'Identifies disposable Port District SIP relay "MOTH_RELAY_0" (+5% Corporate Suspicion, +5% Exposure)',
      effectZh:
        '锁定港区一次性 SIP 中继节点“MOTH_RELAY_0”（企业怀疑度 +5%，暴露度 +5%）',
      icon: <Radio className="w-4 h-4 text-[#4FA3B8]" />,
    },
    {
      id: 'WAIT_CHECK_PC',
      title: '3. Enable Cellular Silence & Inspect Workstation First',
      titleZh: '3. 开启蜂窝静默，先在本地 Linux 电脑检验归档包',
      effect:
        'Zero cellular exposure (-5% Corporate Suspicion, +0% Exposure, stealth forensic protocol)',
      effectZh:
        '零蜂窝信号暴露（企业怀疑度 -5%，暴露度 +0%，隐蔽取证协议）',
      icon: <Laptop className="w-4 h-4 text-[#469A6C]" />,
    },
    {
      id: 'CONTACT_ALLY',
      title: '4. Send Encrypted Canary to Rhea Solis & Daniel Cross',
      titleZh: '4. 向记者 Rhea 与前导师 Daniel 发送加密信标',
      effect:
        'Opens external backchannel warning (+5% Nadia Trust, +5% Suspicion, +5% Exposure)',
      effectZh:
        '开启外部加密联络预警渠道（Nadia 信任 +5%，企业怀疑度 +5%，暴露度 +5%）',
      icon: <Users className="w-4 h-4 text-[#4FA3B8]" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        data-testid="phone-overlay-modal"
        className="relative w-full max-w-2xl rounded-lg border border-white/15 bg-[#0D1218] text-[#E3E7EB] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Top Smartphone Status Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#12171D] border-b border-white/10">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D89B3C] ring-2 ring-[#D89B3C]/40" />
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#4FA3B8]">
                {pick(
                  'GRAPHENE-OS HANDSET · ELI WARD',
                  'GRAPHENE-OS 加密手机 · ELI WARD'
                )}
              </div>
              <div className="text-sm font-semibold text-[#E3E7EB]">
                {pick(
                  'Scene 2: A Voicemail & Anonymous Warning',
                  '场景 2：凌晨语音留言与匿名警告短信'
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-phone-btn"
            onClick={onClose}
            className="p-1.5 rounded border border-white/10 hover:border-white/30 text-[#8E98A4] hover:text-[#E3E7EB] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Message & Voicemail Feed */}
        <div className="p-5 overflow-y-auto space-y-4">
          {unlockedMessages.map((msg) => (
            <div
              key={msg.id}
              data-testid={`phone-msg-${msg.id}`}
              className={`rounded border p-4 ${
                msg.type === 'VOICEMAIL'
                  ? 'border-[#D89B3C]/50 bg-[#D89B3C]/10'
                  : msg.sender.includes('UNKNOWN') || msg.sender.includes('MOTH')
                  ? 'border-[#C94B4B]/50 bg-[#C94B4B]/10'
                  : 'border-[#4FA3B8]/40 bg-[#12171D]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2 text-xs font-mono">
                <div className="flex items-center gap-2">
                  {msg.type === 'VOICEMAIL' ? (
                    <PhoneCall className="w-3.5 h-3.5 text-[#D89B3C]" />
                  ) : (
                    <MessageSquareWarning className="w-3.5 h-3.5 text-[#C94B4B]" />
                  )}
                  <span className="font-semibold text-[#E3E7EB]">
                    {msg.sender === 'UNKNOWN SENDER (Blocked ID)'
                      ? pick('UNKNOWN SENDER (Blocked ID)', '未知发件人（隐藏号码）')
                      : msg.sender}
                  </span>
                  <span className="text-[#8E98A4]">
                    ({translatePhoneRole(msg.senderRole)})
                  </span>
                </div>
                <span className="text-[#8E98A4] tabular-nums">
                  {msg.timestamp}
                </span>
              </div>

              <p className="text-xs md:text-sm text-[#E3E7EB] leading-relaxed font-mono">
                {pick(msg.body, msg.bodyZh)}
              </p>
            </div>
          ))}

          {/* First Narrative Decision Block (Strictly One-Time) */}
          <div className="rounded border border-white/15 bg-[#12171D] p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#D89B3C] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>
                  {pick(
                    'FIRST CRITICAL DECISION (IRREVERSIBLE)',
                    '第一处关键叙事抉择（确认后不可撤销）'
                  )}
                </span>
              </div>
              {isLocked && currentChoice && (
                <span
                  data-testid="phone-choice-locked-badge"
                  className="flex items-center gap-1 text-xs font-mono text-[#469A6C]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {pick('LOCKED:', '已锁定：')} {translateFirstChoice(currentChoice)}
                </span>
              )}
            </div>

            <p className="text-xs text-[#C2CAD3] mb-3">
              {isLocked
                ? pick(
                    'Your initial cellular response has been permanently logged in Chapter 1 state. Other options are now locked.',
                    '你的首次回应已永久记录至第一章剧情状态中，其余选项现已锁定。'
                  )
                : pick(
                    'How do you respond to Nadia’s cut-off voicemail and the unknown watcher’s warning? This decision can only be confirmed once.',
                    '面对 Nadia 被掐断的语音留言与未知监视者的警告，你该如何应对？该抉择仅可确认一次。'
                  )}
            </p>

            <div className="grid grid-cols-1 gap-2.5">
              {choiceOptions.map((opt) => {
                const isSelected = currentChoice === opt.id;
                const isDisabled = isLocked && !isSelected;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isLocked}
                    data-testid={`phone-choice-${opt.id}`}
                    onClick={() => {
                      if (!isLocked) {
                        onSelectFirstChoice(opt.id);
                      }
                    }}
                    className={`w-full text-left p-3 rounded border transition flex items-start gap-3 ${
                      isSelected
                        ? 'border-[#4FA3B8] bg-[#4FA3B8]/20 text-[#E3E7EB] shadow-md shadow-[#4FA3B8]/10 cursor-default'
                        : isDisabled
                        ? 'border-white/5 bg-[#080B0E]/40 text-[#8E98A4] opacity-45 cursor-not-allowed'
                        : 'border-white/10 bg-[#080B0E]/80 hover:border-[#4FA3B8]/60 text-[#E3E7EB] cursor-pointer'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">{opt.icon}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#E3E7EB]">
                          {pick(opt.title, opt.titleZh)}
                        </div>
                        {isSelected && (
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#4FA3B8] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            {pick('CONFIRMED', '已确认')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-[#8E98A4] mt-0.5">
                        {pick(opt.effect, opt.effectZh)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA — Workstation boot is strictly restricted to Apartment 4B scenes */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#12171D] border-t border-white/10">
          <div className="text-xs font-mono text-[#8E98A4] tabular-nums">
            {pick('NADIA TRUST:', 'NADIA 信任：')} {state.flags.trust_nadia}% ·{' '}
            {pick('SUSPICION:', '怀疑度：')} {state.flags.corporate_suspicion}% ·{' '}
            {pick('EXPOSURE:', '暴露度：')} {state.flags.player_exposure}%
          </div>
          <div className="flex items-center gap-2.5">
            {canAccessWorkstation(state) ? (
              <button
                type="button"
                data-testid="phone-to-workstation-btn"
                onClick={onOpenWorkstation}
                className="px-4 py-2 rounded bg-[#4FA3B8] hover:bg-[#5eb3c8] text-[#080B0E] font-mono font-semibold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                {pick(
                  'BOOT WORKSTATION (incident_0427.zip) →',
                  '启动工作站（incident_0427.zip）→'
                )}
              </button>
            ) : (
              <button
                type="button"
                data-testid="phone-return-scene-btn"
                onClick={onClose}
                className="px-4 py-2 rounded border border-white/15 bg-[#080B0E] hover:border-[#4FA3B8]/60 text-[#C2CAD3] font-mono text-xs uppercase tracking-wider transition cursor-pointer"
              >
                {pick(
                  'PUT PHONE AWAY (WORKSTATION IN APT 4B)',
                  '收起手机（工作站位于 4B 公寓）'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
