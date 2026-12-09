import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, BookOpen, CalendarDays, CheckCircle2, Clock3, Edit3, MapPin, Plus, RotateCcw, Search, Settings2, Trash2, X } from 'lucide-react';
import examData from '../data/examTimetables.json';
import { COURSE_CATALOG } from '../data/timetable';
import { ExamScheduleEdits, UserProfile } from '../types';

type ExamType = 'ecat' | 'eexam' | 'written';
type ExamEntry = { id: string; type: ExamType; date: string; course: string; courseKey: string; classSize: number | null; startTime: string; endTime: string; venue: string; source: string };
type ExamView = 'mine' | ExamType;
const allEntries = Object.values((examData as any).schedules).flat() as ExamEntry[];
const typeLabels: Record<ExamType, string> = { ecat: 'eCAT', eexam: 'e-Examination', written: 'Written exam' };
const typeStyles: Record<ExamType, string> = {
  ecat: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900',
  eexam: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900',
  written: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
};
const cleanCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
const courseTokens = (value: string) => (value.toUpperCase().match(/[A-Z]{2,6}\s*\d{3,4}/g) || []).map(cleanCode);
const matchesPreferredStream = (entry: ExamEntry, preferences?: Record<string, string>) => {
  const group = entry.course.match(/(?:^|[\s-])([AB])$/i)?.[1]?.toUpperCase();
  if (!group || !preferences) return true;
  const tokens = courseTokens(entry.course);
  const selected = Object.entries(preferences).find(([code]) => tokens.includes(cleanCode(code)))?.[1]?.toUpperCase();
  return !selected || selected === group;
};
const getLagosDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};
const fmtDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });
const fmtTime = (time: string) => {
  if (!time) return 'Time not stated';
  const [h, m] = time.split(':').map(Number);
  return new Date(Date.UTC(2020, 0, 1, h, m)).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
};
const toTimeInput = (time: string) => time || '';
const EMPTY_EDITS: ExamScheduleEdits = { hidden: [], edited: {} };

interface ExamsPageProps {
  userProfile: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
  suggestedCourseCodes: string[];
  compact?: boolean;
}

export const ExamsPage: React.FC<ExamsPageProps> = ({ userProfile, onUpdateProfile, suggestedCourseCodes, compact = false }) => {
  const [view, setView] = useState<ExamView>('mine');
  const [query, setQuery] = useState('');
  const [showPast, setShowPast] = useState(false);
  const [editingCourses, setEditingCourses] = useState(false);
  const [courseInput, setCourseInput] = useState('');
  const [editingEntry, setEditingEntry] = useState<ExamEntry | null>(null);
  useEffect(() => {
    if (!editingEntry) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setEditingEntry(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); };
  }, [editingEntry]);
  const [form, setForm] = useState<Partial<ExamEntry>>({});
  const [showRemoved, setShowRemoved] = useState(false);

  const courseCodes = userProfile.examCourseCodes ?? (userProfile.selectedCourseCodes?.length ? userProfile.selectedCourseCodes : suggestedCourseCodes);
  const rawEdits = userProfile.examEdits ?? EMPTY_EDITS;
  const edits: ExamScheduleEdits = { hidden: rawEdits.hidden || [], edited: rawEdits.edited || {} };
  const enrolled = useMemo(() => courseCodes.flatMap(courseTokens).filter(Boolean), [courseCodes]);
  const effectiveEntries = useMemo(() => allEntries
    .filter((entry) => !edits.hidden.includes(entry.id))
    .map((entry) => edits.edited[entry.id] ? { ...entry, ...edits.edited[entry.id] } : entry), [edits]);
  const matched = useMemo(() => effectiveEntries.filter((entry) => {
    const original = allEntries.find((source) => source.id === entry.id);
    const tokens = [...courseTokens(entry.course), ...courseTokens(original?.course || '')];
    return enrolled.some((code) => tokens.includes(code)) && matchesPreferredStream(entry, userProfile.streamPreferences);
  }), [effectiveEntries, enrolled, userProfile.streamPreferences]);
  const today = getLagosDate();
  const visible = useMemo(() => {
    let source = view === 'mine' ? matched : matched.filter((entry) => entry.type === view);
    if (!showPast) source = source.filter((entry) => entry.date >= today);
    if (query.trim()) {
      const q = query.toLowerCase();
      source = source.filter((entry) => `${entry.course} ${entry.venue} ${typeLabels[entry.type]}`.toLowerCase().includes(q));
    }
    return [...source].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.course.localeCompare(b.course));
  }, [view, matched, showPast, today, query]);
  const grouped = useMemo(() => visible.reduce<Record<string, ExamEntry[]>>((acc, entry) => { (acc[entry.date] ||= []).push(entry); return acc; }, {}), [visible]);
  const courseOptions = useMemo(() => [...new Set(COURSE_CATALOG.map((course: any) => course.code as string))].sort(), []);
  const courseSuggestions = courseOptions.filter((code) => cleanCode(code).includes(cleanCode(courseInput)) && courseInput.trim() && !courseCodes.some((item) => cleanCode(item) === cleanCode(code))).slice(0, 8);
  const conflicts = useMemo(() => {
    const found: { a: ExamEntry; b: ExamEntry }[] = [];
    for (let i = 0; i < matched.length; i++) for (let j = i + 1; j < matched.length; j++) {
      const a = matched[i], b = matched[j];
      if (a.date !== b.date || !a.startTime || !a.endTime || !b.startTime || !b.endTime) continue;
      if (a.startTime < b.endTime && b.startTime < a.endTime) found.push({ a, b });
    }
    return found;
  }, [matched]);
  const setEdits = (next: ExamScheduleEdits) => onUpdateProfile({ ...userProfile, examEdits: next });
  const saveCourseCodes = (next: string[], customized = true) => onUpdateProfile({ ...userProfile, examCourseCodes: next, examCoursesCustomized: customized });
  const addCourse = (raw: string) => {
    const cleaned = raw.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!cleaned || !/[A-Z]{2,6}\s*\d{3,4}/.test(cleaned) || courseCodes.some((c) => cleanCode(c) === cleanCode(cleaned))) return;
    saveCourseCodes([...courseCodes, cleaned]);
    setCourseInput('');
  };
  const openEdit = (entry: ExamEntry) => {
    setEditingEntry(entry);
    setForm({ ...entry });
  };
  const saveEntry = () => {
    if (!editingEntry || !form.course?.trim() || !form.date || !form.startTime) return;
    const next = { ...edits.edited, [editingEntry.id]: {
      course: form.course.trim().toUpperCase(), date: form.date, startTime: form.startTime,
      endTime: form.endTime || '', venue: form.venue?.trim() || '', classSize: form.classSize ?? null,
    } };
    setEdits({ ...edits, edited: next });
    setEditingEntry(null);
  };
  const removeEntry = (entry: ExamEntry) => setEdits({ ...edits, hidden: [...new Set([...edits.hidden, entry.id])] });
  const resetEntry = (entry: ExamEntry) => {
    const next = { ...edits.edited }; delete next[entry.id];
    setEdits({ ...edits, edited: next, hidden: edits.hidden.filter((id) => id !== entry.id) });
  };
  const restoreRemoved = () => setEdits({ ...edits, hidden: [] });

  return <div className={`space-y-5 ${compact ? 'pt-4' : 'pb-12 animate-in fade-in duration-200'}`}>
    {!compact && <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-indigo-600 dark:text-indigo-400"><CalendarDays className="w-3.5 h-3.5" /> Your academic assessment hub</div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">My Examination Timetable</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">2026/2027 First Semester · TIMTEC schedules</p>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">{userProfile.collegeId || 'College not set'} · {userProfile.departmentId || 'Department not set'} · {userProfile.level || '100'}L</p>
      </div>
      <button onClick={() => setEditingCourses(!editingCourses)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 dark:border-indigo-900 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"><Settings2 className="w-3.5 h-3.5" /> Edit my exam courses</button>
    </div>}
    {compact && <div className="flex items-center justify-between gap-2"><div><h2 className="text-base font-extrabold text-slate-900 dark:text-white">My examination schedule</h2><p className="text-[11px] text-slate-500 dark:text-slate-400">Only exams matching your selected courses</p></div><button onClick={() => setEditingCourses(!editingCourses)} className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">Edit courses</button></div>}

    <div className="grid grid-cols-2 gap-2">
      <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/25 p-3"><div className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">Matched examinations</div><div className="text-2xl font-extrabold text-indigo-950 dark:text-white">{matched.length}</div><div className="text-[10px] text-indigo-700/70 dark:text-indigo-300/70">From your selected courses</div></div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-3"><div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Confirmed time overlaps</div><div className="text-2xl font-extrabold text-slate-900 dark:text-white">{conflicts.length}</div><div className="text-[10px] text-slate-500 dark:text-slate-400">Only where both durations are published</div></div>
    </div>

    {editingCourses && <section className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/20 p-4 space-y-3">
      <div><h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Your examination courses</h2><p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Suggested from your saved college, department, level and Course Mate course profile. Changes here affect exam matching only, not your lecture timetable.</p></div>
      <div className="flex gap-2"><input value={courseInput} onChange={(e) => setCourseInput(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && addCourse(courseInput)} placeholder="Add a course e.g. CYB 113" className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"/><button onClick={() => addCourse(courseInput)} className="rounded-xl bg-indigo-600 text-white px-3 py-2 text-xs font-bold"><Plus className="w-4 h-4"/></button></div>
      {courseSuggestions.length > 0 && <div className="flex flex-wrap gap-1.5">{courseSuggestions.map((code) => <button key={code} onClick={() => addCourse(code)} className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">+ {code}</button>)}</div>}
      <div className="flex flex-wrap gap-1.5">{courseCodes.map((code) => <span key={code} className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">{code}<button onClick={() => saveCourseCodes(courseCodes.filter((item) => item !== code))} aria-label={`Remove ${code}`} className="text-slate-400 hover:text-rose-500"><X className="w-3 h-3"/></button></span>)}</div>
      <div className="flex items-center justify-between gap-2"><p className="text-[10px] text-slate-500 dark:text-slate-400">{courseCodes.length} courses in your exam profile</p><button onClick={() => saveCourseCodes(suggestedCourseCodes, false)} className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">Restore suggested courses</button></div>
    </section>}

    {conflicts.length > 0 && <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-1"><div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200"><AlertTriangle className="w-4 h-4"/> Potential exam clashes detected</div>{conflicts.slice(0, 4).map(({ a, b }) => <p key={`${a.id}-${b.id}`} className="text-[11px] text-amber-900/80 dark:text-amber-200/80">{fmtDate(a.date)}: {a.course} overlaps {b.course}. Check the TIMTEC source schedule.</p>)}</div>}

    <div className="flex flex-col sm:flex-row gap-2">
      <div className="relative flex-1"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your course, venue or exam type" className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 pl-9 pr-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"/></div>
      <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} className="accent-indigo-600"/> Include past exams</label>
    </div>
    <div className="flex gap-1.5 overflow-x-auto pb-1">{([{ id: 'mine', label: 'All my exams' }, { id: 'ecat', label: 'eCAT' }, { id: 'eexam', label: 'e-Examination' }, { id: 'written', label: 'Written' }] as { id: ExamView; label: string }[]).map((item) => <button key={item.id} onClick={() => setView(item.id)} className={`shrink-0 rounded-lg px-3 py-2 text-[11px] font-bold transition-colors ${view === item.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'}`}>{item.label}</button>)}</div>

    {visible.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-7 text-center"><BookOpen className="w-7 h-7 mx-auto text-slate-400 mb-2"/><h3 className="text-sm font-bold text-slate-800 dark:text-white">{matched.length ? 'No exams match this filter' : 'No matching exams yet'}</h3><p className="text-xs text-slate-500 mt-1">{matched.length ? 'Try another exam type or include past exams.' : 'Check your exam course list. You can add a course if it is missing from your saved profile.'}</p>{!matched.length && <button onClick={() => setEditingCourses(true)} className="mt-3 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white">Edit my exam courses</button>}</div>}

    <div className="space-y-5">{Object.entries(grouped).map(([date, items]) => <section key={date} className="space-y-2">
      <div className="flex items-center gap-2"><h2 className="text-xs font-extrabold text-slate-800 dark:text-white">{fmtDate(date)}</h2><span className="text-[10px] text-slate-400">{items.length} {items.length === 1 ? 'exam' : 'exams'}</span><div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800"/></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">{items.map((entry) => <article key={entry.id} className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-3.5 space-y-2 shadow-sm">
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="flex flex-wrap items-center gap-1.5"><span className={`rounded-md border px-1.5 py-0.5 text-[9px] font-extrabold ${typeStyles[entry.type]}`}>{typeLabels[entry.type]}</span>{edits.edited[entry.id] && <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400">Edited by you</span>}</div><h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">{entry.course}</h3></div><div className="text-right shrink-0"><div className="text-xs font-bold text-slate-800 dark:text-slate-100">{fmtTime(entry.startTime)}</div><div className="text-[10px] text-slate-400">{entry.endTime ? `to ${fmtTime(entry.endTime)}` : 'End time not published'}</div></div></div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400"><span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3"/>{entry.venue || 'Venue not stated in source'}</span>{entry.classSize != null && <span className="inline-flex items-center gap-1"><BookOpen className="w-3 h-3"/>Class size {entry.classSize.toLocaleString()}</span>}</div>
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-2"><span className="text-[9px] text-slate-400">{entry.type === 'eexam' ? 'TIMTEC lists start time only' : 'TIMTEC source entry'}</span><div className="flex items-center gap-2"><button onClick={() => openEdit(entry)} className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400"><Edit3 className="w-3 h-3"/>Edit</button><button onClick={() => removeEntry(entry)} className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-rose-500"><Trash2 className="w-3 h-3"/>Hide</button>{edits.edited[entry.id] && <button onClick={() => resetEntry(entry)} title="Restore original TIMTEC details" className="text-slate-400 hover:text-emerald-600"><RotateCcw className="w-3 h-3"/></button>}</div></div>
      </article>)}</div>
    </section>)}</div>

    {!compact && <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-3 space-y-2"><div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white"><CheckCircle2 className="w-4 h-4 text-emerald-600"/> TIMTEC source and verification</div><p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">Imported from the supplied TIMTEC 2026/2027 First Semester eCAT Final Copy, e-Examination Version 2 and Written Examination Version 2 PDFs. These entries are kept separate from your lecture timetable. Personal edits affect only your device and do not change TIMTEC's source data. Always check official university or TIMTEC announcements for revisions.</p><p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">Official university website: funaab.edu.ng</p></div>}

    {edits.hidden.length > 0 && !compact && <button onClick={() => setShowRemoved(!showRemoved)} className="text-[10px] font-bold text-slate-500 hover:text-indigo-600">{showRemoved ? 'Hide' : 'Show'} {edits.hidden.length} hidden source entries</button>}
    {showRemoved && <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-3"><span className="text-xs text-slate-500">Hidden exam entries are excluded from your personal view.</span><button onClick={restoreRemoved} className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Restore all</button></div>}

    {editingEntry && createPortal(<div className="fixed inset-0 z-[1000] bg-slate-950/65 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingEntry(null); }}><div role="dialog" aria-modal="true" aria-labelledby="exam-edit-title" className="w-full h-[100dvh] sm:h-auto sm:max-w-lg sm:rounded-3xl rounded-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl px-4 sm:px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-5 space-y-4 overflow-y-auto overscroll-contain">
      <div className="flex items-start justify-between gap-3"><div><h2 id="exam-edit-title" className="text-lg font-extrabold text-slate-900 dark:text-white">Edit my exam entry</h2><p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Your changes stay on this device. TIMTEC's original entry remains unchanged.</p></div><button onClick={() => setEditingEntry(null)} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-4 h-4"/></button></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Course<input value={form.course || ''} onChange={(e) => setForm({ ...form, course: e.target.value.toUpperCase() })} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm normal-case"/></label><label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Date<input type="date" value={form.date || ''} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm"/></label><label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Start time<input type="time" value={toTimeInput(form.startTime || '')} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm"/></label><label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">End time<input type="time" value={toTimeInput(form.endTime || '')} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm" placeholder="Optional"/></label><label className="sm:col-span-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Venue / location<input value={form.venue || ''} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm normal-case"/></label><label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Class size<input type="number" min="0" value={form.classSize ?? ''} onChange={(e) => setForm({ ...form, classSize: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm"/></label></div>
      <div className="flex gap-2"><button onClick={() => setEditingEntry(null)} className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300">Cancel</button><button onClick={saveEntry} disabled={!form.course?.trim() || !form.date || !form.startTime} className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">Save my changes</button></div>
    </div></div>, document.body)}
  </div>;
};
