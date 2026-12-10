'use client';

import { useState } from 'react';
import { Bell, Gift, Mic, Users } from 'lucide-react';

const SUB_TABS = ['For You', 'Online', 'Following', 'Family'];

const GAMES = [
  { id: 'ludo', name: 'Ludo', emoji: '🎲', bg: 'bg-[#2E6BD9]' },
  { id: 'carrom', name: 'Carrom', emoji: '🎯', bg: 'bg-[#C9682E]' },
  { id: 'friends', name: 'Find Friends', emoji: '🤝', bg: 'bg-[#2E9C6B]' },
  { id: 'domino', name: 'Domino', emoji: '🎴', bg: 'bg-[#8A4FD1]' },
];

export default function HomeTab({
  activeCount = 0,
  onlineUsers = [],
  rooms = [],
  unclaimed = 0,
  meId,
  onOpenTasks,
  onBell,
  onVoiceParty,
  onBlindPick,
  onTruthDare,
  onGame,
  onOpenRoom,
  onGoTab,
}) {
  const [sub, setSub] = useState('For You');
  const others = onlineUsers.filter((u) => u.user_id !== meId);

  return (
    <div className="pb-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 px-4 pt-5 pb-3">
        <h1 className="text-[1.45rem] font-black leading-none tracking-tight text-[#F2E6C9]">
          MYSTERIOUS<span className="mx-0.5">🕵🏻</span>MEN
        </h1>
        <div className="flex items-center gap-2">
          <button onClick={onBell} aria-label="Notifications" className="grid h-10 w-10 place-items-center rounded-full bg-[#1C2140]">
            <Bell size={19} />
          </button>
          <button
            onClick={onOpenTasks}
            className="relative flex items-center gap-1.5 rounded-full bg-[#D4A657] px-3 py-2 text-sm font-bold text-[#12152A] active:scale-95"
          >
            <Gift size={16} /> Daily Tasks
            {unclaimed > 0 && <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#12152A] bg-[#E25555]" />}
          </button>
        </div>
      </header>

      {/* Active now strip */}
      <button onClick={() => setSub('Online')} className="mx-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl bg-[#1C2140] px-4 py-3 text-left">
        <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#3DD68C]" />
        <span className="text-sm">
          <b className="text-[#F2E6C9]">{activeCount}</b> <span className="text-[#8A90B0]">active now</span>
        </span>
        <span className="ml-auto flex -space-x-2">
          {onlineUsers.slice(0, 6).map((u) => (
            <span key={u.user_id} className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#1C2140] bg-[#2C3359] text-sm">
              {u.avatar}
            </span>
          ))}
        </span>
      </button>

      {/* Feature cards */}
      <section className="mt-4 grid grid-cols-2 gap-3 px-4">
        <button onClick={onVoiceParty} className="row-span-2 flex flex-col justify-between rounded-3xl bg-[#D4A657] p-4 text-left text-[#12152A] active:scale-[0.98]">
          <span className="text-4xl">🎙️</span>
          <span>
            <span className="block text-lg font-black leading-tight">Voice Party</span>
            <span className="mt-1 block text-xs font-medium opacity-80">Join a live room or start your own</span>
          </span>
        </button>
        <button onClick={onBlindPick} className="flex items-center gap-3 rounded-3xl bg-[#7B5CE0] p-4 text-left text-white active:scale-[0.98]">
          <span className="text-3xl">🎭</span>
          <span className="text-base font-bold leading-tight">Blind Pick</span>
        </button>
        <button onClick={onTruthDare} className="flex items-center gap-3 rounded-3xl bg-[#D9577A] p-4 text-left text-white active:scale-[0.98]">
          <span className="text-3xl">🔥</span>
          <span className="text-base font-bold leading-tight">Truth &amp; Dare</span>
        </button>
      </section>

      {/* Mini games */}
      <section className="mt-5 px-4">
        <h2 className="text-sm font-bold text-[#F2E6C9]">Play together</h2>
        <div className="mt-3 grid grid-cols-4 gap-3">
          {GAMES.map((g) => (
            <button key={g.id} onClick={() => onGame(g)} className="flex flex-col items-center gap-1.5 active:scale-95">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl text-3xl ${g.bg}`}>{g.emoji}</span>
              <span className="text-xs text-[#B4B8CE]">{g.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Sub tabs */}
      <nav className="sticky top-0 z-10 mt-6 flex gap-5 border-b border-[#2C3359] bg-[#12152A] px-4">
        {SUB_TABS.map((t) => (
          <button
            key={t}
            onClick={() => setSub(t)}
            className={`-mb-px border-b-2 py-2.5 text-sm font-semibold ${sub === t ? 'border-[#D4A657] text-[#F2E6C9]' : 'border-transparent text-[#8A90B0]'}`}
          >
            {t}
          </button>
        ))}
      </nav>

      <section className="px-4 pt-3">
        {sub === 'For You' &&
          (rooms.length === 0 ? (
            <Empty emoji="🔦" title="No live rooms right now" text="Start a Voice Party and others can join you." action="Start a room" onAction={onVoiceParty} />
          ) : (
            <ul className="space-y-2.5">
              {rooms.slice(0, 8).map((r) => (
                <li key={r.id}>
                  <button onClick={() => onOpenRoom(r)} className="flex w-full items-center gap-3 rounded-2xl bg-[#1C2140] p-3 text-left active:scale-[0.99]">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#2C3359] text-3xl">{r.host_avatar}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-[#F2E6C9]">{r.name}</span>
                      <span className="block truncate text-xs text-[#8A90B0]">{r.host_name} · {r.category}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1 text-xs text-[#8A90B0]">
                      <span className="flex items-center gap-1"><Mic size={12} /> {r.speakers.length}</span>
                      <span className="flex items-center gap-1"><Users size={12} /> {r.total}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {sub === 'Online' &&
          (others.length === 0 ? (
            <Empty emoji="🌙" title="No one else is online yet" text="Share your app link with friends to fill the rooms." />
          ) : (
            <ul className="divide-y divide-[#2C3359]">
              {others.map((u) => (
                <li key={u.user_id} className="flex items-center gap-3 py-3">
                  <span className="relative grid h-11 w-11 place-items-center rounded-full bg-[#1C2140] text-2xl">
                    {u.avatar}
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#12152A] bg-[#3DD68C]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[#F2E6C9]">{u.name}</span>
                    <span className="block truncate text-xs text-[#8A90B0]">In {u.room_name}</span>
                  </span>
                  <button onClick={() => onOpenRoom({ id: u.room_id })} className="rounded-full bg-[#D4A657] px-4 py-1.5 text-sm font-bold text-[#12152A]">
                    Join
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {sub === 'Following' && (
          <Empty emoji="⭐" title="You're not following anyone yet" text="Following arrives in a later update." action="Find people online" onAction={() => setSub('Online')} />
        )}

        {sub === 'Family' && (
          <Empty emoji="🏠" title="Families are coming soon" text="Create or join a family to hang out with your crew." action="Open Chat" onAction={() => onGoTab('chat')} />
        )}
      </section>
    </div>
  );
}

function Empty({ emoji, title, text, action, onAction }) {
  return (
    <div className="py-10 text-center">
      <p className="text-5xl">{emoji}</p>
      <p className="mt-3 font-semibold text-[#F2E6C9]">{title}</p>
      <p className="mt-1 text-sm text-[#8A90B0]">{text}</p>
      {action && (
        <button onClick={onAction} className="mt-4 rounded-full bg-[#2C3359] px-5 py-2.5 text-sm font-semibold text-[#F2E6C9]">
          {action}
        </button>
      )}
    </div>
  );
        }
