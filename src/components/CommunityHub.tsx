import React, { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, Instagram, Linkedin, Github, MessageCircle, Music2, X, Globe, Users, Sparkles } from 'lucide-react';

export const COMMUNITY_RELEASE_ID = 'community-launch-2026-12-v1';
export const COMMUNITY_DISMISSAL_KEY = `coursemate_announcement_dismissed_${COMMUNITY_RELEASE_ID}`;
export const COMMUNITY_WHATSAPP = 'https://chat.whatsapp.com/LmtJgbhrxDR3wdOwBq84yq';

const courseMateLinks = [
  { label: 'Instagram', handle: '@coursemateunaab', href: 'https://www.instagram.com/coursemateunaab', icon: Instagram },
  { label: 'X', handle: '@coursemateunaab', href: 'https://x.com/coursemateunaab', icon: X },
];
const initiativeLinks = [
  { label: 'X', handle: '@siscoinitiative', href: 'https://x.com/siscoinitiative', icon: X },
  { label: 'LinkedIn', handle: 'The Sisco Initiative', href: 'https://www.linkedin.com/company/thesiscoinitiative/', icon: Linkedin },
  { label: 'TikTok', handle: '@thesiscoinitiative', href: 'https://www.tiktok.com/@thesiscoinitiative', icon: Music2 },
];
const developerLinks = [
  { label: 'LinkedIn', handle: 'Sisco Ask', href: 'https://linkedin.com/in/siscoask', icon: Linkedin },
  { label: 'GitHub', handle: 'siscoask', href: 'https://github.com/siscoask', icon: Github },
  { label: 'X', handle: '@siscoask', href: 'https://x.com/siscoask', icon: X },
  { label: 'TikTok', handle: '@siscoask', href: 'https://tiktok.com/@siscoask', icon: Music2 },
  { label: 'Portfolio', handle: 'siscoask.vercel.app', href: 'https://siscoask.vercel.app', icon: Globe },
];

type SocialLink = { label: string; handle: string; href: string; icon: LucideIcon };
function LinkGroup({ title, links }: { title: string; links: SocialLink[] }) {
  return <div className="space-y-2">
    <p className="text-[10px] font-black uppercase tracking-[.16em] text-slate-500 dark:text-slate-400">{title}</p>
    <div className="flex flex-wrap gap-2">
      {links.map(({ label, handle, href, icon: Icon }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700">
        <Icon className="h-3.5 w-3.5"/><span>{label}</span><span className="text-slate-400">{handle}</span><ArrowUpRight className="h-3 w-3"/>
      </a>)}
    </div>
  </div>;
}

export function CommunityInviteCard({ onOpen }: { onOpen: () => void }) {
  return <section className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-gradient-to-r from-emerald-50 via-white to-teal-50 dark:from-emerald-950/35 dark:via-slate-900 dark:to-teal-950/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
    <div className="flex items-start gap-3 min-w-0">
      <span className="h-10 w-10 shrink-0 rounded-xl bg-emerald-600 text-white flex items-center justify-center"><Users className="h-5 w-5"/></span>
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-[.16em] text-emerald-700 dark:text-emerald-400">CourseMate community</p>
        <h3 className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">Your CourseMate people are here.</h3>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">Connect with fellow students, catch important updates and stay in the loop.</p>
        <p className="mt-2 text-[9px] text-slate-500 dark:text-slate-400">A product of The Sisco Initiative · Developer: Sisco Ask</p>
      </div>
    </div>
    <div className="flex flex-wrap gap-2 shrink-0">
      <a href={COMMUNITY_WHATSAPP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2.5 text-[11px] font-bold text-white"><MessageCircle className="h-4 w-4"/>Join community</a>
      <button onClick={onOpen} className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 dark:border-emerald-800 px-3 py-2.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50">Explore socials <ArrowUpRight className="h-3.5 w-3.5"/></button>
    </div>
  </section>;
}

export function AcademicCommunityInvite() {
  return <a href={COMMUNITY_WHATSAPP} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-3 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors">
    <span className="flex items-center gap-2.5 min-w-0"><span className="h-8 w-8 shrink-0 rounded-lg bg-emerald-600 text-white flex items-center justify-center"><MessageCircle className="h-4 w-4"/></span><span className="min-w-0"><span className="block text-[11px] font-extrabold text-slate-900 dark:text-white">Study better together.</span><span className="block text-[10px] text-slate-600 dark:text-slate-300">Meet fellow CourseMate students in our WhatsApp community.</span></span></span>
    <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"/>
  </a>;
}

export function CommunityAnnouncementModal({ onClose }: { onClose: () => void }) {
  const [showConnections, setShowConnections] = useState(false);
  return <div className="cm-community-overlay fixed inset-0 z-[180] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="cm-community-dialog relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="community-announcement-title">
      <button onClick={onClose} aria-label="Close announcement" className="absolute right-3 top-3 z-10 rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><X className="h-4 w-4"/></button>
      <div className="rounded-t-3xl bg-gradient-to-br from-[#142d4e] via-[#183c5d] to-[#11664e] p-5 sm:p-7 text-white">
        <div className="flex items-center gap-2 text-[9px] font-black tracking-[.2em] text-emerald-200"><Sparkles className="h-3.5 w-3.5"/>COURSEMATE FUNAAB <span className="rounded-full bg-white/15 px-2 py-1 tracking-wider">NEW RELEASE</span></div>
        <h2 id="community-announcement-title" className="mt-4 max-w-md text-2xl sm:text-3xl font-black leading-tight tracking-tight">Campus life just got more connected.</h2>
        <p className="mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-blue-100">Your university experience, organised in one place. And now, there's a community to experience it with.</p>
      </div>
      <div className="space-y-5 p-4 sm:p-6">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/25 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300"><Users className="h-5 w-5"/><span className="text-[10px] font-black uppercase tracking-[.16em]">The CourseMate community</span></div>
          <h3 className="mt-2 text-lg font-black text-slate-900 dark:text-white">Don't do campus alone.</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">Connect with fellow students, get important CourseMate updates and stay in the loop.</p>
          <a href={COMMUNITY_WHATSAPP} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-3 text-xs font-extrabold text-white"><MessageCircle className="h-4 w-4"/>Join the CourseMate WhatsApp Community <ArrowUpRight className="h-4 w-4"/></a>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-xs font-extrabold text-slate-900 dark:text-white">Stay connected with CourseMate</p><p className="text-[10px] text-slate-500 dark:text-slate-400">Follow our official channels for updates.</p></div>
          <div className="flex gap-2">{courseMateLinks.map(({ label, href, icon: Icon }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer" aria-label={`CourseMate on ${label}`} className="rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"><Icon className="h-4 w-4"/></a>)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 sm:p-4">
          <p className="text-[10px] font-black uppercase tracking-[.15em] text-slate-500 dark:text-slate-400">Behind CourseMate</p>
          <p className="mt-2 text-xs font-extrabold text-slate-900 dark:text-white">A product of The Sisco Initiative.</p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">Developer: Sisco Ask.</p>
          <p className="mt-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">Learn. Create. Earn.</p>
          <button onClick={() => setShowConnections((value) => !value)} className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline">{showConnections ? 'Hide social profiles' : 'Meet the people behind CourseMate'} <ArrowUpRight className="h-3 w-3"/></button>
          {showConnections && <div className="mt-4 space-y-4 border-t border-slate-200 dark:border-slate-700 pt-4"><LinkGroup title="CourseMate" links={courseMateLinks}/><LinkGroup title="The Sisco Initiative" links={initiativeLinks}/><LinkGroup title="Developer · Sisco Ask" links={developerLinks}/></div>}
        </div>
        <button onClick={onClose} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">Continue to CourseMate</button>
      </div>
    </section>
  </div>;
}
