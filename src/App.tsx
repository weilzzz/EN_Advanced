import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Flame,
  LineChart,
  LockKeyhole,
  Play,
  Repeat2,
  Trophy,
  UserRound,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type Mode = 'Speak' | 'Repeat' | 'Word';
type Section = 'Today' | 'Practice' | 'Words' | 'Leaderboard' | 'Review' | 'Reports';

const sections: Section[] = ['Today', 'Practice', 'Words', 'Review', 'Reports', 'Leaderboard'];

const leaderboard = [
  { name: 'Lena', score: 920, minutes: 42 },
  { name: 'Victor', score: 880, minutes: 38 },
  { name: 'Mina', score: 840, minutes: 34 },
  { name: 'Will', score: 680, minutes: 28 },
];

const modes: Record<
  Mode,
  {
    title: string;
    prompt: string;
    hint: string;
    action: string;
  }
> = {
  Speak: {
    title: '今日口语练习',
    prompt: 'Talk about one thing you finished today.',
    hint: '点击波形开始录音，再点击一次结束。',
    action: '完成并获取反馈',
  },
  Repeat: {
    title: '跟读一句高频表达',
    prompt: 'I completely agree with your point, especially on the timeline.',
    hint: '听标准音频后跟读，重点练 agree、especially、timeline 的连贯发音。',
    action: '提交发音评分',
  },
  Word: {
    title: '今日高频词卡',
    prompt: 'progress',
    hint: '掌握意思、发音和场景例句：We made steady progress this week.',
    action: '翻到下一张词卡',
  },
};

const sectionContent: Record<
  Exclude<Section, 'Today'>,
  {
    kicker: string;
    title: string;
    body: string;
    primary: string;
    metric: string;
    detail: string;
  }
> = {
  Practice: {
    kicker: 'AI scene practice',
    title: '场景对话训练',
    body: '选择面试、会议、汇报或客户沟通场景，AI 会扮演对话对象，并根据你的回答继续追问。',
    primary: '开始场景对话',
    metric: '8 个场景',
    detail: '今日推荐：项目进度汇报',
  },
  Words: {
    kicker: '1800 common words',
    title: '高频词卡训练',
    body: '每天学习 10 个常用词，通过听音、跟读、例句和造句，把词汇练到能开口使用。',
    primary: '继续背词',
    metric: '10 / 1800',
    detail: '今日新词还剩 7 个',
  },
  Leaderboard: {
    kicker: 'Public daily ranking',
    title: '每日学习排行榜',
    body: '排行榜按今日学习成果计算，综合学习时长、完成任务、复练次数和发音练习表现。',
    primary: '查看完整排名',
    metric: '第 12 名',
    detail: '680 pts · 28 min',
  },
  Review: {
    kicker: 'Mistake review',
    title: '错句复练',
    body: '系统会自动保存表达错误、发音问题和易错单词。每天复练 3 条，让错误真的被修正。',
    primary: '复练今日错句',
    metric: '3 条',
    detail: 'I very agree... 等待复练',
  },
  Reports: {
    kicker: 'Learning report',
    title: '学习报告',
    body: '查看今日完成情况、发音趋势、词汇进度和高频错误，下次打开时继续从薄弱点开始。',
    primary: '查看今日报告',
    metric: '86 分',
    detail: '发音准确度较昨日 +6',
  },
};

function App() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>('Today');
  const [mode, setMode] = useState<Mode>('Speak');
  const [isRecording, setIsRecording] = useState(false);
  const currentMode = modes[mode];
  const progress = useMemo(() => (isRecording ? 72 : 48), [isRecording]);

  if (!isSignedIn) {
    return <LoginScreen onSignIn={() => setIsSignedIn(true)} />;
  }

  return (
    <main className="app-shell">
      <TopNav
        activeSection={activeSection}
        onChange={setActiveSection}
        onSignOut={() => setIsSignedIn(false)}
      />

      <section className={`workspace ${activeSection === 'Today' ? '' : 'workspace-single'}`} aria-label="学习工作区">
        {activeSection === 'Today' ? (
          <>
            <PracticeCard
              mode={mode}
              currentMode={currentMode}
              isRecording={isRecording}
              progress={progress}
              onModeChange={setMode}
              onToggleRecording={() => setIsRecording((value) => !value)}
            />

            <aside className="support-grid" aria-label="今日学习卡片">
              <InfoCard
                icon={<BookOpen size={20} />}
                label="Words"
                title="progress"
                value="10 / 1800"
                detail="今日还剩 7 个"
                accent="green"
              />
              <InfoCard
                icon={<Volume2 size={20} />}
                label="Pronunciation"
                title="timeline"
                value="86"
                detail="目标分：90"
                accent="blue"
              />
              <InfoCard
                icon={<Repeat2 size={20} />}
                label="Review"
                title="3 mistakes"
                value="复练"
                detail="待完成"
                accent="amber"
              />
              <LeaderboardCard />
            </aside>
          </>
        ) : (
          <SectionCard section={activeSection} />
        )}
      </section>
    </main>
  );
}

function LoginScreen({ onSignIn }: { onSignIn: () => void }) {
  return (
    <main className="login-shell">
      <section className="login-card" aria-label="登录">
        <div className="login-icon">
          <LockKeyhole size={22} />
        </div>
        <h1>今日学左未</h1>
        <label>
          邮箱
          <input type="email" placeholder="you@example.com" defaultValue="learner@example.com" />
        </label>
        <label>
          密码
          <input type="password" placeholder="请输入密码" defaultValue="12345678" />
        </label>
        <button className="primary-button" onClick={onSignIn}>
          登录
          <ArrowUpRight size={18} />
        </button>
        <button className="ghost-button" onClick={onSignIn}>
          体验 Demo
        </button>
      </section>
    </main>
  );
}

function TopNav({
  activeSection,
  onChange,
  onSignOut,
}: {
  activeSection: Section;
  onChange: (section: Section) => void;
  onSignOut: () => void;
}) {
  return (
    <header className="top-nav">
      <nav aria-label="主导航">
        {sections.map((item) => (
          <button
            className={item === activeSection ? 'active' : ''}
            key={item}
            onClick={() => onChange(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </nav>
      <button className="user-chip" onClick={onSignOut} title="返回登录页">
        <UserRound size={18} />
        <span>Will</span>
      </button>
    </header>
  );
}

function PracticeCard({
  mode,
  currentMode,
  isRecording,
  progress,
  onModeChange,
  onToggleRecording,
}: {
  mode: Mode;
  currentMode: (typeof modes)[Mode];
  isRecording: boolean;
  progress: number;
  onModeChange: (mode: Mode) => void;
  onToggleRecording: () => void;
}) {
  return (
    <article className={`practice-card ${isRecording ? 'recording' : ''}`}>
      <div className="card-controls">
        <div className="segmented">
          {(['Speak', 'Repeat', 'Word'] as Mode[]).map((item) => (
            <button
              key={item}
              className={mode === item ? 'selected' : ''}
              onClick={() => onModeChange(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="practice-content">
        <span className="status-pill">
          {isRecording ? 'Recording' : 'Ready'}
        </span>
        <h2>{currentMode.title}</h2>
        <p className="coach-prompt">{currentMode.prompt}</p>
        <p className="coach-hint">{currentMode.hint}</p>

        <button
          className="waveform-button"
          onClick={onToggleRecording}
          type="button"
          aria-label={isRecording ? '停止录音' : '开始录音'}
        >
          <span>{isRecording ? 'Recording' : 'Tap to speak'}</span>
          <div className="waveform" aria-hidden="true">
          {Array.from({ length: 34 }).map((_, index) => (
            <i key={index} style={{ animationDelay: `${index * 45}ms` }} />
          ))}
          </div>
        </button>

        <div className="practice-footer">
          <div className="score-ring" style={{ '--progress': `${progress}%` } as React.CSSProperties}>
            <span>{progress}</span>
          </div>
          <button className="primary-button" type="button">
            {mode === 'Repeat' ? <Play size={18} /> : <CheckCircle2 size={18} />}
            {currentMode.action}
          </button>
        </div>
      </div>
    </article>
  );
}

function SectionCard({ section }: { section: Exclude<Section, 'Today'> }) {
  const content = sectionContent[section];

  return (
    <article className="section-card">
      <span className="section-kicker">{content.kicker}</span>
      <h2>{content.title}</h2>
      <p>{content.body}</p>
      <div className="section-metric">
        <strong>{content.metric}</strong>
        <span>{content.detail}</span>
      </div>
      {section === 'Leaderboard' ? <RankingPreview /> : <ActionPreview section={section} />}
      <button className="primary-button" type="button">
        <CheckCircle2 size={18} />
        {content.primary}
      </button>
    </article>
  );
}

function ActionPreview({ section }: { section: Exclude<Section, 'Today' | 'Leaderboard'> }) {
  const rows = {
    Practice: ['英文面试 · 自我介绍', '工作会议 · 表达不同意见', '客户沟通 · 确认需求'],
    Words: ['progress · steady progress', 'schedule · project schedule', 'confirm · confirm the details'],
    Review: ['I very agree with you.', 'My work is almost finish.', 'Can you explain me this?'],
    Reports: ['口语练习 12 min', '发音评分 86', '高频词完成 10 个'],
  }[section];

  return (
    <div className="preview-list">
      {rows.map((row) => (
        <span key={row}>{row}</span>
      ))}
    </div>
  );
}

function RankingPreview() {
  return (
    <ol className="ranking-preview">
      {leaderboard.map((user, index) => (
        <li key={user.name}>
          <span>{index + 1}</span>
          <strong>{user.name}</strong>
          <small>{user.score} pts</small>
        </li>
      ))}
    </ol>
  );
}

function InfoCard({
  icon,
  label,
  title,
  value,
  detail,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  value: string;
  detail: string;
  accent: 'green' | 'blue' | 'amber';
}) {
  return (
    <article className={`info-card ${accent}`}>
      <div className="card-icon">{icon}</div>
      <span>{label}</span>
      <strong>{title}</strong>
      <div className="info-bottom">
        <b>{value}</b>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function LeaderboardCard() {
  return (
    <article className="leaderboard-card" id="Leaderboard">
      <div className="leaderboard-head">
        <div className="card-icon amber">
          <Trophy size={20} />
        </div>
        <div>
          <span>Daily leaderboard</span>
          <strong>全体用户可见</strong>
        </div>
        <Flame size={18} className="flame" />
      </div>
      <div className="your-rank">
        <LineChart size={18} />
        <span>你今日第 12 名</span>
        <b>680 pts · 28 min</b>
      </div>
      <ol>
        {leaderboard.slice(0, 3).map((user, index) => (
          <li key={user.name}>
            <span>{index + 1}</span>
            <strong>{user.name}</strong>
            <small>
              {user.score} pts · {user.minutes} min
            </small>
          </li>
        ))}
      </ol>
    </article>
  );
}

export default App;
