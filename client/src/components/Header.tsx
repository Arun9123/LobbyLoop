import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, Loader2, Settings, User, Users, X } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useSocketRoom';
import type { Player } from '../types/player';
import { getAvatar } from '../utils/avatars';
import { RubyIcon } from './shared/RubyIcon';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  actionData?: {
    friendshipId?: string;
    fromUserId?: string;
    fromUsername?: string;
    amount?: number;
  };
  createdAt: string;
}

interface HeaderProps {
  player: Player;
  connectionStatus: ConnectionStatus;
  isSignedIn?: boolean;
  rubyBalance?: number;
  unreadCount?: number;
  onLogoClick: () => void;
  onOpenProfile: () => void;
  onOpenFriends?: () => void;
  onOpenWallet?: () => void;
  onOpenSettings: () => void;
  onUnreadCountChange?: (count: number) => void;
}

export function Header({
  player,
  connectionStatus,
  isSignedIn = false,
  rubyBalance = 0,
  unreadCount = 0,
  onLogoClick,
  onOpenProfile,
  onOpenFriends,
  onOpenWallet,
  onOpenSettings,
  onUnreadCountChange,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const activeAvatar = getAvatar(player.avatarId);

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    setLoadingInbox(true);
    try {
      const res = await fetch(`${SERVER_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.ok) {
        setNotifications(data.notifications ?? []);
        onUnreadCountChange?.(data.unreadCount ?? 0);
      }
    } catch {
      // Ignore network error
    } finally {
      setLoadingInbox(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setInboxOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    try {
      const res = await fetch(`${SERVER_URL}/api/notifications/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ all: true }),
      });
      const data = await res.json();
      if (data.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        onUnreadCountChange?.(data.unreadCount ?? 0);
      }
    } catch {
      // Ignore
    }
  };

  const handleDismissNotification = async (id: string) => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    try {
      const res = await fetch(`${SERVER_URL}/api/notifications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        onUnreadCountChange?.(data.unreadCount ?? 0);
      }
    } catch {
      // Ignore
    }
  };

  const handleFriendAction = async (notif: NotificationItem, accept: boolean) => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    const friendshipId = notif.actionData?.friendshipId;
    if (!token || !friendshipId) return;
    try {
      if (accept) {
        await fetch(`${SERVER_URL}/api/friends/accept`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ friendshipId }),
        });
      } else {
        await fetch(`${SERVER_URL}/api/friends/${friendshipId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      await handleDismissNotification(notif.id);
    } catch {
      // Ignore
    }
  };

  const showWakeBanner =
    connectionStatus === 'waking' ||
    connectionStatus === 'connecting' ||
    connectionStatus === 'reconnecting';

  return (
    <header className="sticky top-0 z-30 bg-slate-50/90 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <img
            src="/icon.svg"
            alt="LobbyLoop"
            className="w-9 h-9 shrink-0 rounded-xl transition-transform group-hover:scale-105"
          />
          <div>
            <span className="font-bold tracking-tight text-slate-900 text-base leading-none block">
              LobbyLoop
            </span>
          </div>
        </button>

        <div ref={menuRef} className="relative flex items-center gap-2">
          {isSignedIn && (
            <>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setInboxOpen(false);
                  onOpenWallet?.();
                }}
                className="h-8 px-2.5 rounded-full bg-white border border-rose-200/80 hover:border-rose-300 shadow-2xs inline-flex items-center gap-1.5 text-xs font-black text-slate-800 transition-colors"
                title="Ruby Wallet"
              >
                <RubyIcon className="w-4 h-4" />
                <span className="tabular-nums">{rubyBalance}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !inboxOpen;
                  setInboxOpen(next);
                  setMenuOpen(false);
                  if (next) void fetchNotifications();
                }}
                className="relative w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors"
                aria-label="Open notifications"
                title="Inbox"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setInboxOpen(false);
            }}
            className={[
              'w-9 h-9 rounded-full border flex items-center justify-center transition-colors',
              activeAvatar
                ? `${activeAvatar.bg} border-slate-200`
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100',
            ].join(' ')}
            title={`Account (${player.name})`}
            aria-label="Open account menu"
          >
            {activeAvatar ? activeAvatar.render('w-5 h-5') : <User className="w-4 h-4" />}
          </button>

          {inboxOpen && isSignedIn && (
            <div className="absolute right-0 top-11 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-slate-200 shadow-xl z-50 animate-pop-in overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Inbox</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    className="text-[11px] font-semibold text-accent-600 hover:text-accent-700"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {loadingInbox ? (
                  <div className="p-4 text-center text-xs text-slate-400">Loading...</div>
                ) : notifications.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-400">
                    You&apos;re all caught up!
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-3.5 py-2.5 space-y-1.5 ${n.read ? 'bg-white' : 'bg-accent-50/40'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-900">{n.title}</div>
                        <button
                          type="button"
                          onClick={() => void handleDismissNotification(n.id)}
                          className="text-slate-400 hover:text-slate-600 p-0.5"
                          aria-label="Dismiss"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{n.body}</p>
                      {n.type === 'friend_request' && n.actionData?.friendshipId && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleFriendAction(n, true)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleFriendAction(n, false)}
                            className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-600 text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <X className="w-3 h-3" />
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {menuOpen && (
            <div className="absolute right-0 top-11 w-40 bg-white rounded-2xl border border-slate-200 shadow-lg py-1.5 z-50 animate-pop-in">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenProfile();
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <User className="w-3.5 h-3.5 text-slate-500" />
                Profile
              </button>
              {isSignedIn && onOpenFriends && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenFriends();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  Friends
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettings();
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500" />
                Settings
              </button>
            </div>
          )}
        </div>
      </div>

      {showWakeBanner && (
        <div className="bg-accent-600 text-white text-xs font-medium py-1.5 px-4 flex items-center justify-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            {connectionStatus === 'reconnecting'
              ? 'Reconnecting to the game...'
              : 'Connecting to the game...'}
          </span>
        </div>
      )}
    </header>
  );
}
