import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { Dialog, Spinner } from './shared/Dialog';
import { RubyIcon } from './shared/RubyIcon';

import { SERVER_URL } from '../utils/serverUrl';

interface TransactionRow {
  id: string;
  amount: number;
  type: 'credit' | 'debit';
  reason: string;
  createdAt: string;
}

const REASON_LABELS: Record<string, string> = {
  signup_bonus: 'Welcome Bonus',
  referral_bonus: 'Referral Bonus',
  daily_streak: 'Daily Streak Bonus',
  badge_unlock: 'Badge Reward',
  match_played: 'Match Played',
  match_won: 'Match Won',
  shop_purchase: 'Shop Purchase',
  admin_grant: 'Bonus Grant',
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
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (!open) {
      setHasLoaded(false);
      return;
    }
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) {
      setHasLoaded(true);
      return;
    }
    setLoading(true);
    fetch(`${SERVER_URL}/api/auth/transactions`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setTransactions(d.transactions ?? []);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setHasLoaded(true);
      });
  }, [open]);

  const showSpinner = loading || !hasLoaded;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidthClassName="max-w-md"
      headerContent={
        <div className="flex items-center gap-2">
          <RubyIcon className="w-5 h-5" />
          <h2 className="text-sm font-bold text-slate-900">Ruby Wallet</h2>
        </div>
      }
      subHeader={
        <div className="px-5 pt-4 pb-3 space-y-3 border-b border-slate-100">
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

          <div className="text-xs font-bold text-slate-700">Recent Activity</div>
        </div>
      }
      bodyClassName="px-5 py-3 min-h-[160px] flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:[scrollbar-width:thin] md:[&::-webkit-scrollbar]:block md:[&::-webkit-scrollbar]:w-1.5 md:[&::-webkit-scrollbar-thumb]:bg-slate-200 md:[&::-webkit-scrollbar-thumb]:rounded-full"
    >
      {showSpinner ? (
        <div className="py-10 flex justify-center">
          <Spinner />
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-xs text-slate-400 py-10 text-center">
          No Ruby transactions yet.
        </div>
      ) : (
        <div className="space-y-1.5 pb-2">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800 truncate">
                  {REASON_LABELS[tx.reason] ?? tx.reason}
                </div>
                <div className="text-[10px] text-slate-400">
                  {new Date(tx.createdAt).toLocaleString('en-US', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    hour12: true,
                  })}
                </div>
              </div>
              <div
                className={`text-xs font-black tabular-nums shrink-0 ${
                  tx.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {tx.type === 'credit' ? '+' : '-'}
                {tx.amount}
              </div>
            </div>
          ))}
        </div>
      )}
    </Dialog>
  );
}
