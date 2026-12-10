'use client';

import { Check } from 'lucide-react';
import { Sheet } from './Sheet';
import { DAILY_TASKS } from '../lib/profile';

const TASK_EMOJI = { checkin: '📅', join_room: '🎧', start_room: '🎙️' };

function Reward({ coins, diamonds }) {
  return (
    <span className="flex items-center gap-2 text-xs font-semibold">
      {coins > 0 && <span className="text-[#F2C94C]">🪙 +{coins}</span>}
      {diamonds > 0 && <span className="text-[#7FD4F5]">💎 +{diamonds}</span>}
    </span>
  );
}

// Daily tasks: complete them, then tap Claim to add coins/diamonds to the wallet.
export default function DailyTasksSheet({ wallet, onClaim, onClose }) {
  const done = wallet?.done || [];
  const claimed = wallet?.claimed || [];

  return (
    <Sheet title="Daily tasks" onClose={onClose}>
      <div className="flex gap-3">
        <div className="flex-1 rounded-2xl bg-[#12152A] px-4 py-3">
          <p className="text-xs text-[#8A90B0]">Coins</p>
          <p className="mt-0.5 text-xl font-bold text-[#F2C94C]">🪙 {wallet?.coins ?? 0}</p>
        </div>
        <div className="flex-1 rounded-2xl bg-[#12152A] px-4 py-3">
          <p className="text-xs text-[#8A90B0]">Diamonds</p>
          <p className="mt-0.5 text-xl font-bold text-[#7FD4F5]">💎 {wallet?.diamonds ?? 0}</p>
        </div>
      </div>

      <ul className="mt-5 space-y-2.5">
        {DAILY_TASKS.map((t) => {
          const isDone = done.includes(t.id);
          const isClaimed = claimed.includes(t.id);

          return (
            <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-[#12152A] px-3.5 py-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#1C2140] text-2xl">
                {TASK_EMOJI[t.id] || '⭐'}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#F2E6C9]">{t.title}</p>
                <p className="truncate text-xs text-[#8A90B0]">{t.hint}</p>
                <div className="mt-1">
                  <Reward coins={t.coins} diamonds={t.diamonds} />
                </div>
              </div>

              {isClaimed ? (
                <span className="flex items-center gap-1 rounded-full bg-[#2C3359] px-3 py-1.5 text-xs font-semibold text-[#8A90B0]">
                  <Check size={14} /> Claimed
                </span>
              ) : isDone ? (
                <button
                  onClick={() => onClaim(t.id)}
                  className="rounded-full bg-[#D4A657] px-4 py-1.5 text-sm font-bold text-[#12152A] active:scale-95"
                >
                  Claim
                </button>
              ) : (
                <span className="rounded-full border border-[#2C3359] px-3 py-1.5 text-xs font-medium text-[#5E6488]">
                  To do
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-center text-xs text-[#5E6488]">Tasks reset every day at midnight.</p>
    </Sheet>
  );
                    }
