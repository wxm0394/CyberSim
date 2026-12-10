import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CharacterProfile,
  EvidenceArtifact,
  FirstPhoneChoice,
  InventoryItem,
  MailMessage,
} from '../game/types';

export type Language = 'zh' | 'en';

const LANGUAGE_STORAGE_KEY = 'dead_air_language_v1';

function detectInitialLanguage(): Language {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'zh' || saved === 'en') {
        return saved;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.language) {
      return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }
  } catch {
    // Ignore storage/navigator access failures
  }
  return 'zh';
}

const EVIDENCE_ZH: Record<
  string,
  {
    eventTimestamp: string;
    source?: string;
    summary: string;
    forensicNarrative: string;
  }
> = {
  'EV-01': {
    eventTimestamp: '01:41:58 AM（真实 RTC 时间）',
    summary:
      '在入侵开始前两秒，Vespera 核心网关的系统时钟被人为回拨了 14 分钟（-840 秒）。',
    forensicNarrative:
      '步骤 1（01:41:58 AM）：攻击者在 ntp_override.conf 中注入了 -840 秒的时钟偏移，使后续越权操作在时间戳上伪装成发生在维护冻结期之前。',
  },
  'EV-02': {
    eventTimestamp: '01:42:00 AM – 01:56:00 AM',
    summary:
      '01:42:00 至 01:56:00 之间的 788 行审计记录被空字节覆写，留下 142 KB 的 inode 体积不匹配痕迹。',
    forensicNarrative:
      '步骤 2（01:42:00 AM）：在时钟回拨制造的 14 分钟盲区内，/usr/bin/shred 从 access_0427.log 中擦除了 788 条审计记录。',
  },
  'EV-03': {
    eventTimestamp: '01:47:19 AM',
    summary:
      '未登记的影子服务令牌 svc_lantern_sync 从内部 VLAN 10.88.14.9 绕过 MFA，导出了 14.2 GB 加密市民记录。',
    forensicNarrative:
      '步骤 3（01:47:19 AM）：在日志被抹除的窗口内，影子令牌 svc_lantern_sync 提权至 UID 0 并合并导出了 14.2 GB 灰港市市民档案。',
  },
  'EV-04': {
    eventTimestamp: '01:51:04 AM',
    summary:
      '揭示 Vespera 正秘密汇总医院理赔、驱逐记录、工会名单与水电遥测数据，构建全市自动化黑名单引擎。',
    forensicNarrative:
      '步骤 4（01:51:04 AM）：架构清单证实被导出的数据集隶属于“灯塔计划”（Project LANTERN）——一套非法的算法黑名单系统。',
  },
  'EV-05': {
    eventTimestamp: '01:54:12 AM',
    source: '洗衣房会面质询与归档账本 #8821',
    summary:
      'Nadia Park 并非单纯的旁观者——她的分析师密钥（n.park_04）在早期曾联合签署过二级关联规则，直到后来才意识到系统的真实目标。',
    forensicNarrative:
      '步骤 5（01:54:12 AM）：将 Nadia 的证词与账本 #8821 交叉比对后证实，她在惊慌逃离前曾参与构建 LANTERN 的风险权重模型。',
  },
  'EV-06': {
    eventTimestamp: '01:55:52 AM（48 小时前）',
    summary:
      '密码学审计链证实，Eli Ward 已注销的前员工账号（e.ward_09）在 48 小时前被根密钥环重新激活，用于签署最终掩盖清洗授权。',
    forensicNarrative:
      '步骤 6（01:55:52 AM）：幕后黑手重新激活了 Eli Ward 已停用的员工工号（e.ward_09）来签署最终日志清除指令，意图将罪责嫁祸于你。',
  },
};

const CHARACTER_ZH: Record<
  string,
  {
    location: string;
    stance: string;
    bio: string;
  }
> = {
  nadia: {
    location: '第四大道 24 小时自助洗衣房',
    stance: '戒备中的吹哨人',
    bio: '你在 Vespera Data Solutions 的前同事。她在逃离公寓前将 incident_0427.zip 发给了你，但仍隐瞒了自己早期参与“灯塔计划”的事实。',
  },
  moth: {
    location: '港区加密中继节点',
    stance: '精于算计的观察者',
    bio: '同时监控 Vespera 内部光纤主干与你所住公寓楼的神秘操控者。曾警告你不要回拨 Nadia，并引导你去查阅归档库。',
  },
  rhea: {
    location: '第四大道便利店雨棚下',
    stance: '潜在媒体盟友',
    bio: '《灰港纪事报》独立调查记者，正在追查灰港市频发的算法黑名单与租户突遭驱逐事件。',
  },
  marcus: {
    location: 'Vespera 大厦 42 层',
    stance: '核心对手',
    bio: '前联邦网络反情报主管，现任 Vespera 内部遏制小组负责人。冷静、缜密，坚信算法秩序高于一切。',
  },
  daniel: {
    location: '港区地下硬件维修合作社',
    stance: '可信赖的技术挚友',
    bio: '资深 Linux 内核开发者，曾帮你搭建 GreyOS 取证工作站，并编写了用于时间线关联的 verify 校验脚本。',
  },
};

const INVENTORY_ZH: Record<string, { description: string }> = {
  item_phone: {
    description:
      '经过安全加固的加密手机，支持 SS7 信令头记录与物理蜂窝静默开关。',
  },
  item_badge: {
    description:
      '8 个月前被停用的前 Vespera 系统支持工程师工牌（e.ward_09）。',
  },
  item_usb: {
    description:
      '用于只读挂载可疑日志归档包，防止改动 ext4 文件系统访问时间戳。',
  },
  item_moth_usb: {
    description:
      'Nadia Park 在 24 小时自助洗衣房交给你的解密密钥，用于解锁 /home/eli/archive_vault。',
  },
};

const EMAIL_ZH: Record<string, { body: string }> = {
  mail_1: {
    body: `沃德先生：
本函件旨在正式提醒您，您于 2028 年 2 月 19 日从 Vespera Data Solutions 离职后，仍须严格遵守第 9 条（内部遥测与风险模型保密条款）。
任何与 Vespera 在职分析师的接触都将被移交至企业安全部总监 Marcus Hale 处理。`,
  },
  mail_2: {
    body: `Eli：
本周灰港南部又有三名吹哨人的公寓租约和工作录用通知被同一套风险评分 API 同时撤销了。
我知道当年你追问市政数据桥接项目时被 Vespera 解雇了。截稿后凌晨 2:30 左右我通常在第四大道便利店门口，准备好了就来找我谈谈。
—— Rhea`,
  },
  mail_3: {
    body: `嘿 Eli：
听说你在查 Linux 网关上的 NTP 时钟回拨问题。我已经在你的 GreyOS 终端里加好了 'verify' 和 'timeline' 关联命令。
用 'cat <文件名>' 检视至少两份取证文件后，直接运行 'verify' 或在时间线标签页点击“串联时间线”，即可重建精确的案发时序。
附一句警告：千万别从你家宽带直接对 Vespera 高管隔离网段运行 'probe 10.88.14.9'，否则 Marcus Hale 的 IDS 蜜罐会直接锁定你的公寓。`,
  },
};

const PHONE_ROLE_ZH: Record<string, string> = {
  'Vespera Risk Analyst · Voicemail': 'Vespera 风险分析师 · 语音信箱',
  'Disposable SIP Relay': '一次性 SIP 中继网关',
  'Encrypted Zero-Trace Channel': '无痕加密信道',
  'Eli Ward · Outgoing Cellular Call': 'Eli Ward · 外呼蜂窝通话',
  'Eli Ward · SS7 Header Trace': 'Eli Ward · SS7 信令头溯源',
  'Eli Ward · Local Protocol': 'Eli Ward · 本地静默协议',
  'Eli Ward · Encrypted Canary': 'Eli Ward · 加密信标外发',
};

const OBJECTIVE_ZH_MAP: Record<string, string> = {
  'Step 1: Open your vibrating smartphone [P] and make your first response choice.':
    '步骤 1：打开正在震动的手机 [P]，做出你的第一个回应抉择。',
  'Step 2: Boot your Linux workstation [C], inspect at least 2 forensic files in incident_0427, and correlate the timeline.':
    '步骤 2：启动 Linux 工作站 [C]，检视 incident_0427 中至少 2 份取证文件并串联时间线。',
  'Step 3: Correlate the discovered forensic artifacts in the Timeline tab or run `verify` in the terminal.':
    '步骤 3：在时间线标签页串联已发现的证据，或在终端运行 `verify` 命令。',
  'Open your smartphone [P] and make your first response choice before leaving.':
    '离开公寓前，请先打开手机 [P] 并确认你的第一处回应抉择。',
  'Prerequisites complete! Leave Apartment 4B and head to the 24-Hour Coin Laundry on 4th Ave.':
    '前置条件已完成！离开 4B 公寓，前往第四大道的 24 小时自助洗衣房。',
  'Optional: Speak with journalist Rhea Solis on 4th Ave, then enter the 24-Hour Coin Laundry.':
    '可选：在第四大道与记者 Rhea Solis 交谈，随后进入 24 小时自助洗衣房。',
  'Speak with Nadia Park across all 3 dialogue stages to uncover Project LANTERN and obtain moth_archive.key.':
    '与 Nadia Park 完成全部 3 个对话阶段，揭开“灯塔计划”真相并取得 moth_archive.key。',
  'Step 5: Return to Apartment 4B (03:12 AM) and decrypt /home/eli/archive_vault/lantern_auth_audit.db.':
    '步骤 5：返回 4B 公寓（03:12 AM），解密 /home/eli/archive_vault/lantern_auth_audit.db。',
  'Check MOTH’s message on your phone [P], then inspect /home/eli/archive_vault/lantern_auth_audit.db on your workstation [C].':
    '先在手机 [P] 查看 MOTH 的加密消息，再在工作站 [C] 检视 /home/eli/archive_vault/lantern_auth_audit.db。',
  'Chapter 1 Climax Reached — Review your Chapter 1 Ending & Forensic Settlement.':
    '第一章高潮已触发——请查看你的第一章结局与取证结算报告。',
};

const MONOLOGUE_ZH_MAP: Record<string, string> = {
  'Greyhaven, 02:17 AM. Rain streaks the glass outside Apt 4B. Your phone is vibrating on the desk.':
    '灰港市，凌晨 02:17。雨点不断敲打着 4B 公寓的窗玻璃，桌上的加密手机正剧烈震动。',
  '02:41 AM. An unmarked Vespera security sedan idles near the 4th Avenue intersection—your high suspicion score has drawn patrols.':
    '凌晨 02:41。一辆无牌照的 Vespera 安全部轿车正停在第四大道十字路口怠速观察——过高的企业怀疑度已经引来了巡逻队。',
  'Cold drizzle coats 4th Avenue. Municipal optical cameras hum above the crosswalk while the 24-hour laundromat glows down the block.':
    '冰冷的细雨浸湿了第四大道。市政光学监控探头在斑马线上方嗡嗡作响，街尾的 24 小时自助洗衣房亮着冷白灯光。',
  'Warm detergent steam and the rhythmic thud of industrial dryers mask your footsteps. Nadia Park waits near Dryer #04.':
    '温热的洗衣液蒸汽与工业烘干机规律的轰鸣掩盖了你的脚步声。Nadia Park 正站在 04 号烘干机旁等待。',
  'You lock the deadbolt behind you—and freeze. Your workstation monitor is awake in the dark, and your phone vibrates with an incoming message from MOTH.':
    '你反手锁上防盗门，整个人瞬间僵住——黑暗中你的工作站屏幕竟然亮着，手机也震动着收到一条来自 MOTH 的新消息。',
};

export interface LanguageContextValue {
  lang: Language;
  isZh: boolean;
  setLang: (lang: Language) => void;
  pick: (en: string, zh?: string) => string;
  translateObjective: (objective: string) => string;
  translateMonologue: (banner: string) => string;
  translateEvidence: (ev: EvidenceArtifact) => {
    title: string;
    eventTimestamp: string;
    source: string;
    summary: string;
    forensicNarrative: string;
  };
  translateCharacter: (ch: CharacterProfile) => {
    role: string;
    location: string;
    stance: string;
    bio: string;
  };
  translateInventory: (item: InventoryItem) => {
    name: string;
    description: string;
  };
  translateEmail: (email: MailMessage) => {
    subject: string;
    body: string;
  };
  translatePhoneRole: (role: string) => string;
  translateFirstChoice: (choice: FirstPhoneChoice) => string;
  translatePrivilege: (privilege: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Language>(() => detectInitialLanguage());

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
      document.title =
        lang === 'zh'
          ? '城市静默 (DEAD AIR) | 叙事黑客模拟器'
          : 'DEAD AIR | Narrative Hacker Simulator';
    }
  }, [lang]);

  const isZh = lang === 'zh';

  const pick = useCallback(
    (en: string, zh?: string) => {
      if (lang === 'zh') {
        return zh && zh.trim().length > 0 ? zh : en;
      }
      return en;
    },
    [lang]
  );

  const translateObjective = useCallback(
    (objective: string) => {
      if (!isZh) return objective;
      return OBJECTIVE_ZH_MAP[objective] || objective;
    },
    [isZh]
  );

  const translateMonologue = useCallback(
    (banner: string) => {
      if (!banner) return banner;
      // Handle engine-concatenated "English / 中文" strings cleanly
      const slashIdx = banner.indexOf(' / ');
      if (slashIdx !== -1) {
        const left = banner.slice(0, slashIdx).trim();
        const right = banner.slice(slashIdx + 3).trim();
        const hasCjkRight = /[\u4e00-\u9fff]/.test(right);
        const hasCjkLeft = /[\u4e00-\u9fff]/.test(left);
        if (hasCjkRight && !hasCjkLeft) {
          return isZh ? right : left;
        }
      }
      if (!isZh) return banner;
      if (MONOLOGUE_ZH_MAP[banner]) {
        return MONOLOGUE_ZH_MAP[banner];
      }
      const correlatedMatch = banner.match(
        /^Forensic timeline correlated \((\d+) nodes linked in chronological sequence\)\.$/
      );
      if (correlatedMatch) {
        return `取证时间线已串联完成（共 ${correlatedMatch[1]} 个证据节点按时间顺序建立关联）。`;
      }
      const scanMatch = banner.match(
        /^Scanned ([^\s]+) \(([^)]+)\): (\d+) active services fingerprinted\.$/
      );
      if (scanMatch) {
        return `已完成对 ${scanMatch[1]}（${scanMatch[2]}）的端口扫描：共识别出 ${scanMatch[3]} 个活跃服务指纹。`;
      }
      return banner;
    },
    [isZh]
  );

  const translateEvidence = useCallback(
    (ev: EvidenceArtifact) => {
      if (!isZh) {
        return {
          title: ev.title,
          eventTimestamp: ev.eventTimestamp,
          source: ev.source,
          summary: ev.summary,
          forensicNarrative: ev.forensicNarrative,
        };
      }
      const zh = EVIDENCE_ZH[ev.id];
      return {
        title: ev.titleZh || ev.title,
        eventTimestamp: zh?.eventTimestamp || ev.eventTimestamp,
        source: zh?.source || ev.source,
        summary: zh?.summary || ev.summary,
        forensicNarrative: zh?.forensicNarrative || ev.forensicNarrative,
      };
    },
    [isZh]
  );

  const translateCharacter = useCallback(
    (ch: CharacterProfile) => {
      if (!isZh) {
        return {
          role: ch.role,
          location: ch.location,
          stance: ch.stance,
          bio: ch.bio,
        };
      }
      const zh = CHARACTER_ZH[ch.id];
      return {
        role: ch.roleZh || ch.role,
        location: zh?.location || ch.location,
        stance: zh?.stance || ch.stance,
        bio: zh?.bio || ch.bio,
      };
    },
    [isZh]
  );

  const translateInventory = useCallback(
    (item: InventoryItem) => {
      if (!isZh) {
        return {
          name: item.name,
          description: item.description,
        };
      }
      const zh = INVENTORY_ZH[item.id];
      return {
        name: item.nameZh || item.name,
        description: zh?.description || item.description,
      };
    },
    [isZh]
  );

  const translateEmail = useCallback(
    (email: MailMessage) => {
      if (!isZh) {
        return {
          subject: email.subject,
          body: email.body,
        };
      }
      const zh = EMAIL_ZH[email.id];
      return {
        subject: email.subjectZh || email.subject,
        body: zh?.body || email.body,
      };
    },
    [isZh]
  );

  const translatePhoneRole = useCallback(
    (role: string) => {
      if (!isZh) return role;
      return PHONE_ROLE_ZH[role] || role;
    },
    [isZh]
  );

  const translateFirstChoice = useCallback(
    (choice: FirstPhoneChoice) => {
      if (!choice) return isZh ? '未选择' : 'NONE';
      const labels: Record<Exclude<FirstPhoneChoice, null>, [string, string]> = {
        CALL_NADIA: ['CALL NADIA', '立即回拨 Nadia'],
        TRACE_SMS: ['TRACE SMS', '溯源匿名短信'],
        WAIT_CHECK_PC: ['SILENCE & CHECK PC', '静默并先查电脑'],
        CONTACT_ALLY: ['CONTACT ALLIES', '联系外部盟友'],
      };
      return isZh ? labels[choice][1] : labels[choice][0];
    },
    [isZh]
  );

  const translatePrivilege = useCallback(
    (privilege: string) => {
      if (!isZh) return privilege;
      const map: Record<string, string> = {
        LOCKED: '已锁定',
        GUEST: '访客权限',
        USER: '普通用户',
        OPERATOR: '操作员权限',
        ADMIN: '管理员权限',
        ROOT: 'ROOT 最高权限',
      };
      return map[privilege] || privilege;
    },
    [isZh]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isZh,
      setLang,
      pick,
      translateObjective,
      translateMonologue,
      translateEvidence,
      translateCharacter,
      translateInventory,
      translateEmail,
      translatePhoneRole,
      translateFirstChoice,
      translatePrivilege,
    }),
    [
      lang,
      isZh,
      setLang,
      pick,
      translateObjective,
      translateMonologue,
      translateEvidence,
      translateCharacter,
      translateInventory,
      translateEmail,
      translatePhoneRole,
      translateFirstChoice,
      translatePrivilege,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside a <LanguageProvider>');
  }
  return ctx;
}
