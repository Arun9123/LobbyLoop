import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShoppingBag, X } from 'lucide-react';
import { RubyIcon } from './shared/RubyIcon';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

interface TransactionRow {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  reason: string;
  balanceAfter: number;
  createdAt: string;
}

const REASON_LABELS: Record<string, string> = {
  signup_bonus: 'Welcome Bonus',
  referral_referrer: 'Referral Reward',
  referral_referee: 'Referral Signup Bonus',
  daily_streak: 'Daily Check-In',
  badge_unlock: 'Badge Unlocked',
  match_reward: 'Match Reward',
  shop_purchase: 'Shop Purchase',
};

export function WalletModal({
  open,
  balance,
  lifetimeEarned,
  onClose,
}: {
  open: boolean;
  balance: number;
  lifetimeEarned: number;
  onClose: () => void;
}) {
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    setLoading(true);
    fetch(`${SERVER_URL}/api/auth/transactions`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setTransactions(d.transactions ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RubyIcon className="w-5 h-5" />
            <h2 className="text-sm font-bold text-slate-900">Ruby Wallet</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75dvh] overflow-y-auto">
          <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-white to-rose-50/70 border border-rose-200/80 p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-rose-700">Available Balance</div>
              <div className="flex items-center gap-2 mt-0.5">
                <RubyIcon className="w-6 h-6" />
                <span className="text-2xl font-black text-slate-900 tabular-nums">{balance}</span>
                <span className="text-xs font-bold text-rose-600">Rubies</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Lifetime
              </div>
              <div className="text-xs font-bold text-slate-700 tabular-nums">{lifetimeEarned}</div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Ruby Shop Coming Soon</div>
                <div className="text-[11px] text-slate-500">
                  Avatar frames, board themes &amp; flair.
                </div>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
              Soon
            </span>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">Recent Activity</div>
            {loading ? (
              <div className="text-xs text-slate-400 py-4 text-center">Loading history...</div>
            ) : transactions.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">
                No Ruby transactions yet.
              </div>
            ) : (
              <div className="space-y-1.5">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {REASON_LABELS[tx.reason] ?? tx.reason}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                    <div
                      className={`font-black tabular-nums inline-flex items-center gap-1 ${
                        tx.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tx.type === 'credit' ? '+' : '-'}
                      {tx.amount}
                      <RubyIcon className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
