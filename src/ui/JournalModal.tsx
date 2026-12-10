import React, { useState } from 'react';
import { DeadAirState } from '../game/types';
import { ForensicTimelineView } from '../components/ForensicTimelineView';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BookOpen,
  Users,
  ShieldAlert,
  Briefcase,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';

interface JournalModalProps {
  state: DeadAirState;
  onCorrelateTimeline: () => void;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  state,
  onCorrelateTimeline,
  onClose,
}) => {
  const {
    pick,
    translateCharacter,
    translateInventory,
    translateFirstChoice,
  } = useLanguage();
  const [activeTab, setActiveTab] = useState<'TIMELINE' | 'PEOPLE' | 'STATE'>(
    'TIMELINE'
  );

  const tacticalFindings = [
    {
      flagKey: 'persistence_audit_completed',
      active: state.flags.persistence_audit_completed,
      code: 'LEVEL 08A · HOST PERSISTENCE',
      codeZh: '第 08A 关 · 主机持久化审计',
      title: 'Systemd User Beacon Quarantined (`vespera-Support-sync.timer`)',
      titleZh: '已隔离用户级 Systemd 驻留定时器（`vespera-Support-sync.timer`）',
      cli: 'persist-audit --quarantine vespera-Support-sync.timer',
      summary:
        'Severed the 15-minute user-space heartbeat beacon reporting to 198.51.100.204:8443.',
      summaryZh:
        '已切断每 15 分钟向 198.51.100.204:8443 回传心跳的用户态驻留信标。',
    },
    {
      flagKey: 'metadata_protection_completed',
      active: state.flags.metadata_protection_completed,
      code: 'LEVEL 08B · METADATA OPSEC',
      codeZh: '第 08B 关 · 文档元数据防护',
      title: 'Sanitized PDF Copy Created (`incident_0427_brief.clean.pdf`)',
      titleZh: '已生成脱敏 PDF 副本（`incident_0427_brief.clean.pdf`）',
      cli: 'persist-audit --sanitize-copy incident_0427_brief.pdf',
      summary:
        'Stripped Author (e.ward_09) and Host (apt4b-workstation) XMP tags while preserving the original PDF intact.',
      summaryZh:
        '在完整保留原始证据文件的前提下，剥离了副本中的作者工号（e.ward_09）与主机名（apt4b-workstation）XMP 元数据。',
    },
    {
      flagKey: 'tls_attribution_verified',
      active: state.flags.tls_attribution_verified,
      code: 'LEVEL 09 · TLS ATTRIBUTION',
      codeZh: '第 09 关 · TLS 握手指纹归因',
      title: 'Canonical JA4 Fingerprint & Stateful TCP Handshake Verified',
      titleZh: '已核验规范化 JA4 握手指纹与单端口三次握手遥测（`captured_tls_0427`）',
      cli: 'ja4-inspect captured_tls_0427',
      summary:
        'Proved 02:14:11 UTC traffic (t13d0406h2_77f0cd3447db_5d4d534e3685) was a single 42.8s diagnostic handshake, refuting mass-scanner claims.',
      summaryZh:
        '证实 02:14:11 UTC 流量（t13d0406h2_77f0cd3447db_5d4d534e3685）仅是一次 42.8 秒的单端口诊断握手，推翻大规模扫描指控。',
    },
    {
      flagKey: 'canary_identified',
      active: state.flags.canary_identified,
      code: 'LEVEL 10 · COUNTER-DECEPTION',
      codeZh: '第 10 关 · 反欺骗与蜜罐识别',
      title: 'PDF Canary Token & Enclave Honeypot (`10.88.14.9`) Flagged',
      titleZh: '已静态检出 PDF 金丝雀令牌并标记 `10.88.14.9` 欺骗蜜罐',
      cli: 'canary-check incident_0427_brief.pdf / 10.88.14.9',
      summary:
        'Detected CANARY-VSP-0427-ELI and confirmed 10.88.14.9 is a live Vespera SOC trap without triggering SIEM alerts.',
      summaryZh:
        '在不触发 SIEM 告警的前提下静态检出 CANARY-VSP-0427-ELI，并证实 10.88.14.9 为 Vespera SOC 实时蜜罐陷阱。',
    },
    {
      flagKey: 'hsm_signature_verified',
      active: state.flags.hsm_signature_verified,
      code: 'LEVEL 11 · CRYPTO FORENSICS',
      codeZh: '第 11 关 · 密码学与 HSM 取证',
      title: 'PKCS#11 Signature & Soft-Token Framing Verified (`M_HALE_SEC_01`)',
      titleZh: '已证实 `M_HALE_SEC_01` 软令牌模拟器签名与明文工号嫁接栽赃',
      cli: 'hsm-verify access_0427.log',
      summary:
        'Confirmed valid ECDSA-P256 math for Marcus Hale’s key (M_HALE_SEC_01) on an un-attested SoftHSM slot (CKF_HW_SLOT=false).',
      summaryZh:
        '证实签名在数学上对应 Marcus Hale 的密钥（M_HALE_SEC_01），且生成于未经硬件认证的 SoftHSM 软槽位（CKF_HW_SLOT=false）。',
    },
    {
      flagKey: 'lantern_binary_analyzed',
      active: state.flags.lantern_binary_analyzed,
      code: 'LEVEL 12 · CONTAINER & BINARY',
      codeZh: '第 12 关 · 容器审计与二进制分析',
      title: 'Correlated ELF Symbols, Privileged Docker Escape & eBPF Syscalls',
      titleZh: '已联合固定 `lantern-syncd` 威胁评分函数、特权容器配置与 eBPF 越权记录',
      cli: 'bin-audit --all',
      summary:
        'Verified `calc_citizen_threat_score`, `/var/run/docker.sock` bind mount, and eBPF `openat("/host_etc/shadow")` execution.',
      summaryZh:
        '核实了 `calc_citizen_threat_score` 符号、`/var/run/docker.sock` 宿主机挂载及 eBPF 捕获的 `openat("/host_etc/shadow")` 越权调用。',
    },
  ];

  const completedTacticalCount = tacticalFindings.filter((f) => f.active).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        data-testid="journal-modal"
        className="relative w-full max-w-4xl rounded-lg border border-white/15 bg-[#0C1015] text-[#E3E7EB] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Top Header & Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-[#12171D] border-b border-white/10">
          <div>
            <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#4FA3B8]">
              {pick(
                'ELI WARD CASEBOOK · CHAPTER 1: THE GHOST IN THE MACHINE',
                'ELI WARD 案件卷宗 · 第一章：机器中的幽灵'
              )}
            </div>
            <h2 className="text-base font-semibold text-[#E3E7EB]">
              {pick('Forensic Investigation & Dossiers', '调查笔记与取证时间线')}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="journal-tab-timeline"
              onClick={() => setActiveTab('TIMELINE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition cursor-pointer ${
                activeTab === 'TIMELINE'
                  ? 'bg-[#4FA3B8] text-[#080B0E] font-semibold'
                  : 'bg-[#080B0E] text-[#8E98A4] hover:text-[#E3E7EB]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {pick(
                  `FORENSIC TIMELINE (${state.flags.evidence_count}/6)`,
                  `取证时间线 (${state.flags.evidence_count}/6)`
                )}
              </span>
            </button>

            <button
              type="button"
              data-testid="journal-tab-people"
              onClick={() => setActiveTab('PEOPLE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition cursor-pointer ${
                activeTab === 'PEOPLE'
                  ? 'bg-[#4FA3B8] text-[#080B0E] font-semibold'
                  : 'bg-[#080B0E] text-[#8E98A4] hover:text-[#E3E7EB]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>
                {pick(
                  `CHARACTERS (${state.characters.length})`,
                  `人物档案 (${state.characters.length})`
                )}
              </span>
            </button>

            <button
              type="button"
              data-testid="journal-tab-state"
              onClick={() => setActiveTab('STATE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition cursor-pointer ${
                activeTab === 'STATE'
                  ? 'bg-[#4FA3B8] text-[#080B0E] font-semibold'
                  : 'bg-[#080B0E] text-[#8E98A4] hover:text-[#E3E7EB]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {pick(
                  `NARRATIVE & TACTICAL FLAGS (${completedTacticalCount}/6)`,
                  `状态与战术结论 (${completedTacticalCount}/6)`
                )}
              </span>
            </button>

            <button
              type="button"
              data-testid="close-journal-btn"
              onClick={onClose}
              className="ml-2 p-1.5 rounded border border-white/10 hover:border-white/30 text-[#8E98A4] hover:text-[#E3E7EB] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'TIMELINE' && (
            <ForensicTimelineView
              evidence={state.evidence}
              timelineCorrelated={state.flags.timeline_correlated}
              onCorrelateTimeline={onCorrelateTimeline}
            />
          )}

          {activeTab === 'PEOPLE' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.characters.map((char) => {
                const loc = translateCharacter(char);
                return (
                  <div
                    key={char.id}
                    className="rounded border border-white/15 bg-[#12171D] p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-[#E3E7EB]">
                          {char.name}
                        </h3>
                        <span className="text-xs font-mono text-[#4FA3B8] tabular-nums">
                          {pick('TRUST:', '信任度：')} {char.trust}%
                        </span>
                      </div>
                      <div className="text-xs font-mono text-[#D89B3C] mb-2">
                        {loc.role}
                      </div>
                      <p className="text-xs text-[#C2CAD3] leading-relaxed mb-2">
                        {loc.bio}
                      </p>
                    </div>
                    <div className="text-[11px] font-mono text-[#8E98A4] border-t border-white/10 pt-2">
                      {pick('STANCE:', '立场：')} {loc.stance} ·{' '}
                      {pick('LOCATION:', '位置：')} {loc.location}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'STATE' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-[0.2em] text-[#4FA3B8] mb-3">
                  {pick(
                    'CHAPTER 1 NARRATIVE STATE VARIABLES',
                    '第一章剧情核心状态变量'
                  )}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('trust_nadia', 'Nadia 信任度')}
                    </div>
                    <div className="text-base font-semibold text-[#E3E7EB] mt-1">
                      {state.flags.trust_nadia}%
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('contacted_moth', 'MOTH 联络状态')}
                    </div>
                    <div className="text-base font-semibold text-[#4FA3B8] mt-1">
                      {state.flags.contacted_moth
                        ? pick('true', '已联络')
                        : pick('false', '未联络')}
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('evidence_count', '已发现核心证据')}
                    </div>
                    <div className="text-base font-semibold text-[#469A6C] mt-1">
                      {state.flags.evidence_count} / 6
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('discovered_lantern', '发现灯塔计划')}
                    </div>
                    <div className="text-base font-semibold text-[#D89B3C] mt-1">
                      {state.flags.discovered_lantern
                        ? pick('true', '已揭露')
                        : pick('false', '未揭露')}
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('corporate_suspicion', '企业怀疑度')}
                    </div>
                    <div className="text-base font-semibold text-[#C94B4B] mt-1">
                      {state.flags.corporate_suspicion}%
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('journalist_contact', '记者联络状态')}
                    </div>
                    <div className="text-base font-semibold text-[#E3E7EB] mt-1">
                      {state.flags.journalist_contact
                        ? pick('true', '已联络')
                        : pick('false', '未联络')}
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('player_exposure', '行动暴露度')}
                    </div>
                    <div className="text-base font-semibold text-[#D89B3C] mt-1">
                      {state.flags.player_exposure}%
                    </div>
                  </div>
                  <div className="p-3 rounded border border-white/10 bg-[#12171D]">
                    <div className="text-[#8E98A4]">
                      {pick('first_choice', '首次电话抉择')}
                    </div>
                    <div className="text-sm font-semibold text-[#E3E7EB] mt-1">
                      {translateFirstChoice(state.flags.first_choice)}
                    </div>
                  </div>
                </div>
              </div>

              {/* V0.4 Tactical Investigation Findings (Isolated from Core 6 Evidence Count) */}
              <div data-testid="tactical-investigation-findings">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-xs font-mono uppercase tracking-[0.2em] text-[#469A6C] flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {pick(
                        `TACTICAL INVESTIGATION FINDINGS (${completedTacticalCount}/6)`,
                        `战术安全调查结论 (${completedTacticalCount}/6)`
                      )}
                    </span>
                  </h3>
                  <span className="text-[11px] font-mono text-[#8E98A4]">
                    {pick(
                      'Auxiliary Track II Findings (Does not alter Core EV-01..EV-06 count)',
                      '轨道 II 辅助取证结论（不影响主线 EV-01..EV-06 计数）'
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tacticalFindings.map((item) => (
                    <div
                      key={item.flagKey}
                      data-testid={`tactical-flag-${item.flagKey}`}
                      className={`p-3.5 rounded border ${
                        item.active
                          ? 'border-[#469A6C]/60 bg-[#111916]'
                          : 'border-white/10 bg-[#10141A] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1">
                        <span className="text-[#4FA3B8]">
                          {pick(item.code, item.codeZh)}
                        </span>
                        <span
                          className={
                            item.active
                              ? 'text-[#469A6C] font-semibold'
                              : 'text-[#8E98A4]'
                          }
                        >
                          {item.active
                            ? pick('VERIFIED', '已核实')
                            : pick('PENDING', '未完成')}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#E3E7EB]">
                        {pick(item.title, item.titleZh)}
                      </div>
                      <p className="text-[11px] text-[#8E98A4] mt-1.5 leading-relaxed">
                        {pick(item.summary, item.summaryZh)}
                      </p>
                      <div className="mt-2 pt-1.5 border-t border-white/5 flex items-center gap-1.5 text-[10px] font-mono text-[#4FA3B8]">
                        <Terminal className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.cli}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-[0.2em] text-[#4FA3B8] mb-3 flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>
                    {pick('PHYSICAL ITEMS & HARDWARE KEYS', '随身物品与硬件密钥')}
                  </span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {state.inventory.map((item) => {
                    const locItem = translateInventory(item);
                    return (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded border ${
                          item.acquired
                            ? 'border-white/15 bg-[#12171D]'
                            : 'border-white/5 bg-[#080B0E] opacity-50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#E3E7EB]">
                          <span>{locItem.name}</span>
                          <span className="font-mono text-[11px] text-[#4FA3B8]">
                            {item.acquired
                              ? pick('ACQUIRED', '已持有')
                              : pick('LOCKED', '未获得')}
                          </span>
                        </div>
                        <p className="text-xs text-[#8E98A4] mt-1">
                          {locItem.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
