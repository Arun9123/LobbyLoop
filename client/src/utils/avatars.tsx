export interface AvatarOption {
  id: string;
  label: string;
  bg: string;
  render: (className?: string) => JSX.Element;
}

export const AVATARS: AvatarOption[] = [
  {
    id: 'fox',
    label: 'Fox',
    bg: 'bg-orange-100 text-orange-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M6 7l6 5h8l6-5-2 13-8 7-8-7-2-13Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="12.5" cy="15.5" r="1.5" fill="currentColor" />
        <circle cx="19.5" cy="15.5" r="1.5" fill="currentColor" />
        <circle cx="16" cy="20" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'owl',
    label: 'Owl',
    bg: 'bg-indigo-100 text-indigo-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <rect x="7" y="7" width="18" height="18" rx="9" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
        <circle cx="12.5" cy="14" r="2.5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="19.5" cy="14" r="2.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M14.5 18.5L16 21l1.5-2.5h-3Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'bot',
    label: 'Bot',
    bg: 'bg-sky-100 text-sky-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <rect x="7" y="9" width="18" height="15" rx="4" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
        <line x1="16" y1="5" x2="16" y2="9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12.5" cy="15.5" r="1.6" fill="currentColor" />
        <circle cx="19.5" cy="15.5" r="1.6" fill="currentColor" />
        <line x1="12" y1="20" x2="20" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'cat',
    label: 'Cat',
    bg: 'bg-rose-100 text-rose-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M7 10l4 3h10l4-3v10a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7V10Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="12.5" cy="17" r="1.5" fill="currentColor" />
        <circle cx="19.5" cy="17" r="1.5" fill="currentColor" />
        <path d="M14.5 21.5c1 .8 2 .8 3 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'astro',
    label: 'Astro',
    bg: 'bg-emerald-100 text-emerald-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <circle cx="16" cy="16" r="10" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
        <rect x="10" y="12" width="12" height="7" rx="3.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'crown',
    label: 'Royalty',
    bg: 'bg-amber-100 text-amber-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M5 22L7 10l5 5 4-7 4 7 5-5 2 12H5Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'ghost',
    label: 'Ghost',
    bg: 'bg-violet-100 text-violet-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M8 25V15a8 8 0 0 1 16 0v10l-3-2-2.5 2-2.5-2-2.5 2-2.5-2-3 2Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="13" cy="14" r="1.5" fill="currentColor" />
        <circle cx="19" cy="14" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'panda',
    label: 'Panda',
    bg: 'bg-slate-200 text-slate-800',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <circle cx="9" cy="9" r="3" fill="currentColor" />
        <circle cx="23" cy="9" r="3" fill="currentColor" />
        <circle cx="16" cy="17" r="9" fill="white" stroke="currentColor" strokeWidth="2" />
        <circle cx="12.5" cy="15.5" r="2" fill="currentColor" />
        <circle cx="19.5" cy="15.5" r="2" fill="currentColor" />
        <circle cx="16" cy="19.5" r="1.4" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'rocket',
    label: 'Rocket',
    bg: 'bg-cyan-100 text-cyan-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M16 4c4 4 6 9 6 14l-6 4-6-4c0-5 2-10 6-14Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="16" cy="13" r="2" fill="currentColor" />
        <path d="M13 22l3 5 3-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'ninja',
    label: 'Ninja',
    bg: 'bg-zinc-200 text-zinc-800',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <circle cx="16" cy="16" r="10" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
        <rect x="8" y="13" width="16" height="5" rx="2" fill="currentColor" />
        <circle cx="13" cy="15.5" r="1.2" fill="white" />
        <circle cx="19" cy="15.5" r="1.2" fill="white" />
      </svg>
    ),
  },
  {
    id: 'alien',
    label: 'Alien',
    bg: 'bg-lime-100 text-lime-700',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M16 5c5.5 0 9 4 9 9.5 0 5-4.5 11.5-9 11.5s-9-6.5-9-11.5C7 9 10.5 5 16 5Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
        <ellipse cx="12.5" cy="15" rx="2" ry="2.8" fill="currentColor" />
        <ellipse cx="19.5" cy="15" rx="2" ry="2.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'flame',
    label: 'Spark',
    bg: 'bg-red-100 text-red-600',
    render: (className = 'w-6 h-6') => (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path d="M16 4c2 5 7 7 7 13a7 7 0 1 1-14 0c0-3.5 2-6.5 4-9 0 2.5 1.5 3.5 3 3.5 0-3 0-5.5 0-7.5Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function getAvatar(id?: string): AvatarOption | undefined {
  return AVATARS.find((a) => a.id === id);
}
