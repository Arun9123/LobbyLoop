import { Gamepad2, User, Users } from 'lucide-react';
import type { Player } from '../types/player';
import { getAvatar } from '../utils/avatars';

export type MainTab = 'home' | 'friends' | 'profile';

interface NavBarProps {
  activeTab: MainTab;
  player: Player;
  pendingRequestsCount?: number;
  onSelectTab: (tab: MainTab) => void;
}

export function NavBar({
  activeTab,
  player,
  pendingRequestsCount = 0,
  onSelectTab,
}: NavBarProps) {
  const activeAvatar = getAvatar(player.avatarId);

  const items: Array<{
    id: MainTab;
    label: string;
    badge?: number;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'home',
      label: 'Play',
      renderIcon: (active) => (
        <Gamepad2 className={`w-5 h-5 ${active ? 'text-accent-600' : 'text-slate-500'}`} />
      ),
    },
    {
      id: 'friends',
      label: 'Friends',
      badge: pendingRequestsCount,
      renderIcon: (active) => (
        <Users className={`w-5 h-5 ${active ? 'text-accent-600' : 'text-slate-500'}`} />
      ),
    },
    {
      id: 'profile',
      label: 'Profile',
      renderIcon: (active) =>
        activeAvatar ? (
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center ${activeAvatar.bg} ${
              active ? 'ring-2 ring-accent-600' : ''
            }`}
          >
            {activeAvatar.render('w-4 h-4')}
          </span>
        ) : (
          <User className={`w-5 h-5 ${active ? 'text-accent-600' : 'text-slate-500'}`} />
        ),
    },
  ];

  return (
    <>
      {/* Mobile Bottom Navigation (< 768px) */}
      <nav
        aria-label="Main navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-3 h-14 max-w-md mx-auto">
          {items.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  active ? 'text-accent-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  {item.renderIcon(active)}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Left Sidebar (>= 768px) */}
      <aside
        aria-label="Main navigation"
        className="hidden md:flex md:flex-col md:w-52 md:shrink-0 md:sticky md:top-14 md:h-[calc(100dvh-3.5rem)] md:border-r md:border-slate-200/70 md:bg-white/60 md:px-3 md:py-5 md:gap-1.5"
      >
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                active
                  ? 'bg-accent-50 text-accent-700'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3">
                {item.renderIcon(active)}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </aside>
    </>
  );
}
