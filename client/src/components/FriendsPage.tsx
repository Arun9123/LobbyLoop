import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, UserPlus, Users, X } from 'lucide-react';
import { getAvatar } from '../utils/avatars';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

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
  onBack: () => void;
  onOpenProfile: () => void;
}

export function FriendsPage({ isSignedIn, onBack, onOpenProfile }: FriendsPageProps) {
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [incoming, setIncoming] = useState<FriendItem[]>([]);
  const [outgoing, setOutgoing] = useState<FriendItem[]>([]);
  const [usernameInput, setUsernameInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchFriends = useCallback(async () => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    try {
      const res = await fetch(`${SERVER_URL}/api/friends`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.ok) {
        setFriends(data.friends ?? []);
        setIncoming(data.incoming ?? []);
        setOutgoing(data.outgoing ?? []);
      }
    } catch {
      // Ignore network error
    }
  }, []);

  useEffect(() => {
    if (isSignedIn) {
      void fetchFriends();
    }
  }, [isSignedIn, fetchFriends]);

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
    await fetch(`${SERVER_URL}/api/friends/${friendshipId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    void fetchFriends();
  };

  return (
    <div className="max-w-md mx-auto space-y-1.5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      {!isSignedIn ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Sign in to add Friends</h2>
          <p className="text-xs text-slate-500">
            Create a Passkey profile to add friends by username and track wins together.
          </p>
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            Go to Profile
          </button>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
            <h1 className="text-base font-bold text-slate-900">Add a Friend</h1>
            <form onSubmit={handleSendRequest} className="flex items-center gap-2">
              <input
                type="text"
                required
                value={usernameInput}
                onChange={(e) =>
                  setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                }
                placeholder="Enter @username"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={usernameInput.length < 3}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
            {errorMsg && <div className="text-xs font-medium text-rose-600">{errorMsg}</div>}
            {statusMsg && <div className="text-xs font-medium text-emerald-600">{statusMsg}</div>}
          </div>

          {incoming.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Friend Requests ({incoming.length})
              </h2>
              <div className="space-y-2">
                {incoming.map((req) => {
                  const av = getAvatar(req.avatarId);
                  return (
                    <div
                      key={req.friendshipId}
                      className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${av ? av.bg : 'bg-slate-200'}`}>
                          {av?.render('w-5 h-5')}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{req.displayName}</div>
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
            </div>
          )}

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Friends ({friends.length})
            </h2>
            {friends.length === 0 ? (
              <p className="text-xs text-slate-500">No friends added yet.</p>
            ) : (
              <div className="space-y-2">
                {friends.map((f) => {
                  const av = getAvatar(f.avatarId);
                  return (
                    <div
                      key={f.friendshipId}
                      className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${av ? av.bg : 'bg-slate-200'}`}>
                          {av?.render('w-5 h-5')}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{f.displayName}</div>
                          <div className="text-[11px] text-slate-500">
                            @{f.username} · {f.wins ?? 0} wins
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRemove(f.friendshipId)}
                        className="text-[11px] font-semibold text-slate-400 hover:text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {outgoing.length > 0 && (
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                Pending sent: {outgoing.map((o) => `@${o.username}`).join(', ')}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
