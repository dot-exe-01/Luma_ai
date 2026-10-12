import { useState } from 'react';
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@workspace/replit-auth-web';
import {
  getGetDashboardQueryKey,
  getGetMaterialQueryKey,
  getGetQuizQueryKey,
  getListMaterialQuizzesQueryKey,
  getListMaterialsQueryKey,
  useCreateMaterial,
  useDeleteMaterial,
  useGenerateQuiz,
  useGetDashboard,
  useGetMaterial,
  useGetQuiz,
  useListMaterialQuizzes,
  useListMaterials,
  useSubmitQuiz,
  useUploadMaterial,
  type QuizQuestion,
  type QuizResult,
  type QuizSummary,
  type StudyMaterial,
} from '@workspace/api-client-react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileText,
  Gauge,
  GraduationCap,
  Library,
  Lightbulb,
  LoaderCircle,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { Link, Route, Switch, Router as WouterRouter, useLocation, useParams } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import NotFound from '@/pages/not-found';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';

const queryClient = new QueryClient();
const demoQuestions: QuizQuestion[] = [
  { id: 1, question: 'Which process do plants use to turn light into chemical energy?', options: ['Respiration', 'Photosynthesis', 'Fermentation', 'Transpiration'], correctAnswer: 1, explanation: 'Photosynthesis uses light energy to convert carbon dioxide and water into glucose and oxygen.' },
  { id: 2, question: 'What is the main function of the mitochondria?', options: ['Store genetic information', 'Make proteins', 'Produce usable cell energy', 'Control cell division'], correctAnswer: 2, explanation: 'Mitochondria convert energy from food into ATP, the cell’s main usable energy currency.' },
  { id: 3, question: 'Which layer of Earth is made of moving tectonic plates?', options: ['Inner core', 'Outer core', 'Mantle', 'Crust'], correctAnswer: 3, explanation: 'The crust is divided into tectonic plates that move over the softer upper mantle.' },
  { id: 4, question: 'What is the value of x in 3x + 4 = 19?', options: ['3', '5', '7', '15'], correctAnswer: 1, explanation: 'Subtract 4 to get 3x = 15, then divide by 3: x = 5.' },
  { id: 5, question: 'Which literary device compares two unlike things without using “like” or “as”?', options: ['Simile', 'Metaphor', 'Alliteration', 'Hyperbole'], correctAnswer: 1, explanation: 'A metaphor states that one thing is another to create a direct comparison.' },
  { id: 6, question: 'What does the prefix “bio-” mean?', options: ['Earth', 'Life', 'Water', 'Before'], correctAnswer: 1, explanation: 'The prefix bio- comes from Greek bios, meaning life.' },
  { id: 7, question: 'Which branch of government interprets laws?', options: ['Executive', 'Legislative', 'Judicial', 'Municipal'], correctAnswer: 2, explanation: 'The judicial branch interprets laws and applies them to cases.' },
  { id: 8, question: 'What is the median of 3, 8, 9, 12, and 14?', options: ['8', '9', '10', '12'], correctAnswer: 1, explanation: 'The median is the middle value in an ordered list: 9.' },
  { id: 9, question: 'A solution with a pH of 2 is best described as…', options: ['Strongly acidic', 'Weakly acidic', 'Neutral', 'Basic'], correctAnswer: 0, explanation: 'Values below 7 are acidic; a pH of 2 is strongly acidic.' },
  { id: 10, question: 'What is the first step in a strong study session?', options: ['Open every tab', 'Pick one clear goal', 'Memorize everything', 'Skip the hard parts'], correctAnswer: 1, explanation: 'A small, specific goal gives your session direction without making it feel overwhelming.' },
];

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

function formatDate(value?: string | null) {
  if (!value) return 'Not started';
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message.replace(/^HTTP \d+:\s*/, '');
  return 'Something got in the way. Try again in a moment.';
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 sf-focus" data-testid="link-brand">
      <span className={cx('flex size-9 items-center justify-center rounded-xl rotate-[-5deg]', light ? 'bg-[#f7c94b] text-[#252a43]' : 'bg-[#252a43] text-[#f7c94b]')}>
        <Sparkles size={19} strokeWidth={2.5} />
      </span>
      <span className={cx('text-lg font-bold tracking-[-.04em]', light ? 'text-[#fffaf0]' : 'text-[#252a43]')}>StudyForge</span>
    </Link>
  );
}

function PrimaryButton({ children, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return <button {...props} className={cx('sf-focus inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_4px_0_hsl(var(--primary)/.35)] hover:-translate-y-0.5 hover:shadow-[0_6px_0_hsl(var(--primary)/.35)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0', className)}>{children}</button>;
}

function GhostButton({ children, className, as = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; as?: 'button' | 'span' }) {
  const classes = cx('sf-focus inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground hover:-translate-y-0.5 hover:border-foreground/30 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50', className);
  return as === 'span' ? <span className={classes}>{children}</span> : <button {...props} className={classes}>{children}</button>;
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="rounded-2xl border border-[#efb0a7] bg-[#fff1ee] p-6 text-[#823d35]" data-testid="status-error">
    <div className="flex items-start gap-3"><CircleAlert className="mt-0.5 shrink-0" size={20} /><div><p className="font-bold">Let’s reset and try that again.</p><p className="mt-1 text-sm">{message}</p>{onRetry && <button onClick={onRetry} className="mt-4 text-sm font-bold underline underline-offset-4" data-testid="button-retry">Retry</button>}</div></div>
  </div>;
}

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-xl bg-muted', className)} aria-label="Loading" data-testid="status-loading" />;
}

function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location] = useLocation();
  const nav = [
    { href: '/dashboard', label: 'Overview', icon: Gauge },
    { href: '/materials/new', label: 'New material', icon: Plus },
  ];
  return <div className="min-h-[100dvh] bg-background text-foreground">
    <aside className={cx('fixed inset-y-0 left-0 z-40 flex w-[244px] flex-col bg-sidebar px-5 py-6 text-sidebar-foreground transition-transform lg:translate-x-0', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
      <div className="flex items-center justify-between"><Logo light /><button className="text-sidebar-foreground/70 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu" data-testid="button-close-menu"><X size={20} /></button></div>
      <div className="mt-12"><p className="sf-mono px-3 text-[10px] text-sidebar-foreground/45">Your desk</p><nav className="mt-3 space-y-1">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={cx('flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold sf-focus', location === href ? 'bg-sidebar-accent text-sidebar-foreground' : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground')} data-testid={`link-nav-${label.toLowerCase().replaceAll(' ', '-')}`}><Icon size={18} /><span>{label}</span>{location === href && <span className="ml-auto size-1.5 rounded-full bg-sidebar-primary" />}</Link>)}</nav></div>
      <div className="mt-auto rounded-2xl border border-sidebar-border bg-sidebar-accent/60 p-4"><div className="mb-3 flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"><Zap size={16} /></span><span className="sf-mono text-[10px] text-sidebar-foreground/65">small win</span></div><p className="text-sm font-semibold leading-snug">One page. One goal. You’re closer than you think.</p></div>
      <div className="mt-5 flex items-center gap-3 border-t border-sidebar-border pt-5"><span className="flex size-9 items-center justify-center rounded-full bg-sidebar-primary font-bold text-sidebar-primary-foreground">{(user?.firstName?.[0] ?? user?.email?.[0] ?? 'S').toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{user?.firstName || 'Student'}</p><p className="truncate text-xs text-sidebar-foreground/50">{user?.email || 'Your study space'}</p></div><button onClick={logout} title="Log out" className="text-sidebar-foreground/55 hover:text-sidebar-foreground" data-testid="button-logout"><LogOut size={16} /></button></div>
    </aside>
    {mobileOpen && <button onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-[#252a43]/35 lg:hidden" aria-label="Close navigation" data-testid="button-overlay" />}
    <main className="min-h-[100dvh] lg:pl-[244px]"><div className="mx-auto max-w-[1300px] px-5 py-5 sm:px-8 sm:py-8"><div className="mb-7 flex items-center justify-between lg:hidden"><button onClick={() => setMobileOpen(true)} className="rounded-xl border border-border p-2.5" aria-label="Open menu" data-testid="button-open-menu"><Menu size={20} /></button><Logo /><span className="size-10" /></div>{children}</div></main>
  </div>;
}

function AuthGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, login } = useAuth();
  if (isLoading) return <div className="min-h-[100dvh] bg-background p-6"><div className="mx-auto max-w-5xl space-y-5 pt-16"><Skeleton className="h-8 w-44" /><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /></div></div>;
  if (!isAuthenticated) return <div className="sf-noise flex min-h-[100dvh] items-center justify-center bg-[#252a43] px-5 py-10 text-[#fffaf0]"><div className="w-full max-w-md text-center sf-enter"><Logo light /><div className="mt-16 rounded-[28px] border border-[#fffaf0]/10 bg-[#303550] p-8 text-left shadow-2xl"><span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><GraduationCap size={25} /></span><h1 className="sf-display mt-6 text-4xl">Your next small win starts here.</h1><p className="mt-3 leading-relaxed text-[#fffaf0]/65">Log in to keep your notes, build practice quizzes, and see how far you’ve come.</p><PrimaryButton onClick={login} className="mt-7 w-full" data-testid="button-login">Log in to StudyForge <ArrowRight size={17} /></PrimaryButton><Link href="/" className="mt-5 block text-center text-sm font-semibold text-[#fffaf0]/55 hover:text-[#fffaf0]" data-testid="link-back-home">Back to home</Link></div></div></div>;
  return <AppShell>{children}</AppShell>;
}

function Landing() {
  const { isAuthenticated, login } = useAuth();
  const [, setLocation] = useLocation();
  const start = () => isAuthenticated ? setLocation('/dashboard') : login();
  return <div className="sf-noise overflow-hidden bg-background">
    <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8"><Logo /><div className="flex items-center gap-3"><button onClick={start} className="hidden text-sm font-bold text-muted-foreground hover:text-foreground sm:block" data-testid="button-landing-login">Log in</button><PrimaryButton onClick={start} className="px-4 py-2.5" data-testid="button-start-studying">Start studying <ArrowRight size={16} /></PrimaryButton></div></header>
    <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-24 pt-14 sm:px-8 md:grid-cols-[1.05fr_.95fr] md:pb-32 md:pt-24">
      <div className="relative z-10 sf-enter"><p className="sf-mono flex items-center gap-2 text-xs font-medium text-[#c36b52]"><span className="size-2 rounded-full bg-[#c36b52]" /> a clearer way to study</p><h1 className="sf-display mt-6 max-w-2xl text-[clamp(3.6rem,8vw,7rem)] leading-[.93] text-[#252a43]">Open your notes.<br /><span className="text-[#c36b52]">Start a win.</span></h1><p className="mt-7 max-w-lg text-lg leading-relaxed text-muted-foreground">StudyForge is the free study companion for high-school students. Bring your notes or a PDF, make a 10-question practice quiz, and get clarity without the pressure.</p><div className="mt-9 flex flex-wrap items-center gap-3"><PrimaryButton onClick={start} className="px-6 py-3.5" data-testid="button-hero-start">Start studying <ArrowRight size={18} /></PrimaryButton><Link href="/demo" className="sf-focus inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-foreground hover:bg-muted" data-testid="link-try-demo"><span className="flex size-7 items-center justify-center rounded-full border border-border"><Sparkles size={14} /></span> Try a demo</Link></div><p className="mt-5 text-xs text-muted-foreground">No credit card. No judgment. Just your next ten questions.</p></div>
      <div className="relative sf-enter-2"><div className="absolute -right-16 -top-10 size-56 rounded-full bg-[#f7c94b]/25 blur-3xl" /><div className="relative mx-auto max-w-[510px] rotate-[2deg] rounded-[30px] border border-[#252a43]/10 bg-[#fffaf0] p-4 shadow-[18px_20px_0_#252a43]"><div className="rounded-[22px] bg-[#252a43] p-5 text-[#fffaf0]"><div className="flex items-center justify-between"><span className="sf-mono text-[10px] text-[#fffaf0]/45">biology / cell energy</span><span className="rounded-full bg-[#f7c94b] px-2 py-1 text-[10px] font-bold text-[#252a43]">practice</span></div><p className="sf-display mt-8 max-w-sm text-3xl leading-tight">A little practice beats a lot of panic.</p><div className="mt-8 space-y-2"><div className="flex items-center gap-3 rounded-xl bg-[#fffaf0]/10 p-3 text-sm"><span className="flex size-6 items-center justify-center rounded-full border border-[#fffaf0]/30 text-xs">A</span> Cellular respiration</div><div className="flex items-center gap-3 rounded-xl bg-[#f7c94b] p-3 text-sm font-bold text-[#252a43]"><span className="flex size-6 items-center justify-center rounded-full bg-[#252a43] text-xs text-[#f7c94b]">B</span> Photosynthesis <Check className="ml-auto" size={16} /></div><div className="flex items-center gap-3 rounded-xl bg-[#fffaf0]/10 p-3 text-sm"><span className="flex size-6 items-center justify-center rounded-full border border-[#fffaf0]/30 text-xs">C</span> Fermentation</div></div><div className="mt-8 flex items-center justify-between border-t border-[#fffaf0]/10 pt-4"><span className="text-xs text-[#fffaf0]/45">question 06 / 10</span><span className="flex items-center gap-1 text-xs font-bold text-[#f7c94b]">keep going <ArrowRight size={13} /></span></div></div></div><div className="absolute -bottom-9 -left-5 rounded-2xl border border-border bg-card px-4 py-3 shadow-lg"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-[#dff0e6] text-[#3a7859]"><Target size={17} /></span><div><p className="text-xs text-muted-foreground">this round</p><p className="font-bold">6 / 10 — getting warmer</p></div></div></div></div>
    </section>
    <section className="border-y border-border bg-[#252a43] px-5 py-14 text-[#fffaf0] sm:px-8"><div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[.8fr_1.2fr] md:items-end"><div><p className="sf-mono text-xs text-[#f7c94b]">the whole loop</p><h2 className="sf-display mt-4 text-4xl leading-tight sm:text-5xl">From “I should study” to “I know this.”</h2></div><div className="grid gap-4 sm:grid-cols-3">{[['01','Bring it','Paste notes or add a PDF.'],['02','Forge it','Get a focused quiz in seconds.'],['03','Feel it','See your score and what to revisit.']].map(([n,t,d]) => <div key={n} className="border-t border-[#fffaf0]/20 pt-4"><span className="sf-mono text-xs text-[#f7c94b]">{n}</span><h3 className="mt-5 text-lg font-bold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-[#fffaf0]/55">{d}</p></div>)}</div></div></section>
    <section className="mx-auto grid max-w-7xl gap-8 px-5 py-20 sm:px-8 md:grid-cols-[.9fr_1.1fr]"><div><p className="sf-mono text-xs text-[#c36b52]">made for real school days</p><h2 className="sf-display mt-4 text-4xl leading-tight text-[#252a43] sm:text-5xl">Useful when your brain is already full.</h2><p className="mt-5 max-w-md leading-relaxed text-muted-foreground">No sprawling productivity system. Just a quiet place to turn the material in front of you into a next step you can actually take.</p></div><div className="grid gap-4 sm:grid-cols-2"><div className="sf-lift rounded-3xl border border-border bg-card p-6"><BookOpen className="text-[#c36b52]" size={23} /><h3 className="mt-10 text-lg font-bold">Your words, your way</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Keep the language from class, then practice in the same vocabulary.</p></div><div className="sf-lift rounded-3xl border border-border bg-[#f7c94b] p-6 sm:translate-y-8"><Lightbulb className="text-[#252a43]" size={23} /><h3 className="mt-10 text-lg font-bold text-[#252a43]">Feedback that teaches</h3><p className="mt-2 text-sm leading-relaxed text-[#252a43]/65">Every answer comes with an explanation, not just a red mark.</p></div></div></section>
    <footer className="mx-auto flex max-w-7xl flex-col gap-4 border-t border-border px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8"><Logo /><p>Study a little. Know a lot more.</p></footer>
  </div>;
}

function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useGetDashboard();
  const materialsQuery = useListMaterials();
  const materials = data?.materials ?? materialsQuery.data ?? [];
  return <><div className="flex flex-wrap items-start justify-between gap-4 sf-enter"><div><p className="sf-mono text-xs text-[#c36b52]">your study desk</p><h1 className="sf-display mt-2 text-4xl text-[#252a43] sm:text-5xl">Make a little room to learn.</h1><p className="mt-3 text-muted-foreground">One clear session is enough for today.</p></div><Link href="/materials/new" className="sf-focus inline-flex items-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm font-bold text-secondary-foreground hover:-translate-y-0.5" data-testid="link-new-material"><Plus size={17} /> New material</Link></div>
    {isLoading || materialsQuery.isLoading ? <div className="mt-10 grid gap-5 md:grid-cols-3"><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-64 md:col-span-2" /><Skeleton className="h-64" /></div> : isError ? <div className="mt-10"><ErrorState message={errorMessage(error)} onRetry={() => { refetch(); materialsQuery.refetch(); }} /></div> : <div className="mt-10 space-y-6">
      <section className="grid gap-4 md:grid-cols-3"><StatCard label="Quizzes completed" value={String(data?.completedQuizzes ?? 0)} detail="Keep the streak gentle." icon={Check} tone="yellow" /><StatCard label="Average score" value={`${Math.round(data?.averageScore ?? 0)}%`} detail="Progress, not perfection." icon={Target} tone="coral" /><StatCard label="Quiz credits" value={`${data?.usage.remaining ?? 0}`} detail={`${data?.usage.used ?? 0} of ${data?.usage.limit ?? 0} used this month`} icon={Zap} tone="green" /></section>
      <section className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]"><div className="rounded-3xl border border-border bg-card p-6 sm:p-7"><div className="flex items-center justify-between"><div><p className="sf-mono text-[10px] text-muted-foreground">your library</p><h2 className="sf-display mt-2 text-3xl">Study materials</h2></div><Link href="/materials/new" className="text-sm font-bold text-[#c36b52] hover:underline" data-testid="link-add-material">Add one <ChevronRight className="inline" size={15} /></Link></div>{materials.length === 0 ? <EmptyMaterials /> : <div className="mt-6 divide-y divide-border">{materials.slice(0, 5).map((material) => <MaterialRow key={material.id} material={material} />)}</div>}</div><div className="rounded-3xl bg-[#252a43] p-6 text-[#fffaf0] sm:p-7"><div className="flex items-center justify-between"><p className="sf-mono text-[10px] text-[#fffaf0]/45">recent scores</p><Target size={19} className="text-[#f7c94b]" /></div>{(data?.recentQuizzes ?? []).length === 0 ? <div className="py-12"><p className="sf-display text-2xl">Your first score is waiting.</p><p className="mt-2 text-sm leading-relaxed text-[#fffaf0]/55">Open a material and generate your first practice round.</p></div> : <div className="mt-5 space-y-4">{data?.recentQuizzes.slice(0, 5).map((quiz) => <QuizRow key={quiz.id} quiz={quiz} dark />)}</div>}<Link href={materials[0] ? `/materials/${materials[0].id}` : '/materials/new'} className="mt-7 inline-flex items-center gap-1 text-sm font-bold text-[#f7c94b] hover:gap-2" data-testid="link-practice-now">Practice now <ArrowRight size={15} /></Link></div></section>
      <section className="rounded-3xl border border-border bg-[#fff1ee] p-6 sm:p-7"><div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="sf-mono text-[10px] text-[#c36b52]">a note for today</p><h2 className="sf-display mt-2 text-2xl text-[#252a43]">Progress is allowed to look like “not yet.”</h2><p className="mt-2 max-w-lg text-sm text-[#823d35]/75">Each quiz gives you a better map of what to revisit. That counts.</p></div><div className="hidden size-16 items-center justify-center rounded-full border-4 border-[#c36b52]/20 border-t-[#c36b52] sm:flex"><span className="sf-mono text-[10px] text-[#c36b52]">go</span></div></div></section>
    </div>}
  </>;
}

function StatCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Check; tone: 'yellow' | 'coral' | 'green' }) {
  const colors = { yellow: 'bg-[#fff5d6] text-[#876718]', coral: 'bg-[#fff1ee] text-[#a84f42]', green: 'bg-[#e8f5ec] text-[#3a7859]' };
  return <div className="rounded-3xl border border-border bg-card p-5"><div className={cx('flex size-10 items-center justify-center rounded-xl', colors[tone])}><Icon size={19} /></div><p className="mt-5 text-sm text-muted-foreground">{label}</p><p className="sf-display mt-1 text-4xl">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div>;
}

function EmptyMaterials() {
  return <div className="my-5 rounded-2xl border border-dashed border-border bg-muted/40 p-8 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#fff5d6] text-[#876718]"><Library size={21} /></span><h3 className="mt-4 font-bold">Your library is ready for its first page.</h3><p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">Paste in class notes or upload a PDF to turn a topic into practice.</p><Link href="/materials/new" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#c36b52]" data-testid="link-empty-add">Add your first material <ArrowRight size={15} /></Link></div>;
}

function MaterialRow({ material }: { material: StudyMaterial }) {
  return <Link href={`/materials/${material.id}`} className="sf-lift flex items-center gap-4 py-4 sf-focus" data-testid={`row-material-${material.id}`}><span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#fff5d6] text-[#876718]"><FileText size={19} /></span><span className="min-w-0 flex-1"><span className="block truncate font-bold">{material.title}</span><span className="mt-1 block text-xs text-muted-foreground">{material.textLength.toLocaleString()} characters · {material.quizCount} {material.quizCount === 1 ? 'quiz' : 'quizzes'}</span></span><span className="hidden text-xs text-muted-foreground sm:block">{formatDate(material.createdAt)}</span><ChevronRight className="text-muted-foreground" size={17} /></Link>;
}

function QuizRow({ quiz, dark = false }: { quiz: QuizSummary; dark?: boolean }) {
  return <Link href={`/results/${quiz.id}`} className={cx('flex items-center gap-3 sf-focus', dark ? 'text-[#fffaf0]' : 'text-foreground')} data-testid={`row-quiz-${quiz.id}`}><span className={cx('flex size-9 items-center justify-center rounded-xl text-xs font-bold', dark ? 'bg-[#fffaf0]/10 text-[#f7c94b]' : 'bg-[#e8f5ec] text-[#3a7859]')}>{quiz.score == null ? '—' : `${Math.round((quiz.score / quiz.questionCount) * 100)}%`}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{quiz.score == null ? 'Practice round' : 'Practice review'}</span><span className={cx('block text-xs', dark ? 'text-[#fffaf0]/45' : 'text-muted-foreground')}>{quiz.questionCount} questions · {formatDate(quiz.createdAt)}</span></span><ChevronRight size={15} className={dark ? 'text-[#fffaf0]/40' : 'text-muted-foreground'} /></Link>;
}

function NewMaterialPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createMaterial = useCreateMaterial();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [validation, setValidation] = useState('');
  const onFile = async (file?: File) => {
    if (!file) return;
    setFileError('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) { setFileError('Please choose a PDF file.'); return; }
    setFileName(file.name);
    const raw = await file.text();
    const extracted = raw.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
    if (extracted.length >= 80) setText(extracted);
    else setFileError('This PDF did not expose readable text. Paste the text below instead, or try an exported text PDF.');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim().length < 1) { setValidation('Give this material a title so you can find it later.'); return; }
    if (text.trim().length < 80) { setValidation(`Add a little more context — you need at least 80 characters (${text.trim().length}/80).`); return; }
    setValidation('');
    createMaterial.mutate({ data: { title: title.trim(), text: text.trim() } }, { onSuccess: (material) => { queryClient.invalidateQueries({ queryKey: getListMaterialsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); setLocation(`/materials/${material.id}`); } });
  };
  return <div className="mx-auto max-w-4xl"><Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground" data-testid="link-back-dashboard"><ArrowLeft size={16} /> Back to overview</Link><div className="mt-8 sf-enter"><p className="sf-mono text-xs text-[#c36b52]">new study material</p><h1 className="sf-display mt-2 text-5xl text-[#252a43]">Put the lesson here.</h1><p className="mt-3 max-w-xl text-muted-foreground">We’ll turn it into a focused practice round. A textbook section, a messy note dump, or both.</p></div><form onSubmit={submit} className="mt-10 space-y-6"><div className="rounded-3xl border border-border bg-card p-6 sm:p-8"><label className="text-sm font-bold" htmlFor="material-title">Material title</label><input id="material-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Chemistry · atomic structure" maxLength={120} className="sf-focus mt-3 w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20" data-testid="input-material-title" /><div className="mt-7 flex items-center justify-between"><label className="text-sm font-bold" htmlFor="material-text">Your notes</label><span className={cx('sf-mono text-[10px]', text.length >= 80 ? 'text-[#3a7859]' : 'text-muted-foreground')}>{text.length.toLocaleString()} / 50,000</span></div><textarea id="material-text" value={text} onChange={(event) => setText(event.target.value)} rows={12} maxLength={50000} placeholder="Paste the notes you want to practice…" className="sf-focus mt-3 w-full resize-y rounded-xl border border-input bg-background px-4 py-3.5 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20" data-testid="textarea-material-text" /><div className="mt-2 flex items-start gap-2 text-xs text-muted-foreground"><Lightbulb size={14} className="mt-0.5 shrink-0 text-[#c36b52]" /> Aim for the notes from one topic — focused material makes sharper questions.</div></div><div className="rounded-3xl border border-dashed border-[#c36b52]/45 bg-[#fff1ee] p-6 sm:p-8"><div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-[#823d35]">Have a PDF?</p><p className="mt-1 text-sm text-[#823d35]/70">We’ll pull its readable text into your notes.</p></div><label className="sf-focus inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#c36b52]/30 bg-card px-4 py-3 text-sm font-bold text-[#823d35] hover:-translate-y-0.5" data-testid="label-upload-pdf"><Upload size={17} /> Choose PDF<input type="file" accept=".pdf,application/pdf" className="sr-only" onChange={(event) => onFile(event.target.files?.[0])} data-testid="input-pdf" /></label></div>{fileName && <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#823d35]"><FileText size={15} /> {fileName}</p>}{fileError && <p className="mt-4 text-sm font-semibold text-[#a84f42]" data-testid="status-file-error">{fileError}</p>}</div>{validation && <div className="rounded-xl bg-[#fff5d6] px-4 py-3 text-sm font-semibold text-[#765916]" data-testid="status-validation">{validation}</div>}{createMaterial.isError && <ErrorState message={errorMessage(createMaterial.error)} />}{createMaterial.isPending && <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="animate-spin" size={16} /> Saving your material…</p>}<div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Link href="/dashboard" className="sf-focus inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-bold text-muted-foreground hover:text-foreground" data-testid="link-cancel-material">Cancel</Link><PrimaryButton type="submit" disabled={createMaterial.isPending} data-testid="button-save-material">Save material <ArrowRight size={17} /></PrimaryButton></div></form></div>;
}

function MaterialPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const materialQuery = useGetMaterial(id);
  const quizzesQuery = useListMaterialQuizzes(id);
  const generateQuiz = useGenerateQuiz();
  const deleteMaterial = useDeleteMaterial();
  const [questionCountInput, setQuestionCountInput] = useState("10");
  const [questionCountError, setQuestionCountError] = useState("");
  const material = materialQuery.data;
  const quizzes = quizzesQuery.data ?? material?.quizzes ?? [];
  const questionCount = Number(questionCountInput);
  const validQuestionCount =
    Number.isInteger(questionCount) &&
    questionCount >= 10 &&
    questionCount <= 50;
  const doDelete = () => {
    if (
      window.confirm(
        "Delete this material and its quizzes? This cannot be undone.",
      )
    )
      deleteMaterial.mutate(
        { materialId: id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({
              queryKey: getListMaterialsQueryKey(),
            });
            queryClient.invalidateQueries({
              queryKey: getGetDashboardQueryKey(),
            });
            setLocation("/dashboard");
          },
        },
      );
  };
  const doGenerate = () => {
    if (!validQuestionCount) {
      setQuestionCountError("Choose an integer between 10 and 50 questions.");
      return;
    }
    setQuestionCountError("");
    generateQuiz.mutate(
      { materialId: id, data: { questionCount } },
      {
        onSuccess: (quiz) => {
          queryClient.invalidateQueries({
            queryKey: getGetMaterialQueryKey(id),
          });
          queryClient.invalidateQueries({
            queryKey: getListMaterialQuizzesQueryKey(id),
          });
          setLocation(`/quizzes/${quiz.id}`);
        },
      },
    );
  };
  if (materialQuery.isLoading)
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-48" />
        <Skeleton className="h-64" />
      </div>
    );
  if (materialQuery.isError || !material)
    return (
      <ErrorState
        message={errorMessage(materialQuery.error)}
        onRetry={() => materialQuery.refetch()}
      />
    );
  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
        data-testid="link-material-back"
      >
        <ArrowLeft size={16} /> Back to overview
      </Link>
      <div className="mt-8 flex flex-col gap-5 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="sf-mono text-xs text-[#c36b52]">study material</p>
          <h1 className="sf-display mt-2 max-w-3xl text-5xl text-[#252a43]">
            {material.title}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {material.textLength.toLocaleString()} characters · added{" "}
            {formatDate(material.createdAt)}
          </p>
        </div>
        <div className="flex gap-2">
          <GhostButton
            onClick={doDelete}
            disabled={deleteMaterial.isPending}
            className="text-[#a84f42]"
            data-testid="button-delete-material"
          >
            <Trash2 size={16} /> Delete
          </GhostButton>
          <PrimaryButton
            onClick={doGenerate}
            disabled={generateQuiz.isPending}
            data-testid="button-generate-quiz"
          >
            {generateQuiz.isPending ? (
              <LoaderCircle className="animate-spin" size={17} />
            ) : (
              <Sparkles size={17} />
            )}{" "}
            {generateQuiz.isPending
              ? "Forging…"
              : `Generate ${validQuestionCount ? questionCount : "quiz"}`}
          </PrimaryButton>
        </div>
      </div>
      {generateQuiz.isError && (
        <div className="mt-5">
          <ErrorState message={errorMessage(generateQuiz.error)} />
        </div>
      )}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="sf-mono text-[10px] text-muted-foreground">
                source text
              </p>
              <h2 className="sf-display mt-2 text-3xl">
                The lesson, in your words.
              </h2>
            </div>
            <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground">
              {material.text.length.toLocaleString()} chars
            </span>
          </div>
          <p className="mt-6 max-h-[430px] overflow-y-auto whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
            {material.text}
          </p>
        </section>
        <section className="rounded-3xl bg-[#252a43] p-6 text-[#fffaf0] sm:p-8">
          <div className="flex items-center justify-between">
            <p className="sf-mono text-[10px] text-[#fffaf0]/45">
              practice rounds
            </p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#f7c94b] text-[#252a43]">
              <Target size={18} />
            </span>
          </div>
          <div className="mt-6">
            <label
              htmlFor="quiz-question-count"
              className="sf-mono text-[10px] text-[#fffaf0]/60"
            >
              question count
            </label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="quiz-question-count"
                type="number"
                min={10}
                max={50}
                step={1}
                inputMode="numeric"
                value={questionCountInput}
                onChange={(event) => {
                  const value = event.target.value;
                  setQuestionCountInput(value);
                  const count = Number(value);
                  setQuestionCountError(
                    value !== "" &&
                      Number.isInteger(count) &&
                      count >= 10 &&
                      count <= 50
                      ? ""
                      : "Choose an integer between 10 and 50 questions.",
                  );
                }}
                aria-invalid={!validQuestionCount}
                aria-describedby="quiz-question-count-help"
                className="sf-focus w-24 rounded-lg border border-[#fffaf0]/20 bg-[#fffaf0]/10 px-3 py-2 text-sm font-bold text-[#fffaf0] outline-none focus:border-[#f7c94b]"
                data-testid="input-quiz-question-count"
              />
              <span className="text-sm text-[#fffaf0]/65">
                {validQuestionCount
                  ? `${questionCount} questions selected`
                  : "10–50 questions"}
              </span>
            </div>
            <p
              id="quiz-question-count-help"
              className="mt-2 text-xs text-[#fffaf0]/45"
            >
              Choose 10 to 50 questions.
            </p>
            {questionCountError && (
              <p
                className="mt-2 text-xs font-semibold text-[#f3b0a5]"
                role="alert"
                data-testid="status-question-count-validation"
              >
                {questionCountError}
              </p>
            )}
          </div>
          {quizzesQuery.isLoading ? (
            <div className="mt-6 space-y-3">
              <Skeleton className="h-14 bg-[#fffaf0]/10" />
              <Skeleton className="h-14 bg-[#fffaf0]/10" />
            </div>
          ) : quizzes.length === 0 ? (
            <div className="py-16">
              <p className="sf-display text-3xl">Ready when you are.</p>
              <p className="mt-3 text-sm leading-relaxed text-[#fffaf0]/55">
                Generate {validQuestionCount ? questionCount : 10} questions
                from this material and see what sticks.
              </p>
              <button
                onClick={doGenerate}
                className="mt-6 text-sm font-bold text-[#f7c94b]"
                data-testid="button-empty-generate"
              >
                Make my first quiz <ArrowRight className="inline" size={15} />
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {quizzes.map((quiz) => (
                <Link
                  key={quiz.id}
                  href={
                    quiz.score == null
                      ? `/quizzes/${quiz.id}`
                      : `/results/${quiz.id}`
                  }
                  className="flex items-center gap-3 rounded-2xl border border-[#fffaf0]/10 bg-[#fffaf0]/5 p-3 hover:bg-[#fffaf0]/10"
                  data-testid={`link-material-quiz-${quiz.id}`}
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#fffaf0]/10 text-xs font-bold text-[#f7c94b]">
                    {quiz.score == null
                      ? "—"
                      : `${Math.round((quiz.score / quiz.questionCount) * 100)}%`}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-bold">
                      {quiz.score == null
                        ? "Unfinished round"
                        : "Completed round"}
                    </span>
                    <span className="text-xs text-[#fffaf0]/45">
                      {formatDate(quiz.createdAt)} · {quiz.questionCount}{" "}
                      questions
                    </span>
                  </span>
                  <ChevronRight size={15} className="text-[#fffaf0]/40" />
                </Link>
              ))}
            </div>
          )}
          <button
            onClick={doGenerate}
            disabled={generateQuiz.isPending}
            className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#f7c94b] hover:gap-3 disabled:opacity-50"
            data-testid="button-generate-another"
          >
            <RotateCcw size={15} /> New practice round
          </button>
        </section>
      </div>
    </div>
  );
}

function QuizPage({ demo = false }: { demo?: boolean }) {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const quizQuery = useGetQuiz(id, {
    query: { enabled: !demo, queryKey: getGetQuizQueryKey(id) },
  });
  const submitQuiz = useSubmitQuiz();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const quiz = quizQuery.data;
  const questions = demo ? demoQuestions : (quiz?.questions ?? []);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [localError, setLocalError] = useState("");
  if (!demo && quizQuery.isLoading)
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-[480px]" />
      </div>
    );
  if ((!demo && !quiz) || (!demo && quizQuery.isError))
    return (
      <ErrorState
        message={errorMessage(quizQuery.error)}
        onRetry={() => quizQuery.refetch()}
      />
    );
  const question = questions[current];
  const selected = answers[question.id];
  const complete = Object.keys(answers).length === questions.length;
  const choose = (answer: number) => {
    setAnswers((previous) => ({ ...previous, [question.id]: answer }));
    setLocalError("");
  };
  const next = () => {
    if (selected == null) {
      setLocalError(
        "Pick an answer before moving on. You can change it later.",
      );
      return;
    }
    setCurrent((value) => Math.min(value + 1, questions.length - 1));
  };
  const submit = () => {
    if (!complete) {
      setLocalError("Answer every question before you submit.");
      return;
    }
    const payload = {
      answers: questions.map((item) => ({
        questionId: item.id,
        answer: answers[item.id],
      })),
    };
    if (demo) {
      const score = demoQuestions.reduce(
        (total, item) =>
          total + (answers[item.id] === item.correctAnswer ? 1 : 0),
        0,
      );
      const result: QuizResult = {
        quizId: 0,
        materialId: 0,
        materialTitle: "Quick start: study smarter",
        score,
        percentage: (score / demoQuestions.length) * 100,
        correctCount: score,
        incorrectCount: demoQuestions.length - score,
        reviews: demoQuestions.map((item) => ({
          questionId: item.id,
          question: item.question,
          options: item.options,
          correctAnswer: item.correctAnswer,
          studentAnswer: answers[item.id],
          explanation: item.explanation,
          isCorrect: answers[item.id] === item.correctAnswer,
        })),
      };
      sessionStorage.setItem("studyforge-demo-result", JSON.stringify(result));
      setLocation("/results/demo");
    } else
      submitQuiz.mutate(
        { quizId: id, data: payload },
        {
          onSuccess: (result) => {
            queryClient.invalidateQueries({
              queryKey: getGetDashboardQueryKey(),
            });
            if (quiz?.materialId) {
              queryClient.invalidateQueries({
                queryKey: getGetMaterialQueryKey(quiz.materialId),
              });
              queryClient.invalidateQueries({
                queryKey: getListMaterialQuizzesQueryKey(quiz.materialId),
              });
            }
            sessionStorage.setItem(
              `studyforge-result-${id}`,
              JSON.stringify(result),
            );
            setLocation(`/results/${id}`);
          },
        },
      );
  };
  const quizTitle = demo ? "Quick start: study smarter" : quiz?.materialTitle;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between">
        <Link
          href={demo ? "/" : `/materials/${quiz?.materialId}`}
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
          data-testid="link-quiz-back"
        >
          <ArrowLeft size={16} /> Exit quiz
        </Link>
        <span className="sf-mono text-[10px] text-muted-foreground">
          {demo ? "quick start" : quizTitle}
        </span>
      </div>
      <div className="mt-9">
        <div className="flex items-end justify-between">
          <div>
            <p className="sf-mono text-xs text-[#c36b52]">
              question {String(current + 1).padStart(2, "0")} /{" "}
              {questions.length}
            </p>
            <h1 className="sf-display mt-2 text-4xl text-[#252a43]">
              Take a breath. Think it through.
            </h1>
          </div>
          <span className="hidden text-sm font-bold text-muted-foreground sm:block">
            {Math.round((current / questions.length) * 100)}% complete
          </span>
        </div>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${((current + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>
      <section className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <p className="sf-mono text-[10px] text-muted-foreground">
          choose one answer
        </p>
        <h2 className="sf-display mt-5 text-3xl leading-tight sm:text-4xl">
          {question.question}
        </h2>
        <div className="mt-8 space-y-3">
          {question.options.map((option, index) => (
            <button
              key={option}
              onClick={() => choose(index)}
              className={cx(
                "sf-focus flex w-full items-center gap-4 rounded-2xl border p-4 text-left text-sm font-semibold",
                selected === index
                  ? "border-[#252a43] bg-[#f3f1e9] text-[#252a43] shadow-[0_0_0_3px_#252a4322]"
                  : "border-border bg-background hover:-translate-y-0.5 hover:border-foreground/30",
              )}
              data-testid={`button-answer-${index}`}
              aria-pressed={selected === index}
            >
              <span
                className={cx(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                  selected === index
                    ? "border-[#252a43] bg-[#252a43] text-[#fffaf0]"
                    : "border-border text-muted-foreground",
                )}
              >
                {String.fromCharCode(65 + index)}
              </span>
              <span className="flex-1">{option}</span>
            </button>
          ))}
        </div>
        {localError && (
          <p
            className="mt-5 text-sm font-semibold text-[#a84f42]"
            data-testid="status-quiz-validation"
          >
            {localError}
          </p>
        )}
        <div className="mt-9 flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between">
          <GhostButton
            onClick={() => setCurrent((value) => Math.max(value - 1, 0))}
            disabled={current === 0}
            data-testid="button-previous"
          >
            <ArrowLeft size={16} /> Back
          </GhostButton>
          {current === questions.length - 1 ? (
            <PrimaryButton
              onClick={submit}
              disabled={submitQuiz.isPending}
              data-testid="button-submit-quiz"
            >
              {submitQuiz.isPending ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <Check size={17} />
              )}{" "}
              {submitQuiz.isPending ? "Checking your work…" : "Finish quiz"}
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={next} data-testid="button-next-question">
              Next question <ArrowRight size={17} />
            </PrimaryButton>
          )}
        </div>
        {submitQuiz.isError && (
          <div className="mt-5">
            <ErrorState message={errorMessage(submitQuiz.error)} />
          </div>
        )}
      </section>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {questions.map((item, index) => (
          <button
            key={item.id}
            onClick={() => setCurrent(index)}
            className={cx(
              "size-8 rounded-full text-xs font-bold",
              index === current
                ? "bg-secondary text-secondary-foreground"
                : answers[item.id] != null
                  ? "bg-[#f3f1e9] text-[#252a43]"
                  : "bg-muted text-muted-foreground",
            )}
            aria-label={`Go to question ${index + 1}`}
            data-testid={`button-question-jump-${index + 1}`}
          >
            {index + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultsPage({ demo = false }: { demo?: boolean }) {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const quizQuery = useGetQuiz(id, {
    query: { enabled: !demo, queryKey: getGetQuizQueryKey(id) },
  });
  const [result] = useState<QuizResult | null>(() => {
    const raw = sessionStorage.getItem(
      demo ? "studyforge-demo-result" : `studyforge-result-${id}`,
    );
    return raw ? (JSON.parse(raw) as QuizResult) : null;
  });
  if (!result && !demo && quizQuery.isLoading)
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-56" />
        <Skeleton className="h-80" />
      </div>
    );
  if (!result && !demo && quizQuery.isError)
    return (
      <ErrorState
        message={errorMessage(quizQuery.error)}
        onRetry={() => quizQuery.refetch()}
      />
    );
  if (!result && !demo && quizQuery.data)
    return (
      <div className="mx-auto max-w-xl text-center pt-12">
        <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-[#fff5d6] text-[#876718]">
          <Clock3 size={28} />
        </span>
        <h1 className="sf-display mt-6 text-4xl">
          This round is ready to take.
        </h1>
        <p className="mt-3 text-muted-foreground">
          Submit your answers first, then your explanations will appear here.
        </p>
        <Link href={`/quizzes/${id}`} className="mt-7 inline-flex">
          <PrimaryButton data-testid="button-take-results-quiz">
            Take quiz <ArrowRight size={17} />
          </PrimaryButton>
        </Link>
      </div>
    );
  if (!result && demo)
    return (
      <ErrorState
        message="Finish the demo quiz to see your review."
        onRetry={() => setLocation("/quizzes/demo")}
      />
    );
  const reviews = result?.reviews ?? [];
  const score = result?.score ?? 0;
  const percentage =
    reviews.length > 0 && Number.isFinite(score)
      ? Math.min(100, Math.max(0, (score / reviews.length) * 100))
      : 0;
  const circumference = 2 * Math.PI * 50;
  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={demo ? "/" : `/materials/${result?.materialId ?? id}`}
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"
          data-testid="link-results-back"
        >
          <ArrowLeft size={16} /> {demo ? "Back home" : "Back to material"}
        </Link>
        <div className="flex gap-2">
          <Link
            href={demo ? "/quizzes/demo" : `/quizzes/${result?.quizId ?? id}`}
            data-testid="link-try-again"
          >
            <GhostButton as="span">
              <RotateCcw size={15} /> Try again
            </GhostButton>
          </Link>
          <Link
            href="/dashboard"
            className={cx(demo && "hidden")}
            data-testid="link-results-dashboard"
          >
            <GhostButton as="span">
              Dashboard <ArrowRight size={15} />
            </GhostButton>
          </Link>
        </div>
      </div>
      <section className="relative mt-8 overflow-hidden rounded-[30px] bg-[#252a43] p-7 text-[#fffaf0] sm:p-10">
        <div className="absolute -right-20 -top-24 size-64 rounded-full bg-[#f7c94b]/15 blur-2xl" />
        <div className="relative grid gap-8 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="sf-mono text-xs text-[#f7c94b]">round complete</p>
            <h1 className="sf-display mt-3 max-w-xl text-5xl leading-tight sm:text-6xl">
              You showed up.
              <br />
              That counts.
            </h1>
            <p className="mt-4 text-sm text-[#fffaf0]/55">
              {result?.materialTitle ??
                quizQuery.data?.materialTitle ??
                "Practice round"}{" "}
              · {score} of {reviews.length} correct
            </p>
          </div>
          <div
            className="relative flex size-36 items-center justify-center"
            role="img"
            aria-label={`Quiz score ${Math.round(percentage)} percent`}
          >
            <svg
              className="absolute inset-0 size-full"
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#f7c94b"
                strokeOpacity="0.2"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#f7c94b"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - percentage / 100)}
                strokeLinecap="butt"
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="relative flex flex-col items-center">
              <span className="sf-display text-4xl text-[#f7c94b]">
                {Math.round(percentage)}%
              </span>
              <span className="sf-mono text-[9px] text-[#fffaf0]/45">
                score
              </span>
            </div>
          </div>
        </div>
        <div className="relative mt-9 grid grid-cols-2 gap-3 sm:max-w-sm">
          <div className="rounded-2xl bg-[#fffaf0]/10 p-4">
            <p className="sf-mono text-[10px] text-[#fffaf0]/45">correct</p>
            <p className="mt-2 text-2xl font-bold text-[#b9dfc3]">
              {result?.correctCount ?? score}
            </p>
          </div>
          <div className="rounded-2xl bg-[#fffaf0]/10 p-4">
            <p className="sf-mono text-[10px] text-[#fffaf0]/45">revisit</p>
            <p className="mt-2 text-2xl font-bold text-[#f3b0a5]">
              {result?.incorrectCount ?? Math.max(0, reviews.length - score)}
            </p>
          </div>
        </div>
      </section>
      <div className="mt-10 flex items-end justify-between">
        <div>
          <p className="sf-mono text-xs text-[#c36b52]">answer review</p>
          <h2 className="sf-display mt-2 text-4xl text-[#252a43]">
            What to keep.
          </h2>
        </div>
        <span className="text-sm text-muted-foreground">
          {reviews.length} explanations
        </span>
      </div>
      <div className="mt-6 space-y-4">
        {reviews.map((review, index) => (
          <ReviewCard key={review.questionId} review={review} index={index} />
        ))}
      </div>
    </div>
  );
}

function ReviewCard({
  review,
  index,
}: {
  review: NonNullable<QuizResult["reviews"]>[number];
  index: number;
}) {
  const answered = review.studentAnswer >= 0;
  return (
    <article
      className={cx(
        "rounded-3xl border p-6 sm:p-7",
        review.isCorrect
          ? "border-[#b9dfc3] bg-[#f2faf4]"
          : "border-[#efb0a7] bg-[#fff1ee]",
      )}
      data-testid={`card-review-${review.questionId}`}
    >
      <div className="flex items-start gap-4">
        <span
          className={cx(
            "flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold",
            review.isCorrect
              ? "bg-[#b9dfc3] text-[#2f6248]"
              : "bg-[#efb0a7] text-[#823d35]",
          )}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={cx(
                "sf-mono text-[10px]",
                review.isCorrect ? "text-[#3a7859]" : "text-[#a84f42]",
              )}
            >
              {review.isCorrect ? "correct" : "worth another look"}
            </span>
            {review.isCorrect ? (
              <Check size={18} className="text-[#3a7859]" />
            ) : (
              <CircleAlert size={18} className="text-[#a84f42]" />
            )}
          </div>
          <h3 className="mt-3 text-lg font-bold leading-snug text-[#252a43]">
            {review.question}
          </h3>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div
              className={cx(
                "rounded-2xl p-3",
                review.isCorrect
                  ? "bg-[#e8f5ec] text-[#2f6248]"
                  : "bg-[#fff1ee] text-[#823d35]",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="sf-mono text-[9px] opacity-70">your answer</p>
                {review.isCorrect ? <Check size={16} /> : <X size={16} />}
              </div>
              <p className="mt-1 text-sm font-semibold">
                {answered
                  ? review.options[review.studentAnswer]
                  : "Not answered"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#e8f5ec] p-3 text-[#2f6248]">
              <div className="flex items-center justify-between gap-2">
                <p className="sf-mono text-[9px] opacity-70">correct answer</p>
                <Check size={16} />
              </div>
              <p className="mt-1 text-sm font-semibold">
                {review.options[review.correctAnswer]}
              </p>
            </div>
          </div>
          <div className="mt-5 flex gap-3 border-t border-current/10 pt-4">
            <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#c36b52]" />
            <p className="text-sm leading-relaxed text-[#252a43]/70">
              {review.explanation}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

function Router() {
  return <ErrorBoundary resetKey={window.location.pathname}><Switch><Route path="/" component={Landing} /><Route path="/demo" component={() => <QuizPage demo />} /><Route path="/dashboard"><AuthGate><DashboardPage /></AuthGate></Route><Route path="/materials/new"><AuthGate><NewMaterialPage /></AuthGate></Route><Route path="/materials/:id"><AuthGate><MaterialPage /></AuthGate></Route><Route path="/quizzes/demo"><QuizPage demo /></Route><Route path="/quizzes/:id"><AuthGate><QuizPage /></AuthGate></Route><Route path="/results/demo"><ResultsPage demo /></Route><Route path="/results/:id"><AuthGate><ResultsPage /></AuthGate></Route><Route component={NotFound} /></Switch></ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;