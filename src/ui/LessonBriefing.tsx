import React from 'react';
import {
  BookOpen,
  Cpu,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Terminal,
  GitBranch,
  ArrowRight,
} from 'lucide-react';
import { DeadAirState } from '../game/types';
import { LearningLesson } from '../learning/lessonTypes';
import {
  checkLessonPrerequisites,
  getExecutedDiagnosticsForLesson,
} from '../learning/learningProgress';
import { useLanguage } from '../i18n/LanguageContext';

interface LessonBriefingProps {
  state: DeadAirState;
  lesson: LearningLesson;
  onOpenLab: (lessonId: string) => void;
  onApplyToStory: (lessonId: string, mode: 'analytical' | 'brute_force') => void;
}

export const LessonBriefing: React.FC<LessonBriefingProps> = ({
  state,
  lesson,
  onOpenLab,
  onApplyToStory,
}) => {
  const { pick } = useLanguage();
  const prereq = checkLessonPrerequisites(state.learning, lesson);
  const isCompleted = state.learning.completedLessonIds.includes(lesson.id);
  const isStoryApplied = state.learning.appliedStoryLessons.includes(lesson.id);
  const isBruteForced = state.learning.bruteForceStoryLessons.includes(
    lesson.id
  );
  const executedDiagCount = getExecutedDiagnosticsForLesson(
    state.learning,
    lesson.id
  ).length;

  const badgeName = pick(lesson.unlocks.badgeLabel, lesson.unlocks.badgeLabelZh);

  return (
    <div className="space-y-5 text-[#E6EDF3]">
      {/* Lesson Header & Metadata */}
      <div className="p-5 bg-[#10151B] border border-[#222D38] rounded space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8B98A5]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[#4FA3B8] font-semibold whitespace-nowrap">
              {lesson.code}
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {pick(
                `Difficulty ${lesson.difficulty}/5`,
                `难度 ${lesson.difficulty}/5`
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {pick('Source:', '来源：')} {lesson.source.repository} (
              {lesson.source.sectionPath})
            </span>
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap">
            {isCompleted ? (
              <span className="text-[#469A6C] font-semibold">
                {pick(`MASTERED (${badgeName})`, `已掌握（${badgeName}）`)}
              </span>
            ) : prereq.unlocked ? (
              <span className="text-[#D89B3C]">
                {pick('AVAILABLE FOR LAB TRAINING', '可进入实验训练')}
              </span>
            ) : (
              <span className="text-[#C94B4B]">
                {pick(
                  `LOCKED · Requires ${prereq.missingPrerequisiteTitles.join(', ')}`,
                  `未解锁 · 需先完成 ${prereq.missingPrerequisiteTitles.join(', ')}`
                )}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-[#E6EDF3]">
              {pick(lesson.title, lesson.titleZh)}
            </h2>
            <p className="text-xs font-mono text-[#4FA3B8] mt-1">
              {pick('Unlocks Capability:', '解锁能力：')} {badgeName} · CLI:{' '}
              {lesson.unlocks.tools.join(', ')}
            </p>
          </div>

          <button
            type="button"
            disabled={!prereq.unlocked && !state.debugMode}
            onClick={() => onOpenLab(lesson.id)}
            className={`shrink-0 self-start xl:self-center flex items-center gap-2 px-4 py-2.5 text-xs font-mono rounded border transition-colors whitespace-nowrap ${
              !prereq.unlocked && !state.debugMode
                ? 'bg-[#161C22] text-[#647280] border-[#25303B] cursor-not-allowed'
                : 'bg-[#4FA3B8] text-[#080B0E] font-semibold border-[#4FA3B8] hover:bg-[#65B7CB] cursor-pointer'
            }`}
          >
            {!prereq.unlocked && !state.debugMode ? (
              <>
                <Lock className="w-4 h-4" />
                <span>{pick('Prerequisite Locked', '前置课程未完成')}</span>
              </>
            ) : (
              <>
                <Cpu className="w-4 h-4" />
                <span>
                  {isCompleted
                    ? pick(
                        `Open ${lesson.lab.code} Sandbox (Completed)`,
                        `打开 ${lesson.lab.code} 实验沙箱（已通关）`
                      )
                    : pick(
                        `Launch ${lesson.lab.code} Interactive Lab (${executedDiagCount}/${lesson.lab.diagnosticActions.length} Diagnostics)`,
                        `启动 ${lesson.lab.code} 交互实验（已完成 ${executedDiagCount}/${lesson.lab.diagnosticActions.length} 项诊断）`
                      )}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Step 1: Narrative Trigger */}
        <div className="p-3.5 bg-[#0A0E12] border-l-2 border-[#D89B3C] rounded-r space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#D89B3C]">
            {pick('1. Story Trigger', '1. 案件调查触发点')}
          </div>
          <p className="text-sm text-[#E6EDF3] leading-relaxed">
            {pick(lesson.narrativeHook, lesson.narrativeHookZh)}
          </p>
        </div>
      </div>

      {/* Step 2: Field Manual Concept Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8B98A5]">
          <span className="uppercase tracking-wider text-[#4FA3B8]">
            {pick(
              '2. Field Manual Technical Briefing',
              '2. 外勤手册核心原理简报'
            )}
          </span>
          <span>
            {pick('Adapted from', '改编自')} {lesson.source.sectionTitle}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {lesson.concepts.map((concept, idx) => (
            <div
              key={concept.id}
              className="p-4 bg-[#10151B] border border-[#222D38] rounded flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-[#4FA3B8]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {pick(`CONCEPT 0${idx + 1}`, `核心概念 0${idx + 1}`)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#8B98A5] truncate">
                    {concept.keyTerms.join(' / ')}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-[#E6EDF3]">
                  {pick(concept.title, concept.titleZh)}
                </h3>

                <p className="text-xs text-[#C9D6E2] leading-relaxed">
                  {pick(concept.summary, concept.summaryZh)}
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#1B242E]">
                <pre className="p-2.5 bg-[#070A0D] border border-[#19222B] rounded text-[11px] font-mono text-[#4FA3B8] overflow-x-auto whitespace-pre leading-relaxed">
                  {concept.diagramLines.join('\n')}
                </pre>
                <div className="p-2.5 bg-[#0D141A] rounded text-xs">
                  <span className="font-mono font-semibold text-[#469A6C]">
                    {pick('FIELD RULE: ', '实战法则：')}
                  </span>
                  <span className="text-[#E6EDF3]">
                    {pick(concept.practicalRule, concept.practicalRuleZh)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 3 & 4: Investigation Application (Analytical Mastery vs. Brute-Force Consequence) */}
      <div className="p-5 bg-[#10151B] border border-[#222D38] rounded space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#469A6C]">
              {pick(
                '3 & 4. Field Investigation Decision (Dual-Path Consequence)',
                '3 & 4. 实战调查抉择（理解原理 vs 强行试错双路径后果）'
              )}
            </div>
            <p className="text-xs text-[#8B98A5] mt-0.5">
              {pick('Target Node / Artifact:', '目标节点 / 证据：')}{' '}
              <span className="font-mono text-[#E6EDF3]">
                {lesson.lab.storyApplication.targetHostOrFile}
              </span>
            </p>
          </div>

          <button
            type="button"
            disabled={!prereq.unlocked && !state.debugMode}
            onClick={() => onOpenLab(lesson.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-[#4FA3B8] bg-[#14222B] hover:bg-[#1B2E3A] border border-[#4FA3B8]/40 rounded transition-colors cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>
              {pick(
                `Open ${lesson.lab.code} Sandbox`,
                `打开 ${lesson.lab.code} 实验沙箱`
              )}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Path A: Analytical Mastery */}
          <div className="p-4 bg-[#0C1513] border border-[#469A6C]/40 rounded flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#469A6C] font-semibold">
                  {pick('PATH A · ANALYTICAL MASTERY', '路径 A · 理解原理并精准应用')}
                </span>
                <span className="text-[#8B98A5]">
                  {pick('Suspicion', '怀疑度')}{' '}
                  {lesson.lab.storyApplication.analyticalSuspicionDelta}% ·{' '}
                  {pick('Exposure', '暴露度')}{' '}
                  {lesson.lab.storyApplication.analyticalExposureDelta}%
                </span>
              </div>
              <div className="text-sm font-semibold text-[#E6EDF3]">
                {pick(
                  lesson.lab.storyApplication.actionLabel,
                  lesson.lab.storyApplication.actionLabelZh
                )}
              </div>
              <div className="text-xs font-mono text-[#4FA3B8]">
                $ {lesson.lab.storyApplication.analyticalCommand}
              </div>
              <p className="text-xs text-[#8B98A5] pt-1">
                {pick(
                  lesson.lab.storyApplication.analyticalOutcome,
                  lesson.lab.storyApplication.analyticalOutcomeZh
                )}
              </p>
            </div>

            <button
              type="button"
              disabled={(!isCompleted && !state.debugMode) || isStoryApplied}
              onClick={() => onApplyToStory(lesson.id, 'analytical')}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono rounded border transition-colors ${
                isStoryApplied
                  ? 'bg-[#152821] text-[#469A6C] border-[#469A6C]/40 cursor-default'
                  : !isCompleted && !state.debugMode
                  ? 'bg-[#141A20] text-[#667584] border-[#242F3A] cursor-not-allowed'
                  : 'bg-[#469A6C] text-[#080B0E] font-semibold border-[#469A6C] hover:bg-[#57AE7F] cursor-pointer'
              }`}
            >
              {isStoryApplied ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {pick('Capability Applied to Case', '已完成精准取证并应用于案件')}
                  </span>
                </>
              ) : !isCompleted && !state.debugMode ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {pick(
                      `Complete ${lesson.lab.code} First to Unlock`,
                      `请先完成 ${lesson.lab.code} 实验以解锁`
                    )}
                  </span>
                </>
              ) : (
                <>
                  <Terminal className="w-3.5 h-3.5" />
                  <span>
                    {pick(
                      `Execute ${badgeName} on Case`,
                      `在案件中应用「${badgeName}」`
                    )}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Path B: Brute-Force Without Understanding */}
          <div className="p-4 bg-[#171012] border border-[#C94B4B]/40 rounded flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#C94B4B] font-semibold">
                  {pick('PATH B · UNVERIFIED BRUTE-FORCE', '路径 B · 跳过原理强行操作')}
                </span>
                <span className="text-[#E07A7A]">
                  {pick('Suspicion', '怀疑度')} +
                  {lesson.lab.storyApplication.bruteForceSuspicionDelta}% ·{' '}
                  {pick('Exposure', '暴露度')} +
                  {lesson.lab.storyApplication.bruteForceExposureDelta}%
                </span>
              </div>
              <div className="text-sm font-semibold text-[#E6EDF3]">
                {pick(
                  `Bypass ${badgeName} & Force Raw Action`,
                  `跳过「${badgeName}」验证并直接执行高噪操作`
                )}
              </div>
              <div className="text-xs font-mono text-[#E07A7A]">
                $ {lesson.lab.storyApplication.bruteForceCommand}
              </div>
              <p className="text-xs text-[#8B98A5] pt-1">
                {pick(
                  lesson.lab.storyApplication.bruteForceOutcome,
                  lesson.lab.storyApplication.bruteForceOutcomeZh
                )}
              </p>
            </div>

            <button
              type="button"
              disabled={isBruteForced || isStoryApplied}
              onClick={() => onApplyToStory(lesson.id, 'brute_force')}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono rounded border transition-colors ${
                isBruteForced || isStoryApplied
                  ? 'bg-[#1D1517] text-[#6E5559] border-[#2E2023] cursor-not-allowed'
                  : 'bg-[#291518] text-[#E07A7A] border-[#C94B4B]/50 hover:bg-[#381C20] cursor-pointer'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {isBruteForced
                  ? pick('Unverified Penalty Logged', '已记录强行操作后果')
                  : isStoryApplied
                  ? pick('Resolved Cleanly via Capability', '已通过精准能力安全解决')
                  : pick(
                      'Force Unverified Operation (High Risk)',
                      '强行执行未经验证的操作（高风险）'
                    )}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Step 5: Open Source Attribution */}
      <div className="p-3.5 bg-[#0B0F14] border border-[#1B242E] rounded flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-[#8B98A5]">
        <div className="flex items-center gap-2">
          <GitBranch className="w-3.5 h-3.5 text-[#4FA3B8] shrink-0" />
          <span>
            {pick('SOURCE:', '知识来源：')} {lesson.source.repository} (fork:{' '}
            {lesson.source.fork}) · {lesson.source.sectionPath}
          </span>
        </div>
        <span className="text-[#469A6C]">
          {pick(
            `STATUS: ${lesson.reviewStatus.toUpperCase()} · EDUCATIONAL ADAPTATION`,
            `状态：${lesson.reviewStatus.toUpperCase()} · 开源教学改编`
          )}
        </span>
      </div>
    </div>
  );
};
