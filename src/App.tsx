import {
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  Flame,
  Headphones,
  LineChart,
  LockKeyhole,
  MessageCircle,
  Mic2,
  PenLine,
  Play,
  Repeat2,
  Sparkles,
  Trophy,
  UserRound,
  Volume2,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';

type Mode = 'Speak' | 'Repeat' | 'Word';
type Section = 'Today' | 'Practice' | 'Words' | 'Leaderboard' | 'Review' | 'Reports';
type ApiUser = {
  id: string;
  displayName: string;
  email: string;
};

type LoginForm = {
  email: string;
  password: string;
};
type AuthMode = 'login' | 'register';
type RegisterForm = LoginForm & {
  displayName: string;
  confirmPassword: string;
};

const sections: Section[] = ['Today', 'Practice', 'Words', 'Review', 'Reports', 'Leaderboard'];
const sessionUserKey = 'jinri-xuezuowei:user';
const masteredWordsKey = 'jinri-xuezuowei:mastered-words';
const completedReviewKey = 'jinri-xuezuowei:completed-review-items';
const demoCredentials: LoginForm = {
  email: 'learner@example.com',
  password: '12345678',
};
const emptyRegisterForm: RegisterForm = {
  displayName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const leaderboard = [
  { name: 'Lena', score: 920, minutes: 42 },
  { name: 'Victor', score: 880, minutes: 38 },
  { name: 'Mina', score: 840, minutes: 34 },
  { name: 'Will', score: 680, minutes: 28 },
];

const practiceScenes = [
  {
    id: 'interview',
    title: '英文面试',
    tag: 'Interview',
    goal: '用 90 秒讲清楚你的经验和优势',
    prompt: 'Tell me about a project where you solved a difficult problem.',
    sample: 'In my last project, I found a data issue, aligned the team, and fixed the report before the deadline.',
    followUp: 'What did you personally do to move the project forward?',
    feedback: '回答时可以补充具体动作，比如 found、aligned、fixed，让贡献更清楚。',
    focus: ['自我介绍', 'STAR 回答', '追问应对'],
    minutes: 8,
  },
  {
    id: 'meeting',
    title: '工作会议',
    tag: 'Meeting',
    goal: '自然表达同意、保留意见和下一步计划',
    prompt: 'What risks should we consider before we commit to this timeline?',
    sample: 'I agree with the direction, but I think we should confirm the timeline before we commit.',
    followUp: 'Which risk would you raise first in the meeting?',
    feedback: '可以用 I agree..., but... 来表达保留意见，语气自然且不生硬。',
    focus: ['表达观点', '确认责任', '会议收尾'],
    minutes: 7,
  },
  {
    id: 'client',
    title: '客户沟通',
    tag: 'Client',
    goal: '确认需求并用礼貌语气推进决定',
    prompt: 'Could you clarify what outcome you expect from the first version?',
    sample: 'Could you clarify the most important outcome, so we can focus the first version on that goal?',
    followUp: 'How would you politely explain a limitation to the client?',
    feedback: '客户沟通里先确认 outcome，再说明 next step，会显得更专业。',
    focus: ['确认需求', '解释限制', '推进下一步'],
    minutes: 9,
  },
  {
    id: 'progress',
    title: '项目进度汇报',
    tag: 'Update',
    goal: '用简洁结构汇报进展、风险和需要的支持',
    prompt: 'Give me a short update on progress, blockers, and next steps.',
    sample: 'We made steady progress this week. The main blocker is the review timeline, and next I need support from design.',
    followUp: 'What support do you need to finish the next step?',
    feedback: '进度汇报可以固定成 progress、blocker、next step 三段，表达会更稳。',
    focus: ['进展汇报', '风险说明', '请求支持'],
    minutes: 6,
  },
];

const wordCards = [
  {
    word: 'progress',
    phonetic: '/ˈprɑːɡres/',
    meaning: '进展，进步',
    phrase: 'steady progress',
    example: 'We made steady progress this week.',
    task: '用 progress 说一句今天的工作进展。',
    status: '已掌握',
  },
  {
    word: 'schedule',
    phonetic: '/ˈskedʒuːl/',
    meaning: '日程，计划表',
    phrase: 'project schedule',
    example: 'The project schedule is tight but realistic.',
    task: '用 schedule 说明一个截止时间。',
    status: '跟读中',
  },
  {
    word: 'confirm',
    phonetic: '/kənˈfɜːrm/',
    meaning: '确认',
    phrase: 'confirm the details',
    example: 'Could you confirm the details before Friday?',
    task: '用 confirm 向同事确认一个信息。',
    status: '待造句',
  },
  {
    word: 'improve',
    phonetic: '/ɪmˈpruːv/',
    meaning: '改善，提高',
    phrase: 'improve quickly',
    example: 'Your pronunciation will improve with daily practice.',
    task: '用 improve 说一个学习目标。',
    status: '新词',
  },
  {
    word: 'decision',
    phonetic: '/dɪˈsɪʒn/',
    meaning: '决定',
    phrase: 'make a decision',
    example: 'We need to make a decision today.',
    task: '用 decision 表达一个团队决定。',
    status: '新词',
  },
  {
    word: 'priority',
    phonetic: '/praɪˈɔːrəti/',
    meaning: '优先事项',
    phrase: 'top priority',
    example: 'Customer feedback is our top priority.',
    task: '用 priority 说出今天最重要的事。',
    status: '新词',
  },
  {
    word: 'prepare',
    phonetic: '/prɪˈper/',
    meaning: '准备',
    phrase: 'prepare for a meeting',
    example: "I need to prepare for tomorrow morning's meeting.",
    task: '用 prepare 说一个会前动作。',
    status: '新词',
  },
  {
    word: 'support',
    phonetic: '/səˈpɔːrt/',
    meaning: '支持',
    phrase: 'need your support',
    example: 'I need your support to finish this on time.',
    task: '用 support 礼貌请求帮助。',
    status: '新词',
  },
  {
    word: 'deliver',
    phonetic: '/dɪˈlɪvər/',
    meaning: '交付，完成',
    phrase: 'deliver results',
    example: 'Our team can deliver results by next Monday.',
    task: '用 deliver 承诺一个结果。',
    status: '新词',
  },
  {
    word: 'explain',
    phonetic: '/ɪkˈspleɪn/',
    meaning: '解释',
    phrase: 'explain clearly',
    example: 'Could you explain the main risk clearly?',
    task: '用 explain 请求对方说明原因。',
    status: '新词',
  },
];

const wordScenarioLines: Record<string, string[]> = {
  progress: [
    'We made steady progress on the report this week.',
    'The team shared progress updates before the meeting.',
    'I can see real progress in your pronunciation.',
    'Let us track progress every Friday afternoon.',
  ],
  schedule: [
    'The project schedule is tight but realistic.',
    'Can we adjust the schedule for the client call?',
    'I checked my schedule before confirming the meeting.',
    'Please send me the final schedule tonight.',
  ],
  confirm: [
    'Could you confirm the meeting time for tomorrow?',
    'I want to confirm the details before we start.',
    'Please confirm whether the client approved the plan.',
    'She confirmed the delivery date in the email.',
  ],
  improve: [
    'I want to improve my speaking confidence this month.',
    'Daily practice will improve your pronunciation.',
    'We improved the workflow after the team review.',
    'This feedback helps me improve my next answer.',
  ],
  decision: [
    'We need to make a decision before lunch.',
    'The manager explained the decision to the team.',
    'This decision will affect our project schedule.',
    'I support the decision because it saves time.',
  ],
  priority: [
    'Customer feedback is our top priority this week.',
    'My first priority today is finishing the proposal.',
    'Let us agree on the priority before we divide the work.',
    'Quality should be a priority, not an afterthought.',
  ],
  prepare: [
    'I need to prepare for tomorrow morning\'s meeting.',
    'Please prepare three questions for the interview.',
    'We prepared a short update for the client.',
    'Good preparation makes the conversation smoother.',
  ],
  support: [
    'I need your support to finish this on time.',
    'The team offered support during the busy week.',
    'Can you support me during the client presentation?',
    'Strong support helped her speak more confidently.',
  ],
  deliver: [
    'Our team can deliver results by next Monday.',
    'We promised to deliver the first version this week.',
    'Clear communication helps us deliver better work.',
    'He delivered the update in a calm and simple way.',
  ],
  explain: [
    'Could you explain the main risk clearly?',
    'I will explain the new process during the meeting.',
    'She explained the problem with a simple example.',
    'Please explain why the schedule changed.',
  ],
};

const reviewItems = [
  {
    id: 'agree',
    type: 'Expression',
    wrong: 'I very agree with you.',
    correction: 'I completely agree with you.',
    reason: 'Agree is a verb, so use completely, totally, or strongly before it instead of very.',
    drill: 'I completely agree with your point about the timeline.',
    focus: ['completely agree', 'your point', 'timeline'],
  },
  {
    id: 'finish',
    type: 'Grammar',
    wrong: 'My work is almost finish.',
    correction: 'My work is almost finished.',
    reason: 'Use finished as an adjective after is when you describe the state of the work.',
    drill: 'The report is almost finished, and I will send it this afternoon.',
    focus: ['almost finished', 'send it', 'this afternoon'],
  },
  {
    id: 'explain',
    type: 'Structure',
    wrong: 'Can you explain me this?',
    correction: 'Can you explain this to me?',
    reason: 'Explain takes the thing first, then to me when you name the listener.',
    drill: 'Could you explain this decision to me before the meeting?',
    focus: ['explain this', 'to me', 'before the meeting'],
  },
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
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(() => readStoredUser());
  const [activeSection, setActiveSection] = useState<Section>('Today');
  const [mode, setMode] = useState<Mode>('Speak');
  const [isRecording, setIsRecording] = useState(false);
  const currentMode = modes[mode];
  const progress = useMemo(() => (isRecording ? 72 : 48), [isRecording]);

  function handleSignIn(user: ApiUser) {
    setCurrentUser(user);
    sessionStorage.setItem(sessionUserKey, JSON.stringify(user));
  }

  function handleSignOut() {
    setCurrentUser(null);
    setActiveSection('Today');
    setIsRecording(false);
    sessionStorage.removeItem(sessionUserKey);
  }

  if (!currentUser) {
    return <LoginScreen onSignIn={handleSignIn} />;
  }

  return (
    <main className="app-shell">
      <TopNav
        activeSection={activeSection}
        onChange={setActiveSection}
        user={currentUser}
        onSignOut={handleSignOut}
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

function readStoredUser() {
  try {
    const rawUser = sessionStorage.getItem(sessionUserKey);
    if (!rawUser) return null;

    const user = JSON.parse(rawUser) as Partial<ApiUser>;
    if (!user.id || !user.email || !user.displayName) return null;
    return user as ApiUser;
  } catch {
    sessionStorage.removeItem(sessionUserKey);
    return null;
  }
}

async function demoLogin() {
  const response = await fetch('/api/demo-login', { method: 'POST' });

  if (!response.ok) {
    throw new Error('Demo 登录服务暂时不可用，请先启动 npm run dev:api。');
  }

  const data = (await response.json()) as { user?: ApiUser };
  if (!data.user) {
    throw new Error('登录返回缺少用户信息。');
  }

  return data.user;
}

async function loginUser(form: LoginForm) {
  const response = await fetch('/api/login', {
    body: JSON.stringify({ email: form.email }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
  const data = (await response.json()) as { user?: ApiUser; error?: string };

  if (!response.ok || !data.user) {
    throw new Error(data.error ?? '登录失败，请稍后再试。');
  }

  return data.user;
}

async function registerUser(form: RegisterForm) {
  const response = await fetch('/api/register', {
    body: JSON.stringify({
      displayName: form.displayName,
      email: form.email,
    }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
  const data = (await response.json()) as { user?: ApiUser; error?: string };

  if (!response.ok || !data.user) {
    throw new Error(data.error ?? '注册失败，请稍后再试。');
  }

  return data.user;
}

function validateLoginForm(form: LoginForm) {
  if (!form.email.trim()) return '请输入邮箱。';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return '请输入有效的邮箱地址。';
  if (!form.password) return '请输入密码。';
  return null;
}

function validateRegisterForm(form: RegisterForm) {
  if (!form.displayName.trim()) return '请输入昵称。';
  const loginError = validateLoginForm(form);
  if (loginError) return loginError;
  if (form.password.length < 6) return '密码至少需要 6 位。';
  if (form.password !== form.confirmPassword) return '两次输入的密码不一致。';
  return null;
}

function LoginScreen({ onSignIn }: { onSignIn: (user: ApiUser) => void }) {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loginForm, setLoginForm] = useState<LoginForm>(demoCredentials);
  const [registerForm, setRegisterForm] = useState<RegisterForm>(emptyRegisterForm);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = authMode === 'login'
      ? validateLoginForm(loginForm)
      : validateRegisterForm(registerForm);

    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const user = authMode === 'login' ? await loginUser(loginForm) : await registerUser(registerForm);
      onSignIn(user);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '操作失败，请稍后再试。');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setIsSubmitting(true);
    setError('');

    try {
      const user = await demoLogin();
      onSignIn(user);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : '登录失败，请稍后再试。');
    } finally {
      setIsSubmitting(false);
    }
  }

  function switchMode(nextMode: AuthMode) {
    setAuthMode(nextMode);
    setError('');
  }

  const isLogin = authMode === 'login';

  return (
    <main className="login-shell">
      <form className="login-card" aria-label={isLogin ? '登录' : '注册'} onSubmit={handleSubmit}>
        <div className="login-icon">
          <LockKeyhole size={22} />
        </div>
        <h1>今日学左未</h1>
        <div className="auth-tabs" aria-label="登录注册切换">
          <button className={isLogin ? 'selected' : ''} onClick={() => switchMode('login')} type="button">
            登录
          </button>
          <button className={!isLogin ? 'selected' : ''} onClick={() => switchMode('register')} type="button">
            注册
          </button>
        </div>
        {!isLogin ? (
          <label>
            昵称
            <input
              autoComplete="name"
              onChange={(event) => setRegisterForm((value) => ({ ...value, displayName: event.target.value }))}
              placeholder="Will"
              type="text"
              value={registerForm.displayName}
            />
          </label>
        ) : null}
        <label>
          邮箱
          <input
            autoComplete="email"
            onChange={(event) => {
              const email = event.target.value;
              if (isLogin) {
                setLoginForm((value) => ({ ...value, email }));
              } else {
                setRegisterForm((value) => ({ ...value, email }));
              }
            }}
            placeholder="you@example.com"
            type="email"
            value={isLogin ? loginForm.email : registerForm.email}
          />
        </label>
        <label>
          密码
          <input
            autoComplete="current-password"
            onChange={(event) => {
              const password = event.target.value;
              if (isLogin) {
                setLoginForm((value) => ({ ...value, password }));
              } else {
                setRegisterForm((value) => ({ ...value, password }));
              }
            }}
            placeholder="请输入密码"
            type="password"
            value={isLogin ? loginForm.password : registerForm.password}
          />
        </label>
        {!isLogin ? (
          <label>
            确认密码
            <input
              autoComplete="new-password"
              onChange={(event) => setRegisterForm((value) => ({ ...value, confirmPassword: event.target.value }))}
              placeholder="请再次输入密码"
              type="password"
              value={registerForm.confirmPassword}
            />
          </label>
        ) : null}
        {error ? <p className="login-error" role="alert">{error}</p> : null}
        <button className="primary-button" disabled={isSubmitting} type="submit">
          {isSubmitting ? (isLogin ? '登录中' : '注册中') : (isLogin ? '登录' : '注册并进入')}
          <ArrowUpRight size={18} />
        </button>
        {isLogin ? (
          <button className="ghost-button" disabled={isSubmitting} onClick={handleDemoLogin} type="button">
            体验 Demo
          </button>
        ) : null}
      </form>
    </main>
  );
}

function TopNav({
  activeSection,
  onChange,
  user,
  onSignOut,
}: {
  activeSection: Section;
  onChange: (section: Section) => void;
  user: ApiUser;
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
        <span>{user.displayName}</span>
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

  if (section === 'Practice') {
    return <PracticeModule />;
  }

  if (section === 'Words') {
    return <WordsModule />;
  }

  if (section === 'Review') {
    return <ReviewModule />;
  }

  if (section === 'Reports') {
    return <ReportsModule />;
  }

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

function ReportsModule() {
  const completionItems = [
    { label: 'Speaking', value: '12 min', detail: '2 rounds' },
    { label: 'Words', value: '10', detail: '7 new words' },
    { label: 'Review', value: '3', detail: 'mistakes fixed' },
  ];
  const pronunciationTrend = [
    { day: 'Mon', score: 78 },
    { day: 'Tue', score: 81 },
    { day: 'Wed', score: 80 },
    { day: 'Thu', score: 84 },
    { day: 'Today', score: 86 },
  ];
  const errorItems = [
    {
      issue: 'I very agree with you.',
      fix: 'I completely agree with you.',
      tag: 'word order',
    },
    {
      issue: 'Can you explain me this?',
      fix: 'Can you explain this to me?',
      tag: 'pattern',
    },
    {
      issue: 'The schedule is more tight.',
      fix: 'The schedule is tighter.',
      tag: 'comparison',
    },
  ];

  return (
    <article className="reports-module">
      <div className="reports-module-copy">
        <span className="section-kicker">Learning report</span>
        <h2>Reports</h2>
        <p>把今天的开口练习、发音趋势、词汇进度和高频错误收成一页，下一次打开就知道从哪里继续。</p>
      </div>

      <div className="reports-layout">
        <section className="report-score-panel" aria-label="今日学习总览">
          <div className="report-score-head">
            <div>
              <span className="scenario-label">Today score</span>
              <h3>86</h3>
            </div>
            <div className="scenario-time">
              <LineChart size={17} />
              +6 vs yesterday
            </div>
          </div>

          <div className="report-summary">
            <Sparkles size={18} />
            <span>今天的发音稳定性更好，继续把回答控制在 3-5 句，会更容易形成可复用表达。</span>
          </div>

          <div className="report-completion-grid" aria-label="今日完成情况">
            {completionItems.map((item) => (
              <div className="report-completion-item" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <small>{item.detail}</small>
              </div>
            ))}
          </div>

          <div className="report-trend" aria-label="发音趋势">
            <div className="report-section-title">
              <span>Pronunciation trend</span>
              <strong>steady climb</strong>
            </div>
            <div className="trend-bars">
              {pronunciationTrend.map((item) => (
                <div className="trend-bar" key={item.day}>
                  <i style={{ height: `${item.score}%` }} />
                  <span>{item.day}</span>
                  <small>{item.score}</small>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="report-insights" aria-label="报告洞察">
          <div className="vocab-progress">
            <div className="score-ring" style={{ '--progress': '56%' } as React.CSSProperties}>
              <span>56</span>
            </div>
            <div>
              <span>Vocabulary progress</span>
              <strong>112 / 1800</strong>
              <small>本周重点：confirm, priority, deliver</small>
            </div>
          </div>

          <div className="error-review-list">
            <div className="report-section-title">
              <span>High-frequency errors</span>
              <strong>3 to review</strong>
            </div>
            {errorItems.map((item) => (
              <div className="error-review-item" key={item.issue}>
                <span>{item.tag}</span>
                <p>{item.issue}</p>
                <strong>{item.fix}</strong>
              </div>
            ))}
          </div>

          <div className="next-step-panel">
            <span>Next step</span>
            <strong>明天先复练 comparison，再进入项目进度汇报场景。</strong>
            <button className="primary-button" type="button">
              <CheckCircle2 size={18} />
              开始下一次练习
            </button>
          </div>
        </aside>
      </div>
    </article>
  );
}

function WordsModule() {
  const [activeWordIndex, setActiveWordIndex] = useState(0);
  const [masteredWords, setMasteredWords] = useState(
    () => readMasteredWords(),
  );
  const [activeScenarioIndex, setActiveScenarioIndex] = useState(0);
  const [sentenceDraft, setSentenceDraft] = useState('');
  const activeWord = wordCards[activeWordIndex];
  const activeWordScenarios = wordScenarioLines[activeWord.word] ?? [];
  const activeScenario = activeWordScenarios[activeScenarioIndex] ?? activeWord.example;
  const isMastered = masteredWords.has(activeWord.word);
  const learnedCount = masteredWords.size;
  const completion = Math.round((learnedCount / wordCards.length) * 100);
  const draftWordIncluded = sentenceDraft.toLowerCase().includes(activeWord.word.toLowerCase());

  useEffect(() => {
    localStorage.setItem(masteredWordsKey, JSON.stringify(Array.from(masteredWords)));
  }, [masteredWords]);

  useEffect(() => {
    setActiveScenarioIndex(0);
    setSentenceDraft('');
  }, [activeWord.word]);

  function goToWord(direction: -1 | 1) {
    setActiveWordIndex((index) => (index + direction + wordCards.length) % wordCards.length);
  }

  function goToNextUnmasteredWord() {
    const nextIndex = wordCards.findIndex((word, index) => index > activeWordIndex && !masteredWords.has(word.word));
    if (nextIndex >= 0) {
      setActiveWordIndex(nextIndex);
      return;
    }

    const firstUnmasteredIndex = wordCards.findIndex((word) => !masteredWords.has(word.word));
    if (firstUnmasteredIndex >= 0) {
      setActiveWordIndex(firstUnmasteredIndex);
    }
  }

  function toggleMastered() {
    setMasteredWords((currentWords) => {
      const nextWords = new Set(currentWords);
      if (nextWords.has(activeWord.word)) {
        nextWords.delete(activeWord.word);
      } else {
        nextWords.add(activeWord.word);
      }
      return nextWords;
    });
  }

  function speakText(text: string) {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.88;
    window.speechSynthesis.speak(utterance);
  }

  function readMasteredWords() {
    try {
      const storedValue = localStorage.getItem(masteredWordsKey);
      if (!storedValue) {
        return new Set(wordCards.filter((word) => word.status === '已掌握').map((word) => word.word));
      }

      const parsedValue = JSON.parse(storedValue);
      if (!Array.isArray(parsedValue)) {
        return new Set<string>();
      }

      return new Set(parsedValue.filter((word): word is string => wordCards.some((item) => item.word === word)));
    } catch {
      return new Set(wordCards.filter((word) => word.status === '已掌握').map((word) => word.word));
    }
  }

  return (
    <article className="words-module">
      <div className="words-module-copy">
        <span className="section-kicker">1800 common words</span>
        <h2>高频词卡训练</h2>
        <p>每天 10 个新词，按听音、跟读、例句、造句的节奏，把常用词练成能开口使用的表达。</p>
      </div>

      <div className="words-layout">
        <section className="word-stage" aria-label="当前词卡">
          <div className="word-stage-top">
            <button className="icon-button" onClick={() => goToWord(-1)} type="button" aria-label="上一个单词">
              <ChevronLeft size={20} />
            </button>
            <div className="word-counter">
              <span>Today</span>
              <strong>{activeWordIndex + 1} / {wordCards.length}</strong>
            </div>
            <button className="icon-button" onClick={() => goToWord(1)} type="button" aria-label="下一个单词">
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="word-focus">
            <button
              className={isMastered ? 'mastered-toggle active' : 'mastered-toggle'}
              onClick={toggleMastered}
              type="button"
              aria-pressed={isMastered}
            >
              <CheckCircle2 size={18} />
              {isMastered ? '已掌握' : '标记掌握'}
            </button>
            <h3>{activeWord.word}</h3>
            <div className="word-pronunciation">
              <p>{activeWord.phonetic}</p>
              <button onClick={() => speakText(activeWord.word)} type="button">
                <Volume2 size={17} />
                朗诵单词
              </button>
            </div>
            <strong>{activeWord.meaning}</strong>
          </div>

          <div className="word-example">
            <span>{activeWord.phrase}</span>
            <p>{activeWord.example}</p>
            <button onClick={() => speakText(activeWord.example)} type="button">
              <Volume2 size={17} />
              朗诵例句
            </button>
          </div>

          <div className="word-scenes">
            <div className="word-scenes-head">
              <span>场景语句</span>
              <button onClick={() => speakText(activeScenario)} type="button">
                <Headphones size={17} />
                朗诵当前
              </button>
            </div>
            <ol>
              {activeWordScenarios.map((line, index) => (
                <li key={line}>
                  <button
                    className={index === activeScenarioIndex ? 'active' : ''}
                    onClick={() => {
                      setActiveScenarioIndex(index);
                      speakText(line);
                    }}
                    type="button"
                  >
                    {line}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="sentence-lab">
            <label htmlFor="sentence-practice">造句练习</label>
            <div className="sentence-input-row">
              <input
                id="sentence-practice"
                onChange={(event) => setSentenceDraft(event.target.value)}
                placeholder={`Try: ${activeScenario}`}
                value={sentenceDraft}
              />
              <button
                className="ghost-button"
                onClick={() => speakText(sentenceDraft || activeScenario)}
                type="button"
              >
                <Volume2 size={18} />
                朗读
              </button>
            </div>
            <small className={sentenceDraft && draftWordIncluded ? 'ready' : ''}>
              {sentenceDraft
                ? (draftWordIncluded ? `已包含 ${activeWord.word}，可以跟读提交。` : `试着把 ${activeWord.word} 放进句子里。`)
                : '先模仿上面的场景语句，再替换成自己的工作内容。'}
            </small>
          </div>

          <div className="word-actions">
            <button className="ghost-button" onClick={() => speakText(activeWord.word)} type="button">
              <Headphones size={18} />
              听音
            </button>
            <button className="ghost-button" onClick={() => speakText(activeWord.example)} type="button">
              <Mic2 size={18} />
              跟读
            </button>
            <button className="primary-button" type="button">
              <PenLine size={18} />
              造句
            </button>
          </div>
        </section>

        <aside className="word-side" aria-label="今日单词进度">
          <div className="word-progress">
            <div className="score-ring" style={{ '--progress': `${completion}%` } as React.CSSProperties}>
              <span>{completion}</span>
            </div>
            <div>
              <span>今日进度</span>
              <strong>{learnedCount} / {wordCards.length}</strong>
              <small>1800 高频词 · 每日 10 个</small>
            </div>
          </div>

          <div className="word-task">
            <span>Speaking task</span>
            <p>{activeWord.task}</p>
            <button className="ghost-button" onClick={goToNextUnmasteredWord} type="button">
              <ChevronRight size={18} />
              下一个未掌握
            </button>
          </div>

          <div className="word-list" aria-label="今日词表">
            {wordCards.map((item, index) => (
              // Keep mastered state visible in the daily list without adding another panel.
              <button
                key={item.word}
                className={`${index === activeWordIndex ? 'active' : ''} ${masteredWords.has(item.word) ? 'mastered' : ''}`}
                onClick={() => setActiveWordIndex(index)}
                type="button"
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{item.word}</strong>
                <small>{masteredWords.has(item.word) ? '已掌握' : item.status}</small>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </article>
  );
}

function ReviewModule() {
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const [completedReviews, setCompletedReviews] = useState(() => readCompletedReviewItems());
  const [draft, setDraft] = useState('');
  const [isRecordingReview, setIsRecordingReview] = useState(false);
  const activeReview = reviewItems[activeReviewIndex];
  const isCompleted = completedReviews.has(activeReview.id);
  const completedCount = completedReviews.size;
  const completion = Math.round((completedCount / reviewItems.length) * 100);
  const isCorrectionMatched = draft.trim().toLowerCase() === activeReview.correction.toLowerCase();

  useEffect(() => {
    localStorage.setItem(completedReviewKey, JSON.stringify(Array.from(completedReviews)));
  }, [completedReviews]);

  useEffect(() => {
    setDraft('');
    setIsRecordingReview(false);
  }, [activeReview.id]);

  function selectReview(index: number) {
    setActiveReviewIndex(index);
  }

  function toggleCompleted() {
    setCompletedReviews((currentReviews) => {
      const nextReviews = new Set(currentReviews);
      if (nextReviews.has(activeReview.id)) {
        nextReviews.delete(activeReview.id);
      } else {
        nextReviews.add(activeReview.id);
      }
      return nextReviews;
    });
  }

  function goToNextReview() {
    setActiveReviewIndex((index) => (index + 1) % reviewItems.length);
  }

  function speakReviewText(text: string) {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.88;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <article className="review-module">
      <div className="review-module-copy">
        <span className="section-kicker">Mistake review</span>
        <h2>Review</h2>
        <p>每天复练 3 条错句，把表达错误、发音问题和易错结构变成下次能自然说出的句子。</p>
      </div>

      <div className="review-layout">
        <aside className="review-queue" aria-label="今日错句复练列表">
          <div className="review-progress">
            <div className="score-ring" style={{ '--progress': `${completion}%` } as React.CSSProperties}>
              <span>{completion}</span>
            </div>
            <div>
              <span>Today's review</span>
              <strong>{completedCount} / {reviewItems.length}</strong>
              <small>完成后会保存在本地浏览器</small>
            </div>
          </div>

          <div className="review-list">
            {reviewItems.map((item, index) => (
              <button
                className={`${index === activeReviewIndex ? 'active' : ''} ${completedReviews.has(item.id) ? 'completed' : ''}`}
                key={item.id}
                onClick={() => selectReview(index)}
                type="button"
              >
                <span>{item.type}</span>
                <strong>{item.wrong}</strong>
                <small>{completedReviews.has(item.id) ? '已完成' : '待复练'}</small>
              </button>
            ))}
          </div>
        </aside>

        <section className="review-stage" aria-label="当前错句复练">
          <div className="review-stage-head">
            <div>
              <span className="scenario-label">当前错句</span>
              <h3>{activeReview.wrong}</h3>
            </div>
            <button className={isCompleted ? 'mastered-toggle active' : 'mastered-toggle'} onClick={toggleCompleted} type="button">
              <CheckCircle2 size={18} />
              {isCompleted ? '已完成' : '标记完成'}
            </button>
          </div>

          <div className="correction-panel">
            <div>
              <span>推荐表达</span>
              <strong>{activeReview.correction}</strong>
            </div>
            <p>{activeReview.reason}</p>
          </div>

          <div className="review-drill">
            <div className="review-drill-head">
              <span>跟读句</span>
              <button onClick={() => speakReviewText(activeReview.drill)} type="button">
                <Volume2 size={17} />
                朗读
              </button>
            </div>
            <p>{activeReview.drill}</p>
            <div className="focus-strip" aria-label="复练重点">
              {activeReview.focus.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>

          <button
            className={isRecordingReview ? 'review-wave active' : 'review-wave'}
            onClick={() => setIsRecordingReview((value) => !value)}
            type="button"
            aria-label={isRecordingReview ? '停止复练录音' : '开始复练录音'}
          >
            <Mic2 size={18} />
            <span>{isRecordingReview ? 'Recording correction' : 'Tap to repeat correction'}</span>
            <div className="mini-wave" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, index) => (
                <i key={index} style={{ animationDelay: `${index * 55}ms` }} />
              ))}
            </div>
          </button>

          <div className="sentence-lab review-input">
            <label htmlFor="review-correction">写下正确句子</label>
            <div className="sentence-input-row">
              <input
                id="review-correction"
                onChange={(event) => setDraft(event.target.value)}
                placeholder={activeReview.correction}
                value={draft}
              />
              <button className="ghost-button" onClick={() => setDraft(activeReview.correction)} type="button">
                <PenLine size={18} />
                填入
              </button>
            </div>
            <small className={isCorrectionMatched ? 'ready' : ''}>
              {draft ? (isCorrectionMatched ? '表达正确，可以标记完成。' : '再核对一下词序和搭配。') : '先听一遍，再把正确表达写出来。'}
            </small>
          </div>

          <div className="review-actions">
            <button className="ghost-button" onClick={goToNextReview} type="button">
              <ChevronRight size={18} />
              下一条
            </button>
            <button className="primary-button" onClick={toggleCompleted} type="button">
              <CheckCircle2 size={18} />
              {isCompleted ? '取消完成' : '完成复练'}
            </button>
          </div>
        </section>
      </div>
    </article>
  );
}

function readCompletedReviewItems() {
  try {
    const storedValue = localStorage.getItem(completedReviewKey);
    if (!storedValue) {
      return new Set<string>();
    }

    const parsedValue = JSON.parse(storedValue);
    if (!Array.isArray(parsedValue)) {
      return new Set<string>();
    }

    return new Set(parsedValue.filter((item): item is string => reviewItems.some((review) => review.id === item)));
  } catch {
    return new Set<string>();
  }
}

function PracticeModule() {
  const [activeSceneId, setActiveSceneId] = useState('progress');
  const [hasStarted, setHasStarted] = useState(false);
  const [isSceneRecording, setIsSceneRecording] = useState(false);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const activeScene = practiceScenes.find((scene) => scene.id === activeSceneId) ?? practiceScenes[0];
  const answerWordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  function resetPractice(nextSceneId = activeSceneId) {
    setActiveSceneId(nextSceneId);
    setHasStarted(false);
    setIsSceneRecording(false);
    setAnswer('');
    setFeedback('');
  }

  function startPractice() {
    setHasStarted(true);
    setFeedback('');
  }

  function submitAnswer() {
    setHasStarted(true);
    setIsSceneRecording(false);
    setFeedback(activeScene.feedback);
  }

  function useSampleAnswer() {
    setHasStarted(true);
    setIsSceneRecording(false);
    setAnswer(activeScene.sample);
    setFeedback('');
  }

  return (
    <article className="practice-module">
      <div className="practice-module-copy">
        <span className="section-kicker">AI scene practice</span>
        <h2>Practice</h2>
        <p>真实工作场景里的英语开口训练</p>
      </div>

      <div className="practice-layout">
        <div className="scene-rail" aria-label="场景选择">
          {practiceScenes.map((scene) => (
            <button
              key={scene.id}
              className={scene.id === activeScene.id ? 'scene-row active' : 'scene-row'}
              onClick={() => resetPractice(scene.id)}
              type="button"
            >
              <span>{scene.tag}</span>
              <strong>{scene.title}</strong>
              <small>{scene.minutes} min</small>
            </button>
          ))}
        </div>

        <section className="scenario-panel" aria-label="当前练习场景">
          <div className="scenario-head">
            <div>
              <span className="scenario-label">今日推荐</span>
              <h3>{activeScene.title}</h3>
            </div>
            <div className="scenario-time">
              <Clock3 size={17} />
              {activeScene.minutes} min
            </div>
          </div>

          <div className="learning-content">
            <div className="learning-content-head">
              <span>主要学习内容</span>
              <strong>{activeScene.goal}</strong>
            </div>

            <div className="scenario-goal">
              <Sparkles size={18} />
              <span>练习目标：用清晰结构完成一轮英文回答，并能接住 AI 的追问。</span>
            </div>

            <div className="dialogue-preview">
              <div className="ai-line">
                <MessageCircle size={18} />
                <span>{activeScene.prompt}</span>
              </div>
              <div className="learner-line">
                <span>回答要求：先说 3-5 句，包含背景、关键进展和下一步动作。</span>
              </div>
            </div>

            <div className="focus-strip" aria-label="练习重点">
              {activeScene.focus.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>

          <div className={hasStarted ? 'practice-run active' : 'practice-run'}>
            <div className="practice-run-head">
              <div>
                <span>练习进行中</span>
                <strong>{hasStarted ? 'Round 1 · 自由回答' : '准备开始第一轮'}</strong>
              </div>
              <div className={isSceneRecording ? 'recording-chip active' : 'recording-chip'}>
                <Mic2 size={16} />
                {isSceneRecording ? 'Recording' : `${answerWordCount} words`}
              </div>
            </div>

            <textarea
              aria-label="练习回答"
              disabled={!hasStarted}
              onChange={(event) => {
                setAnswer(event.target.value);
                setFeedback('');
              }}
              placeholder="用英文写下或模拟说出你的回答..."
              value={answer}
            />

            {feedback ? (
              <div className="feedback-panel">
                <CheckCircle2 size={18} />
                <div>
                  <strong>即时反馈</strong>
                  <span>{feedback}</span>
                  <small>AI 追问：{activeScene.followUp}</small>
                </div>
              </div>
            ) : null}
          </div>

          <div className="practice-actions">
            <button className="primary-button" onClick={hasStarted ? submitAnswer : startPractice} type="button">
              <Play size={18} />
              {hasStarted ? '提交回答' : '开始场景对话'}
            </button>
            <button
              className={isSceneRecording ? 'ghost-button active' : 'ghost-button'}
              disabled={!hasStarted}
              onClick={() => setIsSceneRecording((value) => !value)}
              type="button"
            >
              <Mic2 size={18} />
              {isSceneRecording ? '停止录音' : '模拟录音'}
            </button>
            <button className="ghost-button" onClick={useSampleAnswer} type="button">
              <Headphones size={18} />
              使用示范
            </button>
            <button className="ghost-button" onClick={() => resetPractice()} type="button">
              <PenLine size={18} />
              重置
            </button>
          </div>
        </section>
      </div>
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
