import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, Loader2, X } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useSocketRoom';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { RubyIcon } from './shared/RubyIcon';

import { SERVER_URL } from '../utils/serverUrl';
import { formatCompactNumber } from '../utils/format';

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
  connectionStatus: ConnectionStatus;
  isSignedIn?: boolean;
  rubyBalance?: number;
  unreadCount?: number;
  notificationsRefreshKey?: number;
  onLogoClick: () => void;
  onOpenWallet?: () => void;
  onUnreadCountChange?: (count: number) => void;
  onFriendsChanged?: () => void;
  compactLogo?: boolean;
  inRoom?: boolean;
}

export function Header({
  connectionStatus,
  isSignedIn = false,
  rubyBalance = 0,
  unreadCount = 0,
  notificationsRefreshKey = 0,
  onLogoClick,
  onOpenWallet,
  onUnreadCountChange,
  onFriendsChanged,
  compactLogo = false,
  inRoom = false,
}: HeaderProps) {
  const [inboxOpen, setInboxOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const lobbyLRef = useRef<HTMLSpanElement>(null);
  const [loopShiftX, setLoopShiftX] = useState(66);

  useLayoutEffect(() => {
    const measure = () => {
      if (lobbyLRef.current) {
        const w = lobbyLRef.current.getBoundingClientRect().width;
        if (w > 0) setLoopShiftX(Math.round(w));
      }
    };
    measure();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(measure);
    }
  }, []);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [swipingId, setSwipingId] = useState<string | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const [dismissingMap, setDismissingMap] = useState<Record<string, number>>({});
  const touchStartXRef = useRef<number | null>(null);
  const inboxRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const fetchNotifications = useCallback(async (silent = false) => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    if (!silent) setLoadingInbox(true);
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
      if (!silent) setLoadingInbox(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    if (inboxOpen && notificationsRefreshKey > 0) {
      void fetchNotifications(true);
    }
  }, [inboxOpen, notificationsRefreshKey, fetchNotifications]);

  useEffect(() => {
    if (!inboxOpen || isDesktop) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [inboxOpen, isDesktop]);

  const markAllRead = useCallback(async () => {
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
  }, [onUnreadCountChange]);

  useEffect(() => {
    if (!inboxOpen || !isDesktop) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (inboxRef.current && !inboxRef.current.contains(e.target as Node)) {
        setInboxOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [inboxOpen, isDesktop]);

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
      onFriendsChanged?.();
    } catch {
      // Ignore
    }
  };

  const formatNotificationTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    if (d.toDateString() === now.toDateString()) return time;
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
  };

  const handleClearAllNotifications = async () => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    setNotifications([]);
    onUnreadCountChange?.(0);
    await fetch(`${SERVER_URL}/api/notifications`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const showWakeBanner =
    inRoom &&
    (connectionStatus === 'waking' ||
      connectionStatus === 'connecting' ||
      connectionStatus === 'reconnecting');

  const inboxList = (
    <>
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900">Inbox</span>
        {notifications.length > 0 && (
          <button
            type="button"
            onClick={() => void handleClearAllNotifications()}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-1.5 py-0.5 rounded-md hover:bg-rose-50 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>
      <div className="max-h-[60dvh] md:max-h-80 overflow-y-auto overflow-x-hidden overscroll-contain divide-y divide-slate-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:[scrollbar-width:thin] md:[&::-webkit-scrollbar]:block md:[&::-webkit-scrollbar]:w-1.5 md:[&::-webkit-scrollbar-thumb]:bg-slate-200 md:[&::-webkit-scrollbar-thumb]:rounded-full">
        {loadingInbox ? (
          <div className="p-6 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            You&apos;re all caught up!
          </div>
        ) : (
          notifications.map((n) => {
            const isSwiping = swipingId === n.id;
            const dismissDir = dismissingMap[n.id];
            const isDismissing = dismissDir !== undefined;
            const offset = isSwiping ? swipeX : 0;
            const opacity = isDismissing
              ? 0
              : isSwiping
                ? Math.max(0.25, 1 - Math.abs(offset) / 140)
                : 1;
            return (
            <div
              key={n.id}
              onTouchStart={(e) => {
                if (isDismissing) return;
                touchStartXRef.current = e.touches[0].clientX;
                setSwipingId(n.id);
                setSwipeX(0);
              }}
              onTouchMove={(e) => {
                if (touchStartXRef.current === null || swipingId !== n.id || isDismissing) return;
                setSwipeX(e.touches[0].clientX - touchStartXRef.current);
              }}
              onTouchEnd={() => {
                if (swipingId === n.id && Math.abs(swipeX) > 80) {
                  const dir = swipeX >= 0 ? 1 : -1;
                  setDismissingMap((prev) => ({ ...prev, [n.id]: dir }));
                  setTimeout(() => {
                    void (async () => {
                      await handleDismissNotification(n.id);
                      setDismissingMap((prev) => {
                        const next = { ...prev };
                        delete next[n.id];
                        return next;
                      });
                    })();
                  }, 260);
                }
                touchStartXRef.current = null;
                setSwipingId(null);
                setSwipeX(0);
              }}
              style={{
                transform: isDismissing ? `translateX(${dismissDir * 110}%)` : `translateX(${offset}px)`,
                opacity,
                maxHeight: isDismissing ? '0px' : '240px',
                paddingTop: isDismissing ? '0px' : undefined,
                paddingBottom: isDismissing ? '0px' : undefined,
                overflow: isDismissing ? 'hidden' : undefined,
                transition: isSwiping
                  ? 'none'
                  : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, max-height 260ms cubic-bezier(0.22, 1, 0.36, 1), padding 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className={`px-4 py-3 space-y-1.5 ${n.read ? 'bg-white' : 'bg-accent-50/40'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">{n.title}</div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {formatNotificationTime(n.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDismissNotification(n.id)}
                    className="hidden md:inline-flex text-slate-400 hover:text-slate-600 p-1 -mr-1"
                    aria-label="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{n.body}</p>
              {n.type === 'friend_request' && n.actionData?.friendshipId && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleFriendAction(n, true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFriendAction(n, false)}
                    className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-600 text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Decline
                  </button>
                </div>
              )}
            </div>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <header className="sticky top-0 z-30 bg-slate-50/90 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center text-left group focus:outline-none transition-transform active:scale-95"
          aria-label="LobbyLoop"
        >
          <span className="font-brand font-medium text-[22px] leading-none tracking-[-0.04em] text-slate-900 inline-flex items-baseline select-none transition-transform group-hover:scale-[1.03]">
            <span
              ref={lobbyLRef}
              className={`inline-block transition-[opacity,transform] motion-reduce:transition-none ${
                compactLogo
                  ? 'opacity-0 -translate-x-2 duration-[380ms] ease-in-out pointer-events-none'
                  : 'opacity-100 translate-x-0 duration-[420ms] delay-[260ms] ease-out'
              }`}
            >
              LobbyL
            </span>
            <img
              src="/loop-oo.svg"
              alt="oo"
              style={{
                transformOrigin: 'left center',
                transform: compactLogo
                  ? `translate(${-loopShiftX}px, 0px) scale(1.22)`
                  : 'translate(0px, 0.06em) scale(1)',
              }}
              className={`inline-block h-[0.68em] w-auto mx-[0.03em] shrink-0 will-change-transform transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                compactLogo ? 'delay-[100ms]' : ''
              }`}
            />
            <span
              className={`inline-block transition-[opacity,transform] motion-reduce:transition-none ${
                compactLogo
                  ? 'opacity-0 translate-x-2 duration-[380ms] ease-in-out pointer-events-none'
                  : 'opacity-100 translate-x-0 duration-[420ms] delay-[260ms] ease-out'
              }`}
            >
              p
            </span>
          </span>
        </button>

        {isSignedIn && (
          <div ref={inboxRef} className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setInboxOpen(false);
                onOpenWallet?.();
              }}
              className="h-9 px-3 rounded-full bg-white border border-rose-200/80 hover:border-rose-300 shadow-2xs inline-flex items-center gap-1.5 text-xs font-black text-slate-800 transition-colors"
              title={`${rubyBalance.toLocaleString()} Rubies — Ruby Wallet`}
            >
              <RubyIcon className="w-4 h-4" />
              <span className="tabular-nums">{formatCompactNumber(rubyBalance)}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !inboxOpen;
                setInboxOpen(next);
                if (next) {
                  setLoadingInbox(true);
                  void fetchNotifications().then(() => {
                    if (unreadCount > 0) void markAllRead();
                  });
                }
              }}
              className="relative w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors"
              aria-label="Open notifications"
              title="Inbox"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  aria-label="Unread notifications"
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"
                />
              )}
            </button>

            {/* Desktop Popover */}
            {inboxOpen && isDesktop && (
              <div className="absolute right-0 top-11 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 animate-pop-in overflow-hidden">
                {inboxList}
              </div>
            )}

            {/* Mobile Bottom Sheet */}
            {inboxOpen && !isDesktop && createPortal(
              <div
                className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end overscroll-contain"
                onClick={() => setInboxOpen(false)}
              >
                <div
                  className="w-full bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl overflow-hidden animate-pop-in"
                  style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="pt-2.5 pb-1 flex justify-center">
                    <div className="w-10 h-1 rounded-full bg-slate-300" />
                  </div>
                  {inboxList}
                </div>
              </div>,
              document.body
            )}
          </div>
        )}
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
