import { useState } from 'react';
import { ArrowLeft, Check, Dices, User } from 'lucide-react';
import type { Player } from '../types/player';
import { AVATARS, getAvatar } from '../utils/avatars';
import { generateGuestName } from '../utils/identity';

interface ProfileEditPageProps {
  player: Player;
  onUpdateName: (name: string) => void;
  onUpdateAvatar: (avatarId: string) => void;
  onBack: () => void;
}

export function ProfileEditPage({
  player,
  onUpdateName,
  onUpdateAvatar,
  onBack,
}: ProfileEditPageProps) {
  const [draftName, setDraftName] = useState(player.name);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showAllAvatars, setShowAllAvatars] = useState(false);

  const activeAvatar = getAvatar(player.avatarId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim().slice(0, 20);
    if (!trimmed) return;
    onUpdateName(trimmed);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleReroll = () => {
    const fresh = generateGuestName();
    setDraftName(fresh);
    onUpdateName(fresh);
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg font-bold text-slate-900">Edit profile</h1>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-5"
      >
        <div className="flex justify-center">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border border-slate-200 ${
              activeAvatar ? activeAvatar.bg : 'bg-slate-100 text-slate-500'
            }`}
          >
            {activeAvatar ? activeAvatar.render('w-9 h-9') : <User className="w-7 h-7" />}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-600">Display Name</label>
            <span className="text-[11px] font-medium text-slate-400 tabular-nums">
              {draftName.length}/20
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={20}
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
            />
            <button
              type="button"
              onClick={handleReroll}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-accent-600 hover:bg-accent-50 transition-colors shrink-0"
              title="Randomize name"
              aria-label="Randomize name"
            >
              <Dices className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-slate-600">Choose Avatar</label>
            <button
              type="button"
              onClick={() => setShowAllAvatars((v) => !v)}
              className="text-[11px] font-semibold text-accent-600 hover:text-accent-700"
            >
              {showAllAvatars ? 'Show less' : `Show all (${AVATARS.length})`}
            </button>
          </div>
          <div
            className={`grid grid-cols-[repeat(auto-fill,minmax(46px,1fr))] gap-2.5 p-1 ${
              showAllAvatars ? '' : 'max-h-[54px] overflow-hidden'
            }`}
          >
            {AVATARS.map((av) => {
              const selected = player.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onUpdateAvatar(av.id)}
                  title={av.label}
                  aria-label={`Select ${av.label} avatar`}
                  className={`w-11 h-11 mx-auto rounded-2xl flex items-center justify-center transition-all shrink-0 ${
                    av.bg
                  } ${selected ? 'ring-2 ring-accent-600' : 'opacity-85 hover:opacity-100'}`}
                >
                  {av.render('w-7 h-7')}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          {savedNotice ? (
            <>
              <Check className="w-4 h-4" />
              Saved!
            </>
          ) : (
            'Save Changes'
          )}
        </button>
      </form>
    </div>
  );
}
