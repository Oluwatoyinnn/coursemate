import React from 'react';
import { CalendarDays, MoonStar, Sun } from 'lucide-react';

type Mode = 'auto' | 'christmas' | 'newyear' | 'classic';
interface Props { mode: Mode; effectsEnabled: boolean; onModeChange: (mode: Mode) => void; onEffectsChange: (enabled: boolean) => void; }

export const SeasonalModeSettings: React.FC<Props> = ({ mode, effectsEnabled, onModeChange, onEffectsChange }) => (
  <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
    <div className="flex items-start justify-between gap-3">
      <div><div className="flex items-center gap-2"><span aria-hidden="true" className="text-base">🎄</span><h3 className="text-sm font-bold text-slate-900 dark:text-white">Seasonal Mode</h3><span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[9px] font-black">FREE</span></div><p className="text-[11px] text-slate-500 mt-1">A temporary seasonal skin. Your Course Mate layout and academic data stay the same.</p></div>
      <span aria-hidden="true" className="text-2xl shrink-0">🤶</span>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {([{id:'auto',label:'Automatic',hint:'Follows season',icon:CalendarDays},{id:'christmas',label:'Christmas',hint:'Santa red & evergreen',icon:CalendarDays},{id:'newyear',label:'New Year',hint:'Midnight & stars',icon:MoonStar},{id:'classic',label:'Classic',hint:'Original look',icon:Sun}] as const).map(item=>{const Icon=item.icon;return <button key={item.id} onClick={()=>onModeChange(item.id)} className={`rounded-xl border p-3 text-left transition-colors ${mode===item.id?'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40':'border-slate-200 dark:border-slate-800 hover:border-slate-300'}`}>{item.id==='christmas'?<span className="block text-xl mb-1.5" aria-hidden="true">🎅</span>:<Icon className={`w-4 h-4 mb-2 ${mode===item.id?'text-indigo-600 dark:text-indigo-300':'text-slate-400'}`}/>}<p className="text-[11px] font-extrabold text-slate-900 dark:text-white">{item.label}</p><p className="text-[9px] text-slate-500 mt-0.5">{item.hint}</p></button>})}
    </div>
    <div className="rounded-xl bg-slate-50 dark:bg-slate-950/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p className="text-xs font-bold text-slate-800 dark:text-slate-200">Ambient star effects</p><p className="text-[10px] text-slate-500">Gentle festive stars, with no sound or snowfall. Respects reduced-motion settings.</p></div><button onClick={()=>onEffectsChange(!effectsEnabled)} aria-pressed={effectsEnabled} className={`rounded-full px-3 py-2 text-[10px] font-bold ${effectsEnabled?'bg-indigo-600 text-white':'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>{effectsEnabled?'Effects on':'Effects off'}</button></div>
    <p className="text-[10px] leading-relaxed text-slate-400">Automatic schedule: Christmas through 30 December 2026 · New Year from 31 December 2026 through 9 January 2027 · Classic from 10 January 2027. You can override this at any time.</p>
  </section>
);
