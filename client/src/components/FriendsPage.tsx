import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, MoreVertical, Play, Trash2, UserPlus, Users, X } from 'lucide-react';
import { ConfirmDialog } from './shared/ConfirmDialog';
import { Spinner } from './shared/Dialog';
import { GAME_MODULES } from '../games/registry';
import type { FriendPresence } from '../hooks/useSocketRoom';
import { getAvatar } from '../utils/avatars';

import { SERVER_URL } from '../utils/serverUrl';

interface FriendItem {
  friendshipId: string;
  id: string;
  username: string;
  displayName: string;
  avatarId?: string;
  wins?: number;
}

interface FriendsPageProps {
  isSignedIn: boolean;
  presenceMap?: Record<string, FriendPresence>;
  pendingInvite?: { inviteId?: string; toUserId: string; gameId: string } | null;
  onFetchPresence?: (friendIds: string[]) => Promise<void>;
  onDirectPlay?: (friendId: string, gameId: string) => Promise<{ ok: boolean; error?: string }>;
  onCancelInvite?: (inviteId?: string) => Promise<{ ok: boolean; error?: string }>;
  onRequestsCountChange?: (count: number) => void;
  onOpenProfile: () => void;
  refreshKey?: number;
}

export function FriendsPage({
  isSignedIn,
  presenceMap = {},
  pendingInvite = null,
  onFetchPresence,
  onDirectPlay,
  onCancelInvite,
  onRequestsCountChange,
  onOpenProfile,
  refreshKey = 0,
}: FriendsPageProps) {
  const [tab, setTab] = useState<'friends' | 'requests'>(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    return t === 'requests' ? 'requests' : 'friends';
  });

  const selectTab = (next: 'friends' | 'requests') => {
    setTab(next);
    const url = next === 'friends' ? '/friends' : `/friends?tab=${next}`;
    window.history.replaceState({}, '', url);
  };
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [incoming, setIncoming] = useState<FriendItem[]>([]);
  const [outgoing, setOutgoing] = useState<FriendItem[]>([]);
  const [loading, setLoading] = useState<boolean>(isSignedIn);
  const [showAddModal, setShowAddModal] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteTarget, setInviteTarget] = useState<FriendItem | null>(null);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmRemoveFriend, setConfirmRemoveFriend] = useState<FriendItem | null>(null);

  const fetchFriends = useCallback(async (silent = false) => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) {
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`${SERVER_URL}/api/friends`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.ok) {
        const list: FriendItem[] = data.friends ?? [];
        setFriends(list);
        setIncoming(data.incoming ?? []);
        setOutgoing(data.outgoing ?? []);
        onRequestsCountChange?.((data.incoming ?? []).length);
        if (list.length > 0) {
          void onFetchPresence?.(list.map((f) => f.id));
        }
      }
    } catch {
      // Ignore network error
    } finally {
      if (!silent) setLoading(false);
    }
  }, [onFetchPresence]);

  useEffect(() => {
    if (isSignedIn) {
      void fetchFriends(false);
    } else {
      setLoading(false);
    }
  }, [isSignedIn, fetchFriends]);

  useEffect(() => {
    if (isSignedIn && refreshKey > 0) {
      void fetchFriends(true);
    }
  }, [isSignedIn, refreshKey, fetchFriends]);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = () => setOpenMenuId(null);
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuId]);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;

    try {
      const res = await fetch(`${SERVER_URL}/api/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username: usernameInput }),
      });
      const data = await res.json();
      if (!data.ok) {
        setErrorMsg(data.error || 'Could not send request.');
        return;
      }
      setUsernameInput('');
      setStatusMsg('Friend request sent!');
      void fetchFriends();
    } catch {
      setErrorMsg('Network error.');
    }
  };

  const handleAccept = async (friendshipId: string) => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    await fetch(`${SERVER_URL}/api/friends/accept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ friendshipId }),
    });
    void fetchFriends();
  };

  const handleRemove = async (friendshipId: string) => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    try {
      await fetch(`${SERVER_URL}/api/friends/${friendshipId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      void fetchFriends();
    } catch {
      setErrorMsg('Could not remove friend. Please try again.');
    }
  };

  const requestsCount = incoming.length;

  return (
    <div className="max-w-md mx-auto space-y-2.5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-slate-900">Friends</h1>
        {isSignedIn && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStatusMsg(null);
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Friend
          </button>
        )}
      </div>

      {!isSignedIn ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-accent-50 text-accent-600 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Sign in to add Friends</h2>
          <p className="text-xs text-slate-500">
            Create an account to add friends by username and play directly together.
          </p>
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-4 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold transition-colors"
          >
            Go to Profile
          </button>
        </div>
      ) : (
        <>
          {/* Navigation Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-1 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => selectTab('friends')}
              className={`py-2 rounded-xl text-xs font-bold transition-colors ${
                tab === 'friends'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Friends ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => selectTab('requests')}
              className={`py-2 rounded-xl text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 ${
                tab === 'requests'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>Requests</span>
              {requestsCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    tab === 'requests'
                      ? 'bg-rose-500 text-white'
                      : 'bg-rose-100 text-rose-600'
                  }`}
                >
                  {requestsCount}
                </span>
              )}
            </button>
          </div>

          {tab === 'friends' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
              {loading ? (
                <div className="py-8 flex justify-center">
                  <Spinner />
                </div>
              ) : friends.length === 0 ? (
                <div className="text-center py-4 space-y-2">
                  <p className="text-xs text-slate-500">No friends added yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setStatusMsg(null);
                      setShowAddModal(true);
                    }}
                    className="text-xs font-bold text-accent-600 hover:text-accent-700"
                  >
                    + Add a Friend
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {friends.map((f) => {
                    const av = getAvatar(f.avatarId);
                    const pres = presenceMap[f.id]?.status ?? 'offline';
                    const isInvited = pendingInvite?.toUserId === f.id;
                    const invitedGameName = isInvited
                      ? GAME_MODULES.find((g) => g.id === pendingInvite.gameId)?.name ?? 'Game'
                      : null;

                    return (
                      <div
                        key={f.friendshipId}
                        className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70 gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                av ? av.bg : 'bg-slate-200'
                              }`}
                            >
                              {av?.render('w-5 h-5')}
                            </div>
                            {pres === 'online' && (
                              <span
                                title="Online"
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
                              />
                            )}
                            {pres === 'in_game' && (
                              <span
                                title="In a match"
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-rose-500 ring-2 ring-white"
                              />
                            )}
                            {pres === 'offline' && (
                              <span
                                title="Offline"
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-slate-400 ring-2 ring-white"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {f.displayName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              @{f.username} ·{' '}
                              {pres === 'online' ? (
                                <span className="text-emerald-600 font-semibold">Online</span>
                              ) : pres === 'in_game' ? (
                                <span className="text-rose-600 font-semibold">
                                  In a match
                                </span>
                              ) : (
                                <span className="text-slate-400">Offline</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="relative flex items-center gap-1.5 shrink-0">
                          {pres === 'online' && onDirectPlay && (
                            isInvited ? (
                              <button
                                type="button"
                                onClick={() => void onCancelInvite?.(pendingInvite?.inviteId)}
                                title="Tap to cancel invite"
                                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 border border-emerald-200 hover:border-rose-200 text-emerald-700 hover:text-rose-600 text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                              >
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                </span>
                                <span className="max-w-[96px] truncate">{invitedGameName}</span>
                                <X className="w-3 h-3 shrink-0 opacity-70" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setInviteTarget(f)}
                                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                Play
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === f.friendshipId ? null : f.friendshipId))
                            }
                            className="p-1.5 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                            aria-label="Friend options"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openMenuId === f.friendshipId && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute right-0 top-9 z-20 w-36 bg-white rounded-xl border border-slate-200 shadow-lg py-1 animate-pop-in"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setConfirmRemoveFriend(f);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-2"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove Friend
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'requests' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
              {loading ? (
                <div className="py-8 flex justify-center">
                  <Spinner />
                </div>
              ) : (
                <>
              <div className="space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Incoming ({incoming.length})
                </h2>
                {incoming.length === 0 ? (
                  <p className="text-xs text-slate-400">No incoming friend requests.</p>
                ) : (
                  <div className="space-y-2">
                    {incoming.map((req) => {
                      const av = getAvatar(req.avatarId);
                      return (
                        <div
                          key={req.friendshipId}
                          className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70"
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                av ? av.bg : 'bg-slate-200'
                              }`}
                            >
                              {av?.render('w-5 h-5')}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {req.displayName}
                              </div>
                              <div className="text-[11px] text-slate-500">@{req.username}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleAccept(req.friendshipId)}
                              className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              aria-label="Accept"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemove(req.friendshipId)}
                              className="p-1.5 rounded-lg bg-slate-200 text-slate-600 hover:bg-rose-100 hover:text-rose-600"
                              aria-label="Decline"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {outgoing.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Sent ({outgoing.length})
                  </h2>
                  <div className="space-y-1.5">
                    {outgoing.map((o) => (
                      <div
                        key={o.friendshipId}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/60 text-xs"
                      >
                        <span className="font-semibold text-slate-700">
                          {o.displayName}{' '}
                          <span className="text-slate-400 font-normal">@{o.username}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRemove(o.friendshipId)}
                          className="text-[11px] font-semibold text-slate-400 hover:text-rose-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
                </>
              )}
            </div>
          )}

        </>
      )}

      {showAddModal && createPortal(
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-4 pb-1 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Add a Friend</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 pb-5 pt-2 space-y-3">
              <form onSubmit={handleSendRequest} className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) =>
                    setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                  }
                  placeholder="Enter @username"
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
                />
                <button
                  type="submit"
                  disabled={usernameInput.length < 3}
                  className="px-3.5 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
              {errorMsg && <div className="text-xs font-medium text-rose-600">{errorMsg}</div>}
              {statusMsg && <div className="text-xs font-medium text-emerald-600">{statusMsg}</div>}
            </div>
          </div>
        </div>,
        document.body
      )}

      {inviteTarget && onDirectPlay && createPortal(
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInviteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Play with {inviteTarget.displayName}
                </h2>
                <p className="text-[11px] text-slate-500">Choose a game to send a direct invite</p>
              </div>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-2 gap-2 max-h-[60dvh] overflow-y-auto">
              {GAME_MODULES.filter((g) => g.supportsRoom).map((g) => {
                const CardArt = g.CardArt;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={sendingInvite}
                    onClick={async () => {
                      setSendingInvite(true);
                      await onDirectPlay(inviteTarget.id, g.id);
                      setSendingInvite(false);
                      setInviteTarget(null);
                    }}
                    className="px-3 py-2 rounded-2xl bg-slate-50 hover:bg-accent-50 border border-slate-200/80 hover:border-accent-300 text-left transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-slate-900 truncate min-w-0 flex-1">
                      {g.name}
                    </span>
                    <span className="w-10 h-7 rounded-lg overflow-hidden bg-white border border-slate-200/70 shrink-0 flex items-center justify-center">
                      <CardArt className="w-full h-full object-cover" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}
      <ConfirmDialog
        open={Boolean(confirmRemoveFriend)}
        title={`Remove ${confirmRemoveFriend?.displayName ?? 'friend'}?`}
        description="Are you sure you want to remove this friend from your friend list?"
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setConfirmRemoveFriend(null)}
        onConfirm={() => {
          if (confirmRemoveFriend) {
            void handleRemove(confirmRemoveFriend.friendshipId);
          }
          setConfirmRemoveFriend(null);
        }}
      />
    </div>
  );
}
