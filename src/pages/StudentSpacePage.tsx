import React, { useEffect, useMemo, useRef, useState } from 'react';
import { UserProfile, TimetableSession, PersonalEvent } from '../types';
import examData from '../data/examTimetables.json';
import { AcademicCommunityInvite } from '../components/CommunityHub';
import { OFFICIAL_METADATA } from '../data/timetable';
import {
  AlarmClock, BookOpen, CheckCircle2, Circle, Clock3, Download, ExternalLink,
  GraduationCap, ListChecks, Pause, Play, Plus, RotateCcw, Target, Trash2, Trophy, WifiOff, Share2, X, Sparkles,
} from 'lucide-react';

type Reminder = { id: string; title: string; date: string; time?: string; category: string; done: boolean };
type Goal = { id: string; title: string; detail: string; done: boolean; category?: string; priority?: string; targetDate?: string };
type Wrapped = { highlight: string; proud: string; lesson: string; next: string };
type ChecklistItem = { id: string; label: string; done: boolean };
type FocusRecord = { id: string; startedAt: number; endedAt: number; durationSeconds: number; plannedMinutes: number; subject?: string; status: 'completed' | 'interrupted' };
type ActiveFocus = { id: string; startedAt: number; elapsedBeforePause: number; plannedMinutes: number; subject?: string };
const REMINDERS_KEY = 'coursemate_student_reminders_v1';
const GOALS_KEY = 'coursemate_2027_goals_v1';
const CHECKLIST_KEY = 'coursemate_back_to_campus_v1';
const WRAPPED_KEY = 'coursemate_wrapped_2026_v1';
const FOCUS_KEY = 'coursemate_focus_sessions_v1';
const FOCUS_MINUTES_KEY = 'coursemate_focus_minutes_v1';
const FOCUS_HISTORY_KEY = 'coursemate_focus_history_v2';
const ACTIVE_FOCUS_KEY = 'coursemate_active_focus_v2';
const CHECKLIST_DEFAULT = [
  'Review my lecture and examination timetable',
  'Confirm course registration and outstanding requirements',
  'Organise notebooks, files and study materials',
  'Check my campus route and important locations',
  'Prepare a realistic weekly study routine',
  'Save important academic resources for offline use',
  'Check upcoming deadlines and reminders',
];
const makeDefaultChecklist = (): ChecklistItem[] => CHECKLIST_DEFAULT.map((label, i) => ({ id: `default-${i}`, label, done: false }));
const readChecklist = (): ChecklistItem[] => {
  const saved = safeRead<unknown>(CHECKLIST_KEY, makeDefaultChecklist());
  if (Array.isArray(saved) && saved.every((item) => typeof item === 'boolean')) return CHECKLIST_DEFAULT.map((label, i) => ({ id: `default-${i}`, label, done: !!saved[i] }));
  if (Array.isArray(saved)) return saved.filter((item) => !!item && typeof item === 'object' && typeof (item as ChecklistItem).label === 'string').map((item, i) => ({ id: (item as ChecklistItem).id || `migrated-${i}`, label: (item as ChecklistItem).label, done: !!(item as ChecklistItem).done }));
  return makeDefaultChecklist();
};
const safeRead = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
};
const safeNumber = (key: string, fallback = 0): number => {
  try { const raw = localStorage.getItem(key); if (raw === null) return fallback; const value = Number(raw); return Number.isFinite(value) ? value : fallback; } catch { return fallback; }
};
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const today = () => { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const part = (type: string) => parts.find((p) => p.type === type)?.value || ''; return `${part('year')}-${part('month')}-${part('day')}`; };

interface StudentSpacePageProps {
  userProfile: UserProfile;
  activeSessions: TimetableSession[];
  personalEvents: PersonalEvent[];
}

export const StudentSpacePage: React.FC<StudentSpacePageProps> = ({ userProfile, activeSessions, personalEvents }) => {
  const [section, setSection] = useState<'focus' | 'reminders' | 'reset' | 'checklist' | 'wrapped' | 'resources'>('focus');
  const [reminders, setReminders] = useState<Reminder[]>(() => safeRead(REMINDERS_KEY, []));
  const [goals, setGoals] = useState<Goal[]>(() => safeRead(GOALS_KEY, []));
  const [checklist, setChecklist] = useState<ChecklistItem[]>(readChecklist);
  const [checklistDraft, setChecklistDraft] = useState('');
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(null);
  const [editingChecklistLabel, setEditingChecklistLabel] = useState('');
  const [wrapped, setWrapped] = useState<Wrapped>(() => safeRead(WRAPPED_KEY, { highlight: '', proud: '', lesson: '', next: '' }));
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDate, setReminderDate] = useState(today());
  const [reminderCategory, setReminderCategory] = useState('Academic');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDetail, setGoalDetail] = useState('');
  const [goalCategory, setGoalCategory] = useState('Academic');
  const [goalPriority, setGoalPriority] = useState('Medium');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [focusSeconds, setFocusSeconds] = useState(() => { const saved = safeRead<{ remaining?: number; endsAt?: number; running?: boolean }>('coursemate_focus_timer_v2', {}); return saved.running && saved.endsAt ? Math.max(0, Math.ceil((saved.endsAt - Date.now()) / 1000)) : (saved.remaining ?? 25 * 60); });
  const [focusRunning, setFocusRunning] = useState(() => { const saved = safeRead<{ endsAt?: number; running?: boolean }>('coursemate_focus_timer_v2', {}); return !!saved.running && !!saved.endsAt; });
  const [focusEndAt, setFocusEndAt] = useState<number | null>(() => { const saved = safeRead<{ endsAt?: number; running?: boolean }>('coursemate_focus_timer_v2', {}); return saved.running && saved.endsAt ? saved.endsAt : null; });
  const [focusCount, setFocusCount] = useState(() => safeNumber(FOCUS_KEY));
  const [focusMinutes, setFocusMinutes] = useState(() => safeNumber(FOCUS_MINUTES_KEY));
  const completionHandledRef = useRef<string | null>(null);
  const [focusHistory, setFocusHistory] = useState<FocusRecord[]>(() => safeRead(FOCUS_HISTORY_KEY, []));
  const [activeFocus, setActiveFocus] = useState<ActiveFocus | null>(() => safeRead(ACTIVE_FOCUS_KEY, null));
  const [focusSubject, setFocusSubject] = useState('');
  const [showStopConfirm, setShowStopConfirm] = useState(false);
  const [focusLength, setFocusLength] = useState(() => safeRead<{ length?: number }>('coursemate_focus_timer_v2', {}).length || 25);
  const [focusPhase, setFocusPhase] = useState<'focus' | 'break'>(() => safeRead<{ phase?: 'focus' | 'break' }>('coursemate_focus_timer_v2', {}).phase || 'focus');
  const [notice, setNotice] = useState('');
  const [wrappedEdition, setWrappedEdition] = useState<'signature' | 'social'>('signature');
  const [wrappedPreview, setWrappedPreview] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders)); }, [reminders]);
  useEffect(() => { localStorage.setItem(GOALS_KEY, JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checklist)); }, [checklist]);
  useEffect(() => { localStorage.setItem(WRAPPED_KEY, JSON.stringify(wrapped)); }, [wrapped]);
  useEffect(() => { try { localStorage.setItem(FOCUS_HISTORY_KEY, JSON.stringify(focusHistory)); } catch { /* preserve in-memory history if storage is unavailable */ } }, [focusHistory]);
  useEffect(() => { try { if (activeFocus) localStorage.setItem(ACTIVE_FOCUS_KEY, JSON.stringify(activeFocus)); else localStorage.removeItem(ACTIVE_FOCUS_KEY); } catch { /* timer remains usable for this visit */ } }, [activeFocus]);
  useEffect(() => { try { localStorage.setItem(FOCUS_KEY, String(focusCount)); } catch { /* storage may be unavailable */ } }, [focusCount]);
  useEffect(() => { try { localStorage.setItem(FOCUS_MINUTES_KEY, String(focusMinutes)); } catch { /* storage may be unavailable */ } }, [focusMinutes]);
  // Deadline-based countdown avoids accumulating interval drift and survives refresh.
  useEffect(() => {
    if (!focusRunning || !focusEndAt) return;
    const tick = () => setFocusSeconds(Math.max(0, Math.ceil((focusEndAt - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [focusRunning, focusEndAt]);
  useEffect(() => {
    try {
      localStorage.setItem('coursemate_focus_timer_v2', JSON.stringify({
        running: focusRunning, endsAt: focusRunning ? focusEndAt : null,
        remaining: focusSeconds, length: focusLength, phase: focusPhase,
      }));
    } catch { /* storage may be unavailable in private browsing */ }
  }, [focusRunning, focusEndAt, focusSeconds, focusLength, focusPhase]);
  useEffect(() => {
    if (!focusRunning || focusSeconds !== 0) return;
    // Effects may be replayed in development/StrictMode. Handle each phase/end-time once.
    const completionToken = `${focusPhase}:${focusEndAt ?? 'no-end-time'}`;
    if (completionHandledRef.current === completionToken) return;
    completionHandledRef.current = completionToken;

    if (focusPhase === 'focus') {
      if (activeFocus) {
        const record: FocusRecord = { id: activeFocus.id, startedAt: activeFocus.startedAt, endedAt: Date.now(), durationSeconds: activeFocus.plannedMinutes * 60, plannedMinutes: activeFocus.plannedMinutes, subject: activeFocus.subject, status: 'completed' };
        setFocusHistory(items => items.some(item => item.id === record.id) ? items : [record, ...items]);
        setFocusCount(count => count + 1);
        setFocusMinutes(minutes => minutes + activeFocus.plannedMinutes);
        setActiveFocus(null);
      }
      setFocusRunning(false); setFocusEndAt(null); setFocusPhase('break'); setFocusSeconds(5*60);
      setNotice('Focus session completed and saved. Your 5-minute break is ready.');
    } else {
      setFocusRunning(false); setFocusEndAt(null); setFocusPhase('focus'); setFocusSeconds(focusLength*60);
      setNotice('Break complete. Ready for another focus session?');
    }
  }, [focusRunning, focusSeconds, focusPhase, focusLength, activeFocus, focusEndAt]);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 4500); return () => window.clearTimeout(timer); }, [notice]);

  const elapsedActiveSeconds = () => {
    if (!activeFocus) return 0;
    const runningElapsed = focusRunning && focusEndAt ? Math.max(0, Date.now() - (focusEndAt - focusSeconds * 1000)) / 1000 : 0;
    return Math.max(0, Math.min(activeFocus.plannedMinutes * 60, Math.floor(activeFocus.elapsedBeforePause + runningElapsed)));
  };
  const saveInterruptedFocus = () => {
    if (!activeFocus) return;
    const durationSeconds = elapsedActiveSeconds();
    if (durationSeconds > 0) {
      const record: FocusRecord = { id: activeFocus.id, startedAt: activeFocus.startedAt, endedAt: Date.now(), durationSeconds, plannedMinutes: activeFocus.plannedMinutes, subject: activeFocus.subject, status: 'interrupted' };
      setFocusHistory(items => items.some(item => item.id === record.id) ? items : [record, ...items]);
      setFocusCount(count => count + 1);
      setFocusMinutes(minutes => minutes + Math.floor(durationSeconds / 60));
    }
    setActiveFocus(null); setFocusRunning(false); setFocusEndAt(null); setFocusPhase('focus'); setFocusSeconds(focusLength*60);
    setShowStopConfirm(false); setNotice(`Saved ${Math.floor(durationSeconds/60)}m ${durationSeconds%60}s of focused study.`);
  };
  const deleteFocusRecord = (id: string) => setFocusHistory(items => items.filter(item => item.id !== id));
  const totalFocusSeconds = focusHistory.reduce((sum,item)=>sum+item.durationSeconds,0);
  const completedFocusSessions = focusHistory.filter(item=>item.status==='completed').length;
  const interruptedFocusSessions = focusHistory.filter(item=>item.status==='interrupted').length;
  const completedChecklist = checklist.filter((item) => item.done).length;
  const nextReminder = useMemo(() => reminders.filter((r) => !r.done && r.date >= today()).sort((a,b) => a.date.localeCompare(b.date))[0], [reminders]);
  const addReminder = () => {
    if (!reminderTitle.trim()) return;
    const reminder: Reminder = { id: editingReminderId || uid(), title: reminderTitle.trim(), date: reminderDate, time: reminderTime, category: reminderCategory, done: editingReminderId ? !!reminders.find((item) => item.id === editingReminderId)?.done : false };
    setReminders((items) => [...(editingReminderId ? items.filter((item) => item.id !== editingReminderId) : items), reminder].sort((a,b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '')));
    setReminderTitle(''); setEditingReminderId(null); setNotice('Reminder saved on this device.');
  };
  const addGoal = () => {
    if (!goalTitle.trim()) return;
    const goal: Goal = { id: editingGoalId || uid(), title: goalTitle.trim(), detail: goalDetail.trim(), done: editingGoalId ? !!goals.find((item) => item.id === editingGoalId)?.done : false, category: goalCategory, priority: goalPriority, targetDate: goalTargetDate || undefined };
    setGoals((items) => [...(editingGoalId ? items.filter((item) => item.id !== editingGoalId) : items), goal]);
    setGoalTitle(''); setGoalDetail(''); setGoalTargetDate(''); setEditingGoalId(null);
  };
  const exportPack = () => {
    const pack = {
      product: 'Course Mate Offline Academic Pack', version: 1, exportedAt: new Date().toISOString(),
      studentProfile: { preferredName: userProfile.preferredName, collegeId: userProfile.collegeId, departmentId: userProfile.departmentId, level: userProfile.level, selectedCourseCodes: userProfile.selectedCourseCodes, examCourseCodes: userProfile.examCourseCodes || [] },
      lectureSchedule: activeSessions, examinationSchedules: examData, personalEvents, reminders, goals, backToCampusChecklist: checklist.map(({ label, done }) => ({ label, complete: done })),
      note: 'Personal Course Mate data export. Keep this file private. Imported official timetable source data is not modified by this export.'
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = `course-mate-offline-pack-${today()}.json`; a.click(); URL.revokeObjectURL(url);
    setNotice('Your academic pack has been prepared for offline safekeeping.');
  };
  const buildWrappedText = () => {
    const name = userProfile.preferredName || 'A FUNAAB student';
    const snapshot = `${userProfile.selectedCourseCodes?.length || 0} selected courses · ${activeSessions.length} active lecture sessions · ${personalEvents.length} personal schedule items`;
    return `My Course Mate Wrapped 2026\n${name}\nMy Course Mate snapshot: ${snapshot}\nA highlight: ${wrapped.highlight || 'A year of learning'}\nProudest moment: ${wrapped.proud || 'Showing up'}\nLesson learned: ${wrapped.lesson || 'Keep growing'}\nMy 2027 intention: ${wrapped.next || 'Make steady progress'}\nBuilt with Course Mate.`;
  };
  const downloadWrapped = () => {
    const blob = new Blob([buildWrappedText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = `course-mate-wrapped-2026-${today()}.txt`; a.click(); URL.revokeObjectURL(url);
    setNotice('Your Campus Wrapped was downloaded as a text file (.txt).');
  };

  const renderWrappedPng = (): Promise<Blob | null> => new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const width = 1080, height = 1920;
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) { resolve(null); return; }
    const root = document.documentElement;
    const isDark = root.classList.contains('dark');
    const isChristmas = root.classList.contains('seasonal-christmas');
    const isNewYear = root.classList.contains('seasonal-newyear');
    const classicAccent = root.classList.contains('theme-cyber') ? '#06b6d4'
      : root.classList.contains('theme-royal') ? '#8b5cf6'
      : root.classList.contains('theme-amber') ? '#d97706'
      : '#087c59';
    const classicGlow = root.classList.contains('theme-cyber') ? '#d8f5fb'
      : root.classList.contains('theme-royal') ? '#eee5ff'
      : root.classList.contains('theme-amber') ? '#fff0d6'
      : '#d9eee5';
    const palette = isChristmas
      ? (isDark ? { bg:'#210b13', panel:'#35121f', ink:'#fff3ed', muted:'#d8b8b8', accent:'#e7b96b', line:'#793044', glow:'#9d263d' } : { bg:'#fff8f3', panel:'#fffdf9', ink:'#421b25', muted:'#855d65', accent:'#a91f38', line:'#e7c8c5', glow:'#f3d9d0' })
      : isNewYear
        ? (isDark ? { bg:'#071329', panel:'#102344', ink:'#f4f7ff', muted:'#b6c5df', accent:'#e7ca83', line:'#29446e', glow:'#254d87' } : { bg:'#f4f7ff', panel:'#ffffff', ink:'#14294c', muted:'#5e7191', accent:'#355b98', line:'#d6e0f1', glow:'#dce7fb' })
        : (isDark ? { bg:'#101827', panel:'#19263a', ink:'#f5f7fc', muted:'#b7c2d3', accent:classicAccent, line:'#34445c', glow:'#244a4a' } : { bg:'#f4f7f6', panel:'#ffffff', ink:'#172c2a', muted:'#62736e', accent:classicAccent, line:'#d7e4df', glow:classicGlow });
    const social = wrappedEdition === 'social';
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, palette.bg); bg.addColorStop(1, palette.glow);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
    // Restrained decorative glows and four-point stars.
    for (let i = 0; i < 22; i++) {
      const x = (i * 173 + 91) % width, y = (i * 257 + 65) % height;
      ctx.globalAlpha = 0.16 + (i % 4) * 0.035; ctx.fillStyle = palette.accent;
      ctx.beginPath(); ctx.arc(x, y, i % 3 === 0 ? 5 : 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const roundRect = (x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string) => {
      ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=fill; ctx.fill();
      if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=2; ctx.stroke(); }
    };
    const text = (value:string,x:number,y:number,size:number,color:string,weight='600',font='Arial') => {
      ctx.fillStyle=color; ctx.font=`${weight} ${size}px ${font}`; ctx.fillText(value,x,y);
    };
    const wrap = (value:string,x:number,y:number,maxWidth:number,lineHeight:number,size:number,color:string,maxLines=3) => {
      ctx.fillStyle=color; ctx.font=`500 ${size}px Arial`;
      const words=value.trim().split(/\s+/); let line='', row=0;
      for (const word of words) { const next=line?`${line} ${word}`:word; if(ctx.measureText(next).width>maxWidth && line){ctx.fillText(line,x,y+row*lineHeight);row++;line=word;if(row>=maxLines)break;}else line=next; }
      if(line && row<maxLines) ctx.fillText(line,x,y+row*lineHeight);
    };
    // Cover.
    text('COURSE MATE',76,112,30,palette.accent,'900');
    text('F U N A A B',330,112,18,palette.muted,'800');
    ctx.strokeStyle=palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(76,148);ctx.lineTo(1004,148);ctx.stroke();
    text('YOUR CAMPUS',76,270,social?78:66,palette.ink,'900');
    text('STORY.',76,355,social?104:92,palette.accent,'900');
    text('2026 / 2027',80,415,28,palette.muted,'800');
    text((userProfile.preferredName || 'A FUNAAB STUDENT').toUpperCase().slice(0,30),80,505,28,palette.ink,'800');
    wrap('A year of learning, progress and becoming better.',80,555,850,42,26,palette.muted,2);
    // Stats are exclusively based on stored application data.
    const statCards=[
      {label:'FOCUS SESSIONS',value:String(focusHistory.length),detail:'recorded sessions'},
      {label:'STUDY TIME',value:`${Math.floor(totalFocusSeconds/3600)}h ${Math.floor(totalFocusSeconds%3600/60)}m`,detail:'recorded focus time'},
      {label:'GOALS ACHIEVED',value:String(goals.filter(g=>g.done).length),detail:`of ${goals.length} saved goals`},
      {label:'CAMPUS CHECKLIST',value:`${checklist.length?Math.round(completedChecklist/checklist.length*100):0}%`,detail:`${completedChecklist} of ${checklist.length} completed`},
    ];
    const cardY=660, cardW=440, cardH=190;
    statCards.forEach((stat,i)=>{const x=76+(i%2)*468,y=cardY+Math.floor(i/2)*214;roundRect(x,y,cardW,cardH,26,palette.panel,palette.line);text(stat.label,x+28,y+48,17,palette.muted,'800');text(stat.value,x+28,y+118,social?58:52,palette.accent,'900');text(stat.detail,x+28,y+158,18,palette.muted,'500');});
    // Personal reflection chapters.
    const reflections=[['A HIGHLIGHT',wrapped.highlight],['PROUD OF',wrapped.proud],['A LESSON',wrapped.lesson],['MY NEXT INTENTION',wrapped.next]];
    let y=1125;
    reflections.forEach(([label,value],i)=>{roundRect(76,y,928,132,22,palette.panel,palette.line);text(`0${i+1}  /  ${label}`,106,y+40,17,palette.accent,'900');wrap(value || 'Add your reflection in Course Mate.',106,y+82,850,30,23,palette.ink,2);y+=150;});
    roundRect(76,1755,928,92,22,palette.accent);
    ctx.fillStyle=isChristmas?'#fff8f3':isNewYear?'#ffffff':(isDark?'#101827':'#ffffff');ctx.font='800 23px Arial';ctx.fillText('MAKE EVERY SEMESTER COUNT.',108,1812);
    ctx.fillStyle=palette.muted;ctx.font='500 16px Arial';ctx.fillText('YOUR CAMPUS WRAPPED  ·  COURSE MATE',80,1890);
    canvas.toBlob(resolve,'image/png');
  });

  const downloadWrappedPng = async () => {
    const blob = await renderWrappedPng();
    if (!blob) { setNotice('PNG export is unavailable in this browser.'); return; }
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = `course-mate-campus-wrapped-${wrappedEdition}-${today()}.png`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setNotice('Your theme-matched Campus Wrapped PNG is ready.');
  };

  const previewWrapped = async () => {
    const blob = await renderWrappedPng();
    if (!blob) { setNotice('Preview is unavailable in this browser.'); return; }
    const url = URL.createObjectURL(blob);
    setWrappedPreview((old) => { if (old) URL.revokeObjectURL(old); return url; });
  };

  const shareWrappedPng = async () => {
    const blob = await renderWrappedPng();
    if (!blob) { setNotice('Image sharing is unavailable in this browser.'); return; }
    const file = new File([blob], `course-mate-campus-wrapped-${today()}.png`, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] }) && navigator.share) await navigator.share({ title: 'My Campus Wrapped', files: [file] });
      else { await downloadWrappedPng(); setNotice('Image sharing is not supported here, so your PNG was downloaded instead.'); }
    } catch { /* User dismissed native share sheet. */ }
  };

  const shareWrapped = async () => {
    const text = buildWrappedText();
    try {
      if (navigator.share) await navigator.share({ title: 'My Course Mate Wrapped 2026', text });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); setNotice('Your Wrapped summary was copied.'); }
      else setNotice('Sharing is not available in this browser.');
    } catch { /* user dismissed share sheet */ }
  };

  const tabs = [
    { id: 'focus', label: 'Focus', icon: Clock3 }, { id: 'reminders', label: 'Reminders', icon: AlarmClock },
    { id: 'reset', label: '2027 Reset', icon: Target }, { id: 'checklist', label: 'Checklist', icon: ListChecks },
    { id: 'wrapped', label: 'Wrapped', icon: Trophy }, { id: 'resources', label: 'Resources', icon: BookOpen },
  ] as const;
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return <div className="space-y-5 pb-16 animate-in fade-in duration-200">
    <section className="relative overflow-hidden rounded-3xl border border-indigo-100 dark:border-slate-800 bg-gradient-to-br from-indigo-50 via-white to-violet-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40 p-5 sm:p-7">
      <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-indigo-200/30 dark:bg-indigo-500/10 blur-3xl" />
      <p className="relative text-[10px] font-black uppercase tracking-[.2em] text-indigo-600 dark:text-indigo-400">Your academic companion</p>
      <h1 className="relative mt-2 text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">Make Every Semester Count.</h1>
      <p className="relative mt-2 max-w-xl text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">Your personal space to focus, organise, achieve and grow{userProfile.preferredName ? `, ${userProfile.preferredName}` : ''}.</p>
    </section>
    <AcademicCommunityInvite />
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><p className="text-[10px] text-slate-500">Focus sessions</p><p className="text-xl font-black text-slate-900 dark:text-white">{focusCount}</p></div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><p className="text-[10px] text-slate-500">Study time (tracked)</p><p className="text-xl font-black text-slate-900 dark:text-white">{Math.floor(focusMinutes / 60)}h {focusMinutes % 60}m</p></div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><p className="text-[10px] text-slate-500">Open reminders</p><p className="text-xl font-black text-slate-900 dark:text-white">{reminders.filter(r=>!r.done).length}</p></div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><p className="text-[10px] text-slate-500">Active goals</p><p className="text-xl font-black text-slate-900 dark:text-white">{goals.filter(g=>!g.done).length}</p></div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><p className="text-[10px] text-slate-500">Checklist done</p><p className="text-xl font-black text-slate-900 dark:text-white">{completedChecklist}/{checklist.length}</p></div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><p className="text-[10px] text-slate-500">Lecture sessions</p><p className="text-xl font-black text-slate-900 dark:text-white">{activeSessions.length}</p></div>
    </div>
    <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Academic space sections">
      {tabs.map(({id,label,icon:Icon}) => <button key={id} onClick={()=>setSection(id)} className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold border transition-colors ${section===id?'bg-indigo-600 text-white border-indigo-600':'bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'}`}><Icon className="w-3.5 h-3.5"/>{label}</button>)}
    </nav>
    {notice && <div role="status" className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 px-3 py-2 text-xs">{notice}</div>}

    {section==='focus' && <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-widest font-black text-indigo-600 dark:text-indigo-400">Focus Mode</p><h2 className="text-lg font-extrabold text-slate-900 dark:text-white">One thing at a time.</h2><p className="text-xs text-slate-500 mt-1">Choose a session length and give one task your attention.</p></div><Clock3 className="w-7 h-7 text-indigo-500"/></div>
        <div className="flex flex-col items-center gap-4 py-3">
          <div className="w-48 h-48 rounded-full border-[10px] border-indigo-100 dark:border-indigo-950 flex items-center justify-center"><span className="text-4xl font-black tabular-nums text-slate-900 dark:text-white">{formatTime(focusSeconds)}</span></div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">{focusPhase==='focus'?'Focus session':'Break time'}</p>
          <label className="w-full max-w-sm text-xs font-semibold text-slate-700 dark:text-slate-200">Study subject <span className="font-normal text-slate-400">(optional)</span>
            <select value={focusSubject} disabled={focusRunning || !!activeFocus} onChange={e=>setFocusSubject(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-3"><option value="">General study / no subject</option>{(userProfile.selectedCourseCodes||[]).map(code=><option key={code} value={code}>{code}</option>)}</select>
          </label>
          <div className="flex flex-wrap justify-center gap-2">{[5,15,25,30,50,60].map(m=><button key={m} disabled={focusRunning||!!activeFocus||focusPhase==='break'} onClick={()=>{setFocusLength(m);setFocusSeconds(m*60);}} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border ${focusLength===m?'bg-indigo-600 text-white border-indigo-600':'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>{m} min</button>)}</div>
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={()=>{if(focusRunning){const elapsed=elapsedActiveSeconds();setActiveFocus(a=>a?({...a,elapsedBeforePause:elapsed}):a);setFocusSeconds(Math.max(0,Math.ceil((focusEndAt!-Date.now())/1000)));setFocusRunning(false);setFocusEndAt(null);}else{if(!activeFocus)setActiveFocus({id:uid(),startedAt:Date.now(),elapsedBeforePause:0,plannedMinutes:focusLength,subject:focusSubject||undefined});setFocusEndAt(Date.now()+focusSeconds*1000);setFocusRunning(true);}}} disabled={focusSeconds===0||focusPhase==='break'} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white disabled:opacity-40">{focusRunning?<Pause className="w-4 h-4"/>:<Play className="w-4 h-4"/>}{focusRunning?'Pause':activeFocus?'Resume':'Start focus'}</button>
            {activeFocus&&<button onClick={()=>setShowStopConfirm(true)} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-xs font-bold text-white"><X className="w-4 h-4"/>Stop session</button>}
            <button onClick={()=>{if(activeFocus){setNotice('Save or discard the active session before resetting.');return;}setFocusRunning(false);setFocusEndAt(null);setFocusPhase('focus');setFocusSeconds(focusLength*60);}} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300"><RotateCcw className="w-4 h-4"/>Reset</button>
          </div>
          {showStopConfirm&&<div className="fixed inset-0 z-[130] bg-slate-950/70 p-4 flex items-center justify-center" role="dialog" aria-modal="true"><div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 text-slate-900 dark:text-slate-100 shadow-2xl space-y-3"><h3 className="font-extrabold">End this focus session?</h3><p className="text-sm text-slate-600 dark:text-slate-300">Your actual focused time will be saved, even if you stop early.</p><div className="flex flex-wrap justify-end gap-2"><button onClick={()=>setShowStopConfirm(false)} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold">Continue studying</button><button onClick={saveInterruptedFocus} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white">Stop & save</button><button onClick={()=>{setActiveFocus(null);setFocusRunning(false);setFocusEndAt(null);setFocusSeconds(focusLength*60);setShowStopConfirm(false);setNotice('Session discarded.');}} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white">Discard</button></div></div></div>}
        </div>
        <div className="flex justify-center gap-4 flex-wrap">
          <button onClick={()=>{if(activeFocus){setNotice('Finish your active focus session before starting a break.');return;}setFocusPhase('break');setFocusSeconds(5*60);setFocusEndAt(Date.now()+5*60*1000);setFocusRunning(true);}} disabled={!!activeFocus || (focusPhase === 'break' && focusRunning)} className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 disabled:opacity-40">Start a 5-minute break</button>
          {focusPhase === 'break' && <button onClick={()=>{setFocusRunning(false);setFocusEndAt(null);setFocusPhase('focus');setFocusSeconds(focusLength*60);}} className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Skip break</button>}
        </div>
        <p className="text-center text-[10px] text-slate-400">All sessions are saved locally, including interrupted sessions and sessions shorter than one minute.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div><h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Your study analytics</h3><p className="text-[11px] text-slate-500">Based on study history stored on this device.</p></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[{label:'Total focus time',value:`${Math.floor(totalFocusSeconds/3600)}h ${Math.floor(totalFocusSeconds%3600/60)}m`},{label:'Sessions',value:String(focusHistory.length)},{label:'Completed',value:String(completedFocusSessions)},{label:'Interrupted',value:String(interruptedFocusSessions)}].map(x=><div key={x.label} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3"><p className="text-[10px] text-slate-500 dark:text-slate-400">{x.label}</p><p className="mt-1 text-lg font-black text-slate-900 dark:text-white tabular-nums">{x.value}</p></div>)}</div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3"><p className="text-[10px] text-slate-500 dark:text-slate-400">Average session</p><p className="text-base font-black text-slate-900 dark:text-white">{focusHistory.length ? `${Math.floor(totalFocusSeconds/focusHistory.length/60)}m ${Math.floor(totalFocusSeconds/focusHistory.length%60)}s` : '0m'}</p></div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3"><p className="text-[10px] text-slate-500 dark:text-slate-400">Completion rate</p><p className="text-base font-black text-slate-900 dark:text-white">{focusHistory.length ? Math.round(completedFocusSessions/focusHistory.length*100) : 0}%</p></div>
        </div>
        <div className="space-y-2"><h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">Subject breakdown</h4>
          {Object.entries(focusHistory.reduce<Record<string,number>>((acc,item)=>{const key=item.subject||'General study';acc[key]=(acc[key]||0)+item.durationSeconds;return acc;},{})).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([subject,seconds])=><div key={subject} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2"><span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{subject}</span><span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{Math.floor(seconds/60)}m</span></div>)}
          {focusHistory.length===0&&<p className="text-xs text-slate-500">Subject insights appear after your first saved session.</p>}
        </div>
        <div className="flex items-center justify-between gap-2"><h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">Recent sessions</h4><button onClick={()=>{const blob=new Blob([JSON.stringify({product:'Course Mate Focus History',exportedAt:new Date().toISOString(),sessions:focusHistory},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`course-mate-focus-history-${today()}.json`;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1200);}} className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">Export history</button></div>
        {focusHistory.length===0?<p className="text-xs text-slate-500">Your saved study sessions will appear here.</p>:<div className="space-y-2">{focusHistory.slice(0,10).map(item=><div key={item.id} className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3"><div className="min-w-0 flex-1"><p className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.subject||'General study'} · {Math.floor(item.durationSeconds/60)}m {item.durationSeconds%60}s</p><p className="text-[10px] text-slate-500">{new Date(item.startedAt).toLocaleString()} · {item.status}</p></div><button onClick={()=>deleteFocusRecord(item.id)} aria-label="Delete focus session" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"><Trash2 className="w-4 h-4"/></button></div>)}</div>}
      </div>
    </section>}

    {section==='reminders' && <section className="space-y-4"><div><h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Academic Reminder Centre</h2><p className="text-xs text-slate-500">Keep deadlines and important dates in one place. Reminders are saved locally.</p></div>
      {nextReminder && <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-3 text-xs"><span className="font-bold text-indigo-700 dark:text-indigo-300">Next up · {nextReminder.date}</span><p className="mt-1 font-semibold text-slate-800 dark:text-white">{nextReminder.title}</p></div>}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"><input value={reminderTitle} onChange={e=>setReminderTitle(e.target.value)} placeholder="e.g. Submit assignment" className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"/><input type="date" value={reminderDate} onChange={e=>setReminderDate(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"/><input type="time" value={reminderTime} onChange={e=>setReminderTime(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"/><div className="flex gap-2"><select value={reminderCategory} onChange={e=>setReminderCategory(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 text-xs"><option>Academic</option><option>Exam</option><option>Personal</option><option>Registration</option></select><button onClick={addReminder} disabled={!reminderTitle.trim()} className="rounded-lg bg-indigo-600 text-white px-3 disabled:opacity-40">{editingReminderId ? <CheckCircle2 className="w-4 h-4"/> : <Plus className="w-4 h-4"/>}</button></div></div>
      <div className="space-y-2">{reminders.length===0?<div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">No personal reminders yet. Add an important date above.</div>:reminders.map(r=><div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center gap-3"><button onClick={()=>setReminders(items=>items.map(x=>x.id===r.id?{...x,done:!x.done}:x))} aria-label={r.done?'Mark reminder open':'Mark reminder complete'}>{r.done?<CheckCircle2 className="w-5 h-5 text-emerald-500"/>:<Circle className="w-5 h-5 text-slate-400"/>}</button><div className="min-w-0 flex-1"><p className={`text-xs font-bold ${r.done?'line-through text-slate-400':'text-slate-800 dark:text-white'}`}>{r.title}</p><p className="text-[10px] text-slate-500">{r.date} · {r.time || 'Time not set'} · {r.category}{r.date < today() && !r.done ? ' · Overdue' : ''}</p></div><button onClick={()=>{setEditingReminderId(r.id);setReminderTitle(r.title);setReminderDate(r.date);setReminderTime(r.time || '09:00');setReminderCategory(r.category);}} aria-label="Edit reminder" className="p-2 text-slate-400 hover:text-indigo-500"><span className="text-[10px] font-bold">Edit</span></button><button onClick={()=>setReminders(items=>items.filter(x=>x.id!==r.id))} aria-label="Delete reminder" className="p-2 text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4"/></button></div>)}</div>
    </section>}

    {section==='reset' && <section className="space-y-4"><div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/40 dark:to-slate-900 p-5"><p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-300">2027 Academic Reset</p><h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">Small goals. Steady progress.</h2><p className="text-xs text-slate-500 mt-1">Choose intentions that are specific and realistic for your semester.</p></div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"><input value={goalTitle} onChange={e=>setGoalTitle(e.target.value)} placeholder="Add a goal, e.g. Review lecture notes weekly" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"/><input value={goalDetail} onChange={e=>setGoalDetail(e.target.value)} placeholder="Why it matters or the first small step (optional)" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"/><div className="grid grid-cols-1 sm:grid-cols-3 gap-2"><select value={goalCategory} onChange={e=>setGoalCategory(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"><option>Academic</option><option>Personal</option><option>Finance</option><option>Wellbeing</option><option>Career</option></select><select value={goalPriority} onChange={e=>setGoalPriority(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"><option>Low</option><option>Medium</option><option>High</option></select><input type="date" value={goalTargetDate} onChange={e=>setGoalTargetDate(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"/></div><button onClick={addGoal} disabled={!goalTitle.trim()} className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-xs font-bold disabled:opacity-40">{editingGoalId ? 'Save goal' : 'Add goal'}</button></div>
      <div className="space-y-2">{goals.length===0?<p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">Your 2027 goals will appear here.</p>:goals.map(g=><div key={g.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-start gap-3"><button onClick={()=>setGoals(items=>items.map(x=>x.id===g.id?{...x,done:!x.done}:x))} className="mt-0.5">{g.done?<CheckCircle2 className="w-5 h-5 text-emerald-500"/>:<Circle className="w-5 h-5 text-slate-400"/>}</button><div className="flex-1"><p className={`text-xs font-bold ${g.done?'line-through text-slate-400':'text-slate-800 dark:text-white'}`}>{g.title}</p>{g.detail&&<p className="text-[10px] text-slate-500 mt-1">{g.detail}</p>}<p className="text-[10px] text-slate-400 mt-1">{g.category || 'Academic'} · {g.priority || 'Medium'} priority{g.targetDate ? ` · Target ${g.targetDate}` : ''}</p></div><button onClick={()=>{setEditingGoalId(g.id);setGoalTitle(g.title);setGoalDetail(g.detail);setGoalCategory(g.category || 'Academic');setGoalPriority(g.priority || 'Medium');setGoalTargetDate(g.targetDate || '');}} aria-label="Edit goal" className="text-slate-400 hover:text-indigo-500 text-[10px] font-bold">Edit</button><button onClick={()=>setGoals(items=>items.filter(x=>x.id!==g.id))} aria-label="Delete goal" className="text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4"/></button></div>)}</div>
    </section>}

    {section==='checklist' && <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2"><div><h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Back-to-Campus Checklist</h2><p className="text-xs text-slate-500">Add, edit, complete or remove your own preparation tasks.</p></div><span className="text-xs font-black text-indigo-600 dark:text-indigo-400 tabular-nums">{completedChecklist}/{checklist.length}</span></div>
      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div className="h-full rounded-full bg-indigo-500 transition-all" style={{width:`${checklist.length ? completedChecklist/checklist.length*100 : 0}%`}}/></div>
      <form onSubmit={e=>{e.preventDefault();const label=checklistDraft.trim();if(!label)return;setChecklist(items=>[...items,{id:uid(),label,done:false}]);setChecklistDraft('');setNotice('Checklist item added.')}} className="flex gap-2"><input value={checklistDraft} onChange={e=>setChecklistDraft(e.target.value)} placeholder="Add a campus preparation task…" className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2.5 text-xs"/><button type="submit" disabled={!checklistDraft.trim()} className="rounded-xl bg-indigo-600 text-white px-3 py-2 text-xs font-bold disabled:opacity-40"><Plus className="w-4 h-4"/></button></form>
      <div className="space-y-1">{checklist.length===0?<p className="py-5 text-center text-xs text-slate-500">Your checklist is empty. Add your first task above.</p>:checklist.map(item=><div key={item.id} className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 py-2 last:border-0"><button onClick={()=>setChecklist(items=>items.map(v=>v.id===item.id?{...v,done:!v.done}:v))} className="shrink-0" aria-label={item.done?'Mark incomplete':'Mark complete'}>{item.done?<CheckCircle2 className="w-5 h-5 text-emerald-500"/>:<Circle className="w-5 h-5 text-slate-300"/>}</button>{editingChecklistId===item.id?<form className="flex flex-1 gap-2" onSubmit={e=>{e.preventDefault();const label=editingChecklistLabel.trim();if(label)setChecklist(items=>items.map(v=>v.id===item.id?{...v,label}:v));setEditingChecklistId(null);}}><input autoFocus value={editingChecklistLabel} onChange={e=>setEditingChecklistLabel(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1.5 text-xs"/><button className="text-xs font-bold text-emerald-600">Save</button><button type="button" onClick={()=>setEditingChecklistId(null)} className="text-xs text-slate-400">Cancel</button></form>:<><span className={`flex-1 text-xs ${item.done?'line-through text-slate-400':'text-slate-700 dark:text-slate-200'}`}>{item.label}</span><button onClick={()=>{setEditingChecklistId(item.id);setEditingChecklistLabel(item.label);}} className="p-1.5 text-slate-400 hover:text-indigo-500" aria-label="Edit task"><span className="text-[10px] font-bold">Edit</span></button><button onClick={()=>setChecklist(items=>items.filter(v=>v.id!==item.id))} className="p-1.5 text-slate-400 hover:text-rose-500" aria-label="Delete task"><Trash2 className="w-4 h-4"/></button></>}</div>)}</div>
      <div className="flex flex-wrap gap-3"><button onClick={()=>setChecklist(makeDefaultChecklist())} className="text-[10px] font-bold text-slate-500 inline-flex items-center gap-1"><RotateCcw className="w-3 h-3"/>Restore starter list</button><button onClick={()=>setChecklist(items=>items.map(v=>({...v,done:false})))} className="text-[10px] font-bold text-slate-500">Clear completed marks</button></div>
    </section>}

    {section==='wrapped' && <section className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-emerald-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 p-5 sm:p-7">
        <div className="absolute -right-8 -top-10 h-44 w-44 rounded-full bg-emerald-300/20 blur-3xl"/><div className="relative"><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.22em] text-emerald-700 dark:text-emerald-300"><Sparkles className="h-4 w-4"/> Your year, your story</div><h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-slate-950 dark:text-white">Campus <span className="text-emerald-700 dark:text-emerald-300">Wrapped.</span></h2><p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">A personal year-in-review built from your real Course Mate activity and the reflections you choose to share.</p></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{([{key:'highlight',label:'A highlight from my year',placeholder:'Something meaningful that happened…'},{key:'proud',label:'Something I am proud of',placeholder:'A moment, project or achievement…'},{key:'lesson',label:'One lesson I learned',placeholder:'Something I understand better now…'},{key:'next',label:'My next academic intention',placeholder:'What I want to carry forward…'}] as const).map(f=><label key={f.key} className="text-xs font-bold text-slate-700 dark:text-slate-200">{f.label}<textarea value={wrapped[f.key]} onChange={e=>setWrapped(w=>({...w,[f.key]:e.target.value}))} placeholder={f.placeholder} rows={3} className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm font-normal text-slate-900 dark:text-slate-100 placeholder:text-slate-400"/></label>)}</div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Choose your poster edition</h3><p className="text-[11px] text-slate-500">Both editions automatically match your active appearance and seasonal theme.</p></div><span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">1080 × 1920 PNG</span></div><div className="grid grid-cols-2 gap-2"><button onClick={()=>setWrappedEdition('signature')} className={`rounded-xl border p-3 text-left transition-colors ${wrappedEdition==='signature'?'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30':'border-slate-200 dark:border-slate-700'}`}><span className="block text-xs font-extrabold text-slate-900 dark:text-white">Signature Edition</span><span className="mt-1 block text-[10px] text-slate-500">Editorial, elegant and refined</span></button><button onClick={()=>setWrappedEdition('social')} className={`rounded-xl border p-3 text-left transition-colors ${wrappedEdition==='social'?'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30':'border-slate-200 dark:border-slate-700'}`}><span className="block text-xs font-extrabold text-slate-900 dark:text-white">Social Edition</span><span className="mt-1 block text-[10px] text-slate-500">Bolder stats and punchier type</span></button></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[{label:'Focus sessions',value:focusHistory.length},{label:'Study time',value:`${Math.floor(totalFocusSeconds/3600)}h ${Math.floor(totalFocusSeconds%3600/60)}m`},{label:'Goals achieved',value:`${goals.filter(g=>g.done).length}/${goals.length}`},{label:'Checklist',value:`${checklist.length?Math.round(completedChecklist/checklist.length*100):0}%`}].map(item=><div key={item.label} className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3"><p className="text-[10px] text-slate-500">{item.label}</p><p className="mt-1 text-lg font-black text-slate-900 dark:text-white tabular-nums">{item.value}</p></div>)}</div><div className="flex flex-wrap gap-2"><button onClick={previewWrapped} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">Preview poster</button><button onClick={downloadWrappedPng} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"><Download className="mr-1 inline h-4 w-4"/>Download PNG</button><button onClick={shareWrappedPng} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"><Share2 className="mr-1 inline h-4 w-4"/>Share poster</button><button onClick={shareWrapped} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">Share text</button><button onClick={downloadWrapped} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">Download TXT</button></div><p className="text-[10px] text-slate-400">Only recorded focus time, saved goals, checklist progress and your own reflections appear. No grades or achievements are fabricated.</p></div>
      {wrappedPreview && <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Campus Wrapped poster preview"><div className="relative flex max-h-full w-full max-w-lg flex-col items-center gap-3"><button onClick={()=>{URL.revokeObjectURL(wrappedPreview);setWrappedPreview(null);}} className="absolute -right-1 -top-1 z-10 rounded-full bg-white p-2 text-slate-900 shadow-lg" aria-label="Close poster preview"><X className="h-5 w-5"/></button><img src={wrappedPreview} alt="Campus Wrapped poster preview" className="max-h-[82dvh] w-auto max-w-full rounded-xl object-contain shadow-2xl"/><button onClick={downloadWrappedPng} className="rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-slate-900">Download this poster</button></div></div>}
    </section>}

    {section==='resources' && <section className="space-y-4"><div><h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Academic Resources & Offline Pack</h2><p className="text-xs text-slate-500">Find learning resources and keep a personal copy of important Course Mate information.</p></div>
      <a href="https://funaab101.xyz" target="_blank" rel="noreferrer" className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 p-4 flex items-center gap-3 hover:border-indigo-400 transition-colors"><div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center"><GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-300"/></div><div className="flex-1"><p className="text-xs font-extrabold text-slate-900 dark:text-white">FUNAAB 101 · Campus Guide</p><p className="text-[10px] text-slate-500">Partner resource for campus guides and student information</p></div><ExternalLink className="w-4 h-4 text-slate-400"/></a>
      <a href={OFFICIAL_METADATA.directionServiceUrl} target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3 hover:border-emerald-400 transition-colors"><div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center"><ExternalLink className="w-5 h-5 text-emerald-600"/></div><div className="flex-1"><p className="text-xs font-extrabold text-slate-900 dark:text-white">GetDirections · Campus directions</p><p className="text-[10px] text-slate-500">Open GetDirections for campus navigation assistance</p></div><ExternalLink className="w-4 h-4 text-slate-400"/></a>
      <a href="https://funaab.edu.ng/opencourseware/" target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3 hover:border-indigo-300 transition-colors"><div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center"><BookOpen className="w-5 h-5 text-emerald-600"/></div><div className="flex-1"><p className="text-xs font-extrabold text-slate-900 dark:text-white">FUNAAB OpenCourseWare</p><p className="text-[10px] text-slate-500">Official university learning materials and course resources</p></div><ExternalLink className="w-4 h-4 text-slate-400"/></a>
      <div className="grid grid-cols-2 gap-2">{[{label:'Updates',href:'https://www.funaab101.xyz/updates',description:"What's happening at FUNAAB?"},{label:'E-Library',href:'https://www.funaab101.xyz/e-library',description:'Explore digital library resources'}].map(item=><a key={item.label} href={item.href} target="_blank" rel="noreferrer" className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-4 text-center hover:border-indigo-300 transition-colors"><span className="block text-xs font-extrabold text-slate-800 dark:text-slate-100">{item.label}</span><span className="mt-1 block text-[10px] text-slate-500">{item.description}</span><ExternalLink className="w-3 h-3 mx-auto mt-2 text-slate-400"/></a>)}</div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"><div className="flex items-center gap-2"><WifiOff className="w-5 h-5 text-indigo-500"/><div><p className="text-xs font-extrabold text-slate-900 dark:text-white">Offline Academic Pack</p><p className="text-[10px] text-slate-500">Export a personal copy of your profile, course selections, timetable and saved tools.</p></div></div><button onClick={exportPack} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 text-white px-4 py-2.5 text-xs font-bold"><Download className="w-4 h-4"/>Export my academic pack</button><p className="text-[10px] text-slate-400">Your export stays on your device unless you choose to share it. The app's installed offline shell remains available separately.</p></div>
    </section>}
  </div>;
};
