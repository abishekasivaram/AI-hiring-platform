import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { jobsApi, type Job } from './lib/api';
import { demoQuestions, simulatedFeedback } from './lib/interview';

type Role = 'recruiter' | 'candidate';
type Section = 'overview' | 'jobs' | 'interviews' | 'candidates';
type Answer = { text: string; seconds: number; feedback: string };

const emptyJob = { name: '', desc: '', skills: '' };
const nav: { id: Section; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '▦' },
  { id: 'jobs', label: 'Job openings', icon: '▤' },
  { id: 'interviews', label: 'Interviews', icon: '◷' },
  { id: 'candidates', label: 'Candidates', icon: '♙' },
];

function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [section, setSection] = useState<Section>('overview');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apiState, setApiState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [apiError, setApiError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  const [form, setForm] = useState(emptyJob);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [applied, setApplied] = useState<number[]>([]);
  const [interview, setInterview] = useState(false);
  const [question, setQuestion] = useState(0);
  const [interviewPrompts, setInterviewPrompts] = useState(() => demoQuestions.map((item) => item.prompt));
  const [answer, setAnswer] = useState('');
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [questionStarted, setQuestionStarted] = useState(0);
  const [interviewStarted, setInterviewStarted] = useState(0);
  const [interviewDone, setInterviewDone] = useState(false);

  async function loadJobs() {
    setApiState('loading'); setApiError('');
    try { setJobs(await jobsApi.list()); setApiState('ready'); }
    catch { setApiState('offline'); setApiError('Could not reach the jobs API. Check that FastAPI is running at the configured URL.'); }
  }
  useEffect(() => { void loadJobs(); }, []);

  const visibleJobs = useMemo(() => jobs.filter((job) => {
    const haystack = `${job.name} ${job.desc} ${job.skills}`.toLowerCase();
    return haystack.includes(search.toLowerCase()) && (!skillFilter || job.skills.toLowerCase().includes(skillFilter.toLowerCase()));
  }), [jobs, search, skillFilter]);

  function openJob(job?: Job) {
    setEditing(job ?? null);
    setForm(job ? { name: job.name, desc: job.desc, skills: job.skills } : emptyJob);
    setModal(true);
  }
  async function saveJob(event: FormEvent) {
    event.preventDefault(); setBusy(true); setApiError('');
    try {
      if (editing) await jobsApi.update({ ...editing, ...form }); else await jobsApi.create(form);
      setModal(false); await loadJobs();
    } catch { setApiError('Could not save the job. Please check the API and try again.'); }
    finally { setBusy(false); }
  }
  async function deleteJob(id: number) {
    if (!window.confirm('Delete this job opening?')) return;
    try { await jobsApi.remove(id); await loadJobs(); }
    catch { setApiError('Could not delete the job. Please check the API and try again.'); }
  }
  function startInterview() {
    setInterviewPrompts(demoQuestions.map((item, index) => index === 3 && skillFilter.trim()
      ? `How would you apply ${skillFilter.trim()} in your first few weeks in this role?`
      : item.prompt));
    setInterview(true); setQuestion(0); setAnswers([]); setAnswer('');
    setInterviewStarted(Date.now()); setQuestionStarted(Date.now()); setInterviewDone(false);
  }
  function submitAnswer(event: FormEvent) {
    event.preventDefault();
    const nextAnswers = [...answers, { text: answer.trim(), seconds: Math.max(1, Math.round((Date.now() - questionStarted) / 1000)), feedback: simulatedFeedback(answer) }];
    setAnswers(nextAnswers); setAnswer('');
    if (question + 1 >= Math.min(5, demoQuestions.length)) setInterviewDone(true);
    else { setQuestion(question + 1); setQuestionStarted(Date.now()); }
  }
  const totalSeconds = answers.reduce((sum, item) => sum + item.seconds, 0);
  const fmt = (seconds: number) => `${Math.floor(seconds / 60)}m ${seconds % 60}s`;

  if (!role) return <Welcome onSelect={setRole} />;
  if (role === 'candidate' && interview) return <InterviewPanel question={question} prompts={interviewPrompts} answer={answer} setAnswer={setAnswer} done={interviewDone} answers={answers} submit={submitAnswer} onClose={() => setInterview(false)} onRestart={startInterview} fmt={fmt} total={fmt(interviewDone ? totalSeconds : Math.round((Date.now() - interviewStarted) / 1000))} />;

  return <div className="app-shell min-h-screen bg-stone-50 text-stone-800">
    <aside className="sidebar bg-white">
      <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); setRole(null); }}><span className="brand-mark">n</span><span>nexthire<small>PEOPLE, WELL MATCHED</small></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace"><span className="company-mark">N</span><span>Northstar Labs<small>{role === 'recruiter' ? 'Recruiting team' : 'Candidate portal'}</small></span><span className="chevron">⌄</span></div>
      <div className="nav-label">MENU</div>
      <nav>{(role === 'recruiter' ? nav : nav.filter((item) => ['overview', 'jobs', 'interviews'].includes(item.id))).map((item) => <button className={`nav-item ${section === item.id ? 'active' : ''}`} key={item.id} onClick={() => setSection(item.id)}><span className="nav-icon">{item.icon}</span>{role === 'candidate' && item.id === 'jobs' ? 'Find a role' : item.label}{item.id === 'interviews' && role === 'candidate' && <span className="nav-badge">1</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon">✳</span><strong>Need a hand?</strong><p>Our team is here to help you move forward.</p><button onClick={() => window.alert('Help center is a frontend placeholder.')}>Visit help center <span>↗</span></button></div><div className="profile"><div className="avatar">{role === 'recruiter' ? 'JM' : 'AK'}</div><div><strong>{role === 'recruiter' ? 'Jordan Miller' : 'Alex Kim'}</strong><small>{role === 'recruiter' ? 'Hiring manager' : 'Candidate'}</small></div><button className="more-button" aria-label="More options">···</button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar flex items-center justify-between bg-white"><div className="breadcrumb">Workspace <span>/</span> <strong>{role === 'recruiter' ? 'Recruiter' : 'Candidate'}</strong></div><div className="top-actions"><span className="api-indicator"><i className={apiState === 'ready' ? 'online' : ''} />{apiState === 'ready' ? 'API connected' : apiState === 'loading' ? 'Connecting…' : 'API offline'}</span><button className="icon-button notification" aria-label="Notifications">♧<i /></button><button className="role-switch" onClick={() => { setRole(null); setInterview(false); }}>Switch role</button></div></header>
      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow">{role === 'recruiter' ? 'RECRUITING WORKSPACE' : 'YOUR CAREER SPACE'}</div><h1>{section === 'overview' ? (role === 'recruiter' ? 'Good morning, Jordan' : 'Welcome back, Alex') : section === 'jobs' ? (role === 'recruiter' ? 'Job openings' : 'Find your next role') : section === 'interviews' ? 'Interviews' : 'Candidates'}<span className="heading-spark">✳</span></h1><p>{section === 'overview' ? 'Here’s what’s happening with your hiring pipeline today.' : section === 'jobs' ? 'Explore opportunities and keep your hiring plan moving.' : 'A clear view of every conversation, from scheduled to complete.'}</p></div>{role === 'recruiter' && section !== 'interviews' && section !== 'candidates' && <button className="button button-primary" onClick={() => openJob()}><span>＋</span> Create a job</button>}</div>
        {apiError && <div className="alert"><span>!</span>{apiError}<button onClick={() => void loadJobs()}>Retry</button></div>}
        {section === 'overview' && <Overview role={role} jobs={jobs} applied={applied.length} openJobs={() => setSection('jobs')} openInterviews={() => setSection('interviews')} />}
        {section === 'jobs' && <Jobs role={role} jobs={visibleJobs} search={search} setSearch={setSearch} skillFilter={skillFilter} setSkillFilter={setSkillFilter} applied={applied} apply={(id) => setApplied((old) => old.includes(id) ? old : [...old, id])} openJob={openJob} deleteJob={deleteJob} />}
        {section === 'interviews' && (role === 'recruiter' ? <RecruiterInterviews /> : <CandidateInterviews applied={applied.length} startInterview={startInterview} />)}
        {section === 'candidates' && <PendingPanel title="Candidate review" description="Candidate profiles, interview transcripts, completion time, and suitability summaries will appear here when the backend supports applications and interviews." />}
        <footer className="page-footer"><span>© 2025 Nexthire</span><span><i /> Hiring, with a human touch</span><span>Frontend preview · AI features are simulated</span></footer>
      </div>
    </main>
    {modal && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(false); }}><form className="job-modal" onSubmit={saveJob}><div className="modal-top"><div><span className="eyebrow">JOB DETAILS</span><h2>{editing ? 'Edit opening' : 'Create a job'}</h2></div><button type="button" className="close-button" onClick={() => setModal(false)}>×</button></div><label>Role title<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Product designer" /></label><label>Job description<textarea required rows={4} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} placeholder="What will this person work on?" /></label><label>Skills needed<input required value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, research, communication" /></label><p className="modal-note">This saves to the connected jobs API.</p><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setModal(false)}>Cancel</button><button disabled={busy} className="button button-primary">{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish opening'}</button></div></form></div>}
  </div>;
}

function Welcome({ onSelect }: { onSelect: (role: Role) => void }) {
  return <main className="welcome"><div className="welcome-nav"><a className="brand" href="#home"><span className="brand-mark">n</span><span>nexthire<small>PEOPLE, WELL MATCHED</small></span></a><span className="welcome-tag">A thoughtful way to find your next fit</span></div><section className="welcome-hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> YOUR NEXT CHAPTER STARTS HERE</div><h1>Better work begins<br />with <em>the right fit.</em></h1><p>One considered place for people building teams and people ready to grow. Find the right conversation, at the right time.</p><div className="hero-stats"><span><b>01</b> Find your place</span><span><b>02</b> Meet with purpose</span><span><b>03</b> Move forward</span></div></div><div className="welcome-art" aria-label="Abstract illustration of a hiring journey"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-glow" /><div className="art-card art-card-main"><div className="art-card-header"><span className="tiny-logo">n</span><span>YOUR NEXT MOVE</span><span className="art-dots">···</span></div><div className="art-card-title">Make room<br />for what’s next.</div><div className="art-line" /><div className="art-pill"><i /> New possibilities ahead</div><div className="art-abstract"><span /><span /><span /></div></div><div className="art-float float-a"><span>✳</span> Skills meet opportunity</div><div className="art-float float-b"><span className="float-check">✓</span> A better fit is possible</div><span className="art-star star-a">✳</span><span className="art-star star-b">✴</span></div></section><section className="role-section"><div className="role-intro"><div><span className="eyebrow">LET’S GET YOU STARTED</span><h2>How are you joining us?</h2></div><p>Choose the space that feels like yours.<br />You can switch roles anytime.</p></div><div className="role-cards"><button className="role-card" onClick={() => onSelect('recruiter')}><span className="role-icon recruiter-icon">↗</span><span className="role-card-text"><strong>I’m a recruiter</strong><small>Build your team with thoughtful hiring tools.</small></span><span className="role-arrow">↗</span><span className="role-corner">01 / TEAM</span></button><button className="role-card candidate-card" onClick={() => onSelect('candidate')}><span className="role-icon candidate-icon">⌁</span><span className="role-card-text"><strong>I’m a candidate</strong><small>Find work that fits your skills and ambitions.</small></span><span className="role-arrow">↗</span><span className="role-corner">02 / TALENT</span></button></div><div className="welcome-foot"><span>Thoughtful by design. Human at heart.</span><span>Role selection is a frontend preview · No account required</span></div></section></main>;
}

function Overview({ role, jobs, applied, openJobs, openInterviews }: { role: Role; jobs: Job[]; applied: number; openJobs: () => void; openInterviews: () => void }) {
  const metrics = role === 'recruiter' ? [{ n: String(jobs.length), label: 'Open positions', change: 'Connected to jobs API', c: 'lavender' }, { n: '—', label: 'Active candidates', change: 'Applications API pending', c: 'peach' }, { n: '—', label: 'Interviews completed', change: 'Interview data pending', c: 'mint' }, { n: '—', label: 'Avg. time to hire', change: 'Analytics pending', c: 'blue' }] : [{ n: String(jobs.length), label: 'Open positions', change: 'Updated from jobs API', c: 'lavender' }, { n: String(applied), label: 'Your applications', change: 'Saved in this session', c: 'peach' }, { n: '—', label: 'Upcoming interviews', change: 'Schedule API pending', c: 'mint' }, { n: '—', label: 'Profile completion', change: 'Resume analysis simulated', c: 'blue' }];
  return <><div className="metric-grid">{metrics.map((m, i) => <div className={`metric-card ${m.c}`} key={m.label}><div className="metric-top"><span>{m.label}</span><span className="metric-icon">{['↗', '◈', '◷', '✳'][i]}</span></div><strong>{m.n}</strong><small>{m.change}</small></div>)}</div><div className="dashboard-grid"><section className="panel openings-panel"><div className="panel-heading"><div><span className="eyebrow">{role === 'recruiter' ? 'CURRENT OPPORTUNITIES' : 'PICK UP WHERE YOU LEFT OFF'}</span><h2>{role === 'recruiter' ? 'Your open roles' : 'Roles to explore'}</h2></div><button className="text-link" onClick={openJobs}>View all <span>↗</span></button></div>{jobs.length ? jobs.slice(0, 3).map((job, index) => <JobRow key={job.id} job={job} index={index} />) : <div className="empty-state"><span>▤</span><strong>No live openings yet</strong><p>When jobs are added through the API, they’ll show here.</p><button className="text-link" onClick={openJobs}>See job openings ↗</button></div>}</section><section className="panel journey-panel"><div className="panel-heading"><div><span className="eyebrow">A LITTLE MOMENTUM</span><h2>{role === 'recruiter' ? 'Hiring at a glance' : 'Your next steps'}</h2></div><span className="soft-icon">✳</span></div><div className="journey-banner"><span className="banner-icon">{role === 'recruiter' ? '↗' : '⌁'}</span><strong>{role === 'recruiter' ? 'Good teams start with a good brief.' : 'The right role starts with a search.'}</strong><p>{role === 'recruiter' ? 'Keep your roles clear, current, and ready for the right person.' : 'Tell us what you’re good at and find roles that match.'}</p><button className="button button-dark" onClick={openJobs}>{role === 'recruiter' ? 'Manage job openings' : 'Explore open roles'} <span>→</span></button></div><button className="upcoming-row" onClick={openInterviews}><span className="calendar-icon">▣</span><span><strong>{role === 'recruiter' ? 'Interview schedule' : 'Your interview schedule'}</strong><small>Interview scheduling is not connected yet</small></span><span className="row-arrow">↗</span></button></section></div><div className="demo-banner"><span className="demo-symbol">i</span><div><strong>Preview data is labelled clearly.</strong><span>Job listings are loaded from your backend. Interviews, candidate analytics, and AI recommendations are pending integrations.</span></div><span className="demo-label">INTEGRATION STATUS</span></div></>;
}

function JobRow({ job, index, actions }: { job: Job; index: number; actions?: ReactNode }) {
  const letters = job.name.split(/\s+/).filter(Boolean).map((word) => word[0]).slice(0, 2).join('').toUpperCase();
  return <div className="job-row"><div className={`job-emblem emblem-${index % 4}`}>{letters || 'J'}</div><div className="job-row-body"><strong>{job.name}</strong><span>{job.desc || 'Job description not provided.'}</span><div className="skill-list">{job.skills.split(',').filter(Boolean).slice(0, 4).map((skill) => <span key={skill}>{skill.trim()}</span>)}</div></div>{actions}</div>;
}

function Jobs({ role, jobs, search, setSearch, skillFilter, setSkillFilter, applied, apply, openJob, deleteJob }: { role: Role; jobs: Job[]; search: string; setSearch: (v: string) => void; skillFilter: string; setSkillFilter: (v: string) => void; applied: number[]; apply: (id: number) => void; openJob: (job?: Job) => void; deleteJob: (id: number) => void }) {
  const [resume, setResume] = useState('');
  return <><div className="job-tools"><label className="search-box"><span>⌕</span><input aria-label="Search jobs" placeholder="Search by title, keyword, or company" value={search} onChange={(e) => setSearch(e.target.value)} /><kbd>⌘ K</kbd></label><label className="skill-box"><span>＋</span><input aria-label="Filter by skill" placeholder="Add a skill to filter" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} /></label></div>{role === 'candidate' && <div className="resume-strip"><div className="resume-icon">↥</div><div><strong>Your resume & skills</strong><span>{resume || 'Choose a resume file for this browser session. Resume analysis is simulated.'}</span></div><label className="button button-quiet upload-button">{resume ? 'Change file' : 'Choose resume'}<input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResume(e.target.files?.[0]?.name ?? '')} /></label></div>}<div className="results-heading"><div><span className="eyebrow">{role === 'recruiter' ? 'LIVE FROM YOUR BACKEND' : 'OPEN OPPORTUNITIES'}</span><h2>{jobs.length} {jobs.length === 1 ? 'role' : 'roles'} found</h2></div><span className="results-sort">{role === 'recruiter' ? 'Managed by your team' : 'Best match first'} <span>⌄</span></span></div><div className="listing-grid">{jobs.map((job, index) => <article className="listing-card" key={job.id}><div className="listing-card-top"><div className={`job-emblem emblem-${index % 4}`}>{job.name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</div><span className="job-tag">OPEN ROLE</span>{role === 'recruiter' && <span className="listing-actions"><button aria-label="Edit job" onClick={() => openJob(job)}>Edit</button><button aria-label="Delete job" onClick={() => deleteJob(job.id)}>Delete</button></span>}</div><h3>{job.name}</h3><p className="listing-desc">{job.desc || 'No description added yet.'}</p><div className="listing-meta"><span>◷ Full time</span><span>⌖ Flexible</span></div><div className="listing-skills">{job.skills.split(',').filter(Boolean).map((skill) => <span key={skill}>{skill.trim()}</span>)}</div>{role === 'candidate' ? <button className={`button ${applied.includes(job.id) ? 'button-applied' : 'button-primary'} apply-button`} onClick={() => apply(job.id)} disabled={applied.includes(job.id)}>{applied.includes(job.id) ? '✓ Application saved in this session' : 'Apply for this role'} {!applied.includes(job.id) && <span>↗</span>}</button> : <div className="candidate-pending">Applications panel pending backend support</div>}</article>)}</div>{jobs.length === 0 && <div className="empty-results"><span>⌕</span><h3>No roles match that search</h3><p>Try a different title or skill.</p><button className="text-link" onClick={() => { setSearch(''); setSkillFilter(''); }}>Clear filters ↗</button></div>}</>;
}

function RecruiterInterviews() {
  return <><div className="interview-summary"><div><span className="eyebrow">INTERVIEW PIPELINE</span><h2>Conversations in progress</h2><p>Schedule, transcripts, and candidate performance need backend support.</p></div><span className="pending-tag"><i /> SCHEDULING PENDING</span></div><div className="interview-columns">{[['Scheduled', '◷'], ['Completed', '✓'], ['Awaiting review', '⋯']].map(([title, icon]) => <section className="panel interview-column" key={title}><div className="column-heading"><span className="calendar-icon">{icon}</span><h3>{title}</h3><span className="column-count">0</span></div><div className="column-empty"><div className="empty-circle">{icon}</div><strong>No {title.toLowerCase()} interviews</strong><p>Interview records are not available from the current backend.</p></div></section>)}</div><PendingPanel title="AI interview support" description="Resume based questions, follow up generation, candidate scoring, and role suitability remain simulated UI placeholders until an AI service is connected." /></>;
}

function CandidateInterviews({ applied, startInterview }: { applied: number; startInterview: () => void }) {
  return <><section className="panel candidate-interview-card"><div className="interview-card-icon">◷</div><div><span className="eyebrow">YOUR INTERVIEW PLAN</span><h2>{applied ? 'Application saved' : 'Interview schedule'}</h2><p>{applied ? 'Your application was saved in this browser session. The backend does not yet provide application or interview scheduling.' : 'Interview invitations and schedules will appear here once the backend supports them.'}</p><span className="pending-tag"><i /> SCHEDULE API PENDING</span></div></section><section className="panel demo-interview"><div className="demo-interview-copy"><span className="eyebrow">INTERVIEW PRACTICE · SIMULATED</span><h2>Try the interview panel</h2><p>This preview asks up to five fixed demo questions, records how long each answer takes, and shows clearly labelled placeholder feedback.</p><button className="button button-primary" onClick={startInterview}>Start demo interview <span>↗</span></button></div><div className="demo-steps"><span><b>01</b> One question at a time</span><span><b>02</b> No time limit per answer</span><span><b>03</b> Your timing stays in this session</span></div></section></>;
}

function PendingPanel({ title, description }: { title: string; description: string }) {
  return <section className="panel pending-panel"><div className="pending-illustration">✳</div><div><span className="eyebrow">BACKEND INTEGRATION PENDING</span><h2>{title}</h2><p>{description}</p><span className="pending-tag"><i /> NOT CONNECTED</span></div></section>;
}

function InterviewPanel({ question, prompts, answer, setAnswer, done, answers, submit, onClose, onRestart, fmt, total }: { question: number; prompts: string[]; answer: string; setAnswer: (v: string) => void; done: boolean; answers: Answer[]; submit: (e: FormEvent) => void; onClose: () => void; onRestart: () => void; fmt: (seconds: number) => string; total: string }) {
  return <main className="interview-page"><header className="interview-top"><a className="brand" href="#home" onClick={(e) => { e.preventDefault(); onClose(); }}><span className="brand-mark">n</span><span>nexthire<small>PEOPLE, WELL MATCHED</small></span></a><div className="interview-status"><i /> SIMULATED INTERVIEW</div><button className="button button-quiet" onClick={onClose}>Exit interview</button></header><div className="interview-layout"><div className="interview-main"><div className="eyebrow">A CONVERSATION, AT YOUR PACE</div><h1>{done ? 'That’s a wrap.' : 'Let’s get to know how you think.'}</h1><p className="interview-subtitle">{done ? 'Your demo interview is complete. Your responses and timing are shown below.' : 'Take your time. There’s no time limit on any question.'}</p>{!done ? <form className="question-card" onSubmit={submit}><div className="question-progress"><span>QUESTION {String(question + 1).padStart(2, '0')} <span className="muted">/ 05</span></span><div>{demoQuestions.slice(0, 5).map((_, index) => <i key={index} className={index < question ? 'complete' : index === question ? 'current' : ''} />)}</div></div><span className="topic-tag">{demoQuestions[question].topic}</span><h2>{prompts[question]}</h2><label className="answer-label" htmlFor="answer">YOUR RESPONSE</label><textarea id="answer" required value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Share your thoughts here…" rows={6} /><div className="question-footer"><span>◷ No timer · answer when you’re ready</span><button className="button button-primary">{question === 4 ? 'Finish interview' : 'Submit & continue'} <span>→</span></button></div></form> : <div className="answers-list">{answers.map((item, index) => <div className="answer-review" key={index}><span className="topic-tag">QUESTION {index + 1} · {demoQuestions[index].topic}</span><p>{item.text}</p><div className="answer-bottom"><span>◷ {fmt(item.seconds)}</span><small>{item.feedback}</small></div></div>)}<div className="interview-complete"><strong>Total time: {total}</strong><span>Demo feedback only · No AI evaluation was performed</span><button className="button button-quiet" onClick={onRestart}>Start again</button></div></div>}</div><aside className="interview-aside"><div className="aside-orbit">✳</div><span className="eyebrow">A NOTE FOR YOU</span><h3>It’s a conversation, not a test.</h3><p>Be specific when it helps, and answer in your own words. You can take as long as you need.</p><div className="aside-divider" /><span className="eyebrow">THIS PRACTICE ROUND</span><div className="aside-stat"><span>Questions</span><strong>{done ? `${answers.length} of 5` : 'Up to 5'}</strong></div><div className="aside-stat"><span>Time limit</span><strong>None</strong></div><div className="aside-stat"><span>Feedback</span><strong>Simulated</strong></div><div className="simulation-note">ⓘ Responses and timing are held in this browser session only.</div></aside></div></main>;
}

export default App;
