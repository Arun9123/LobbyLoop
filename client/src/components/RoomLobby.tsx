import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  HelpCircle,
  LogOut,
  MoreVertical,
  Play,
  Search,
  ShieldCheck,
  Shuffle,
  UserX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { GAME_MODULES, getGameModule } from '../games/registry';
import type { RoomState } from '../types/room';
import { getAvatar } from '../utils/avatars';
import { ConfirmDialog } from './shared/ConfirmDialog';
import { HowToPlayModal } from './shared/HowToPlayModal';

interface RoomLobbyProps {
  room: RoomState;
  currentPlayerId: string;
  onStartGame: () => Promise<void>;
  onToggleReady: () => Promise<void>;
  onSwitchGame: (gameId: string) => Promise<void>;
  onKickPlayer?: (playerId: string) => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

export function RoomLobby({
  room,
  currentPlayerId,
  onStartGame,
  onToggleReady,
  onSwitchGame,
  onKickPlayer,
  onLeaveRoom,
}: RoomLobbyProps) {
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pendingSwitchGameId, setPendingSwitchGameId] = useState<string | null>(null);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [openMenuPlayerId, setOpenMenuPlayerId] = useState<string | null>(null);
  const [pendingKickPlayer, setPendingKickPlayer] = useState<{ id: string; name: string } | null>(null);
  const [gameSwitchBanner, setGameSwitchBanner] = useState<string | null>(null);
  const [hostTransferSec, setHostTransferSec] = useState<number | null>(null);
  const lastSwitchAtRef = useRef<number | undefined>(room.lastGameSwitch?.at);

  const game = getGameModule(room.gameId);
  const CardArt = game?.CardArt;
  const hasTutorial = Boolean(game?.tutorial && game.tutorial.length > 0);
  const isHost = room.hostId === currentPlayerId;
  const myPlayer = room.players.find((p) => p.id === currentPlayerId);
  const minPlayers = game?.minPlayers ?? 2;
  const playersNeeded = Math.max(0, minPlayers - room.players.length);
  const connectedNonHosts = room.players.filter((p) => p.id !== room.hostId && p.connected);
  const unreadyNames = connectedNonHosts.filter((p) => !p.ready).map((p) => p.name);
  const allReady = unreadyNames.length === 0;
  const canStart = Boolean(game) && playersNeeded === 0 && allReady;
  const hasScores = room.players.some((p) => p.score > 0);

  // Notify non-host players when host switches the game
  useEffect(() => {
    const sw = room.lastGameSwitch;
    if (!sw || sw.at === lastSwitchAtRef.current) return;
    lastSwitchAtRef.current = sw.at;
    if (isHost) return;
    const nextName = getGameModule(sw.gameId)?.name ?? sw.gameId;
    setGameSwitchBanner(`${sw.byName} switched the game to ${nextName}. Please ready up!`);
    const t = window.setTimeout(() => setGameSwitchBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [room.lastGameSwitch, isHost]);

  // Close player action menu on outside click or Escape
  useEffect(() => {
    if (!openMenuPlayerId) return;
    const onPointerDown = () => setOpenMenuPlayerId(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuPlayerId(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuPlayerId]);

  // Countdown while host is disconnected
  useEffect(() => {
    if (!room.hostDisconnectDeadline) {
      setHostTransferSec(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((room.hostDisconnectDeadline! - Date.now()) / 1000));
      setHostTransferSec(rem);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [room.hostDisconnectDeadline]);

  const roomGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GAME_MODULES.filter((g) => {
      if (!g.supportsRoom) return false;
      if (!q) return true;
      return g.name.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
    });
  }, [search]);

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1200);
    } catch {
      window.prompt('Copy room code:', room.code);
    }
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/room/${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      window.prompt('Copy invite link:', url);
    }
  };

  const handleRequestSwitchGame = (nextGameId: string) => {
    if (nextGameId === room.gameId) {
      setPickerOpen(false);
      return;
    }
    if (hasScores) {
      setPickerOpen(false);
      setPendingSwitchGameId(nextGameId);
      return;
    }
    setPickerOpen(false);
    void onSwitchGame(nextGameId);
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        {room.isDirect ? (
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Direct Match
            </span>
            <div className="text-lg font-black text-slate-900 mt-0.5">
              Playing with Friend
            </div>
          </div>
        ) : (
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Room Ready
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono tracking-[0.2em] text-slate-900">
                {room.code}
              </span>
              <button
                type="button"
                onClick={() => void copyRoomCode()}
                aria-label="Copy room code"
                title="Copy room code"
                className="p-1.5 rounded-lg text-slate-500 hover:text-accent-600 hover:bg-accent-50 transition-colors"
              >
                {codeCopied ? (
                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        )}

        {!room.isDirect && (
          <button
            type="button"
            onClick={() => void copyInviteLink()}
            className="min-w-[112px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-50 hover:bg-accent-100 text-accent-700 text-xs font-semibold transition-colors"
          >
            {copied ? (
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        )}
      </div>

      {gameSwitchBanner && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 animate-pop-in">
          <span>{gameSwitchBanner}</span>
          <button
            type="button"
            onClick={() => setGameSwitchBanner(null)}
            className="p-0.5 rounded-md hover:bg-amber-100"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {hostTransferSec !== null && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2 text-xs font-semibold">
          Host disconnected — transferring host in {hostTransferSec}s…
        </div>
      )}

      {/* Selected Game Hero Card */}
      {game && (
        <div className="rounded-2xl border border-accent-200 bg-accent-50/40 p-3.5 space-y-3">
          <div className="flex items-center gap-3">
            {CardArt && (
              <div className="w-16 h-12 rounded-xl overflow-hidden bg-white border border-slate-200/80 shrink-0">
                <CardArt className="w-full h-full object-cover" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent-700">
                  Selected Game
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200/70">
                  {game.minPlayers === game.maxPlayers
                    ? `${game.minPlayers}P`
                    : `${game.minPlayers}–${game.maxPlayers}P`}
                </span>
              </div>
              <div className="text-base font-black text-slate-900 truncate">{game.name}</div>
              <div className="text-[11px] text-slate-500 line-clamp-1">{game.tagline}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasTutorial && (
              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                How to Play
              </button>
            )}
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPickerOpen(true);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-accent-100 border border-accent-200 text-accent-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Change Game
              </button>
            )}
          </div>
        </div>
      )}

      {/* Players */}
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
          <span>
            Players ({room.players.length}/{game?.maxPlayers ?? 2})
          </span>
          {playersNeeded > 0 && (
            <span>
              Need {playersNeeded} more player{playersNeeded === 1 ? '' : 's'}…
            </span>
          )}
        </div>

        <div className="space-y-2">
          {room.players.map((p) => {
            const av = getAvatar(p.avatarId);
            const pIsHost = p.id === room.hostId;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black text-slate-700 ${
                        av ? av.bg : 'bg-slate-200'
                      }`}
                    >
                      {av ? av.render('w-5 h-5') : p.name.slice(0, 1).toUpperCase()}
                    </div>
                    <span
                      title={p.connected ? 'Connected' : 'Disconnected'}
                      className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white flex items-center justify-center ${
                        p.connected ? 'bg-emerald-500' : 'bg-rose-400'
                      }`}
                    >
                      {p.connected ? (
                        <Wifi className="w-1.5 h-1.5 text-white" />
                      ) : (
                        <WifiOff className="w-1.5 h-1.5 text-white" />
                      )}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {p.name}
                        {p.id === currentPlayerId ? ' (You)' : ''}
                      </span>
                      {pIsHost && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-50 text-accent-700 shrink-0">
                          <ShieldCheck className="w-3 h-3" />
                          Host
                        </span>
                      )}
                    </div>
                    {!p.connected && (
                      <div className="text-[10px] font-semibold text-rose-500">Reconnecting…</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {p.score > 0 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      {p.score} pts
                    </span>
                  )}
                  {!pIsHost && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        p.ready
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.ready ? 'Ready' : 'Not ready'}
                    </span>
                  )}
                  {isHost && !pIsHost && onKickPlayer && (
                    <div
                      className="relative"
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label={`More options for ${p.name}`}
                        onClick={() =>
                          setOpenMenuPlayerId((prev) => (prev === p.id ? null : p.id))
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {openMenuPlayerId === p.id && (
                        <div className="absolute right-0 top-full mt-1 z-30 min-w-[150px] rounded-xl bg-white border border-slate-200 shadow-lg py-1 animate-pop-in">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuPlayerId(null);
                              setPendingKickPlayer({ id: p.id, name: p.name });
                            }}
                            className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-2 transition-colors"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            Remove player
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            if (room.players.length > 1) {
              setConfirmLeaveOpen(true);
            } else {
              void onLeaveRoom();
            }
          }}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Leave
        </button>

        {isHost ? (
          <button
            type="button"
            disabled={!canStart}
            onClick={() => void onStartGame()}
            className="flex-1 py-2.5 px-4 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            {playersNeeded > 0
              ? `Waiting for ${playersNeeded} more…`
              : !allReady
              ? `Waiting for ${unreadyNames.join(', ')}`
              : 'Start Match'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onToggleReady()}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              myPlayer?.ready
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {myPlayer?.ready ? (
              <>
                <Check className="w-4 h-4" strokeWidth={3} />
                Ready! (Tap to cancel)
              </>
            ) : (
              'Ready Up'
            )}
          </button>
        )}
      </div>

      {/* Change Game Modal */}
      {pickerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPickerOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in flex flex-col max-h-[82dvh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Change Room Game</h2>
                  <p className="text-[11px] text-slate-500">
                    Switching games un-readies everyone in the lobby.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="px-4 pt-3 pb-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search games…"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
                  />
                </div>
              </div>
              <div className="p-4 pt-2 grid grid-cols-2 gap-2 overflow-y-auto">
                {roomGames.map((g) => {
                  const active = g.id === room.gameId;
                  const tooManyPlayers = room.players.length > g.maxPlayers;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      disabled={tooManyPlayers}
                      onClick={() => handleRequestSwitchGame(g.id)}
                      className={[
                        'px-3 py-2.5 rounded-2xl border text-left transition-all',
                        active
                          ? 'border-accent-500 bg-accent-50 text-accent-950'
                          : tooManyPlayers
                          ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-accent-50 hover:border-accent-200',
                      ].join(' ')}
                    >
                      <div className="text-xs font-bold truncate">{g.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {tooManyPlayers
                          ? `Max ${g.maxPlayers}P`
                          : g.minPlayers === g.maxPlayers
                          ? `${g.minPlayers} Players`
                          : `${g.minPlayers}–${g.maxPlayers} Players`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmDialog
        open={Boolean(pendingSwitchGameId)}
        title="Switch game & reset scores?"
        description="Switching to a different game will reset everyone's room score back to 0."
        confirmLabel="Switch Game"
        cancelLabel="Cancel"
        onCancel={() => setPendingSwitchGameId(null)}
        onConfirm={() => {
          const target = pendingSwitchGameId;
          setPendingSwitchGameId(null);
          if (target) void onSwitchGame(target);
        }}
      />

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Leave room?"
        description={
          isHost
            ? 'You are the host. Leaving will transfer host to another player.'
            : 'Are you sure you want to leave this room?'
        }
        confirmLabel="Leave Room"
        cancelLabel="Stay"
        variant="danger"
        onCancel={() => setConfirmLeaveOpen(false)}
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          void onLeaveRoom();
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingKickPlayer)}
        title={`Remove ${pendingKickPlayer?.name ?? 'player'}?`}
        description="They will be removed from this room lobby."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setPendingKickPlayer(null)}
        onConfirm={() => {
          const target = pendingKickPlayer;
          setPendingKickPlayer(null);
          if (target && onKickPlayer) {
            void onKickPlayer(target.id);
          }
        }}
      />

      {hasTutorial && game && (
        <HowToPlayModal
          open={tutorialOpen}
          gameName={game.name}
          slides={game.tutorial!}
          onClose={() => setTutorialOpen(false)}
        />
      )}
    </div>
  );
}
