'use client';

import { useMemo, useState } from 'react';
import { Plus, Mic, Users, Loader2, Trophy } from 'lucide-react';

const SUB_TABS = ['Explore', 'Event', 'Ranking', 'Family'];
export const PARTY_PILLS = ['Recommend', 'New', 'Game', 'Chill', 'Music', 'Hindi'];

const CAT_COLORS = {
  Game: 'bg-[#2E6BD9]',
  Gaming: 'bg-[#2E6BD9]',
  Chill: 'bg-[#2E9C6B]',
  Music: 'bg-[#8A4FD1]',
  Hindi: 'bg-[#C9682E]',
  Talk: 'bg-[#D9577A]',
  'Late night': 'bg-[#3B4A8C]',
};

function filterRooms(rooms, pill) {
  if (pill === 'Recommend') return [...rooms].sort((a, b) => b.total - a.total);
  if (pill === 'New') return [...rooms].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  if (pill === 'Game') return rooms.filter((r) => r.category === 'Game' || r.category === 'Gaming');
  return rooms.filter((r) => r.category === pill);
}

export default function PartyTab({ rooms = [], loading, error, onRetry, onOpenRoom, onCreate, pill, onPill }) {
  const [sub, setSub] = useState('Explore');
  const list = useMemo(() => filterRooms(rooms, pill), [rooms, pill]);
  const ranking = useMemo(() => [...rooms].sort((a, b) => b.total - a.total).slice(0, 10), [rooms]);

  return (
    <div className="pb-6">
      {/* Header with sub tabs + create */}
      <header className="sticky top-0 z-10 bg-[#12152A]/95 backdrop-blur">
        <div className="flex items-center gap-4 px-4 pt-5 pb-2">
          {SUB_TABS.map((t) => (
            <button
              key={t}
              onClick={() => setSub(t)}
              className={`font-bold transition ${sub === t ? 'text-xl text-[#F2E6C9]' : 'text-base text-[#8A90B0]'}`}
            >
              {t}
            </button>
          ))}
          <button
            onClick={onCreate}
            aria-label="Start a room"
            className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#D4A657] text-[#12152A] active:scale-95"
          >
            <Plus size={22} strokeWidth={3} />
          </button>
        </div>

        {sub === 'Explore' && (
          <div className="flex gap-2 overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none]">
            {PARTY_PILLS.map((p) => (
              <button
                key={p}
                onClick={() => onPill(p)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                  pill === p ? 'border-[#D4A657] bg-[#D4A657] text-[#12152A]' : 'border-[#2C3359] text-[#B4B8CE]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </header>

      <section className="px-4 pt-2">
        {loading && (
          <p className="flex items-center justify-center gap-2 py-16 text-[#8A90B0]">
            <Loader2 className="animate-spin" size={20} /> Loading rooms
          </p>
        )}

        {!loading && error && (
          <div className="mt-4 rounded-xl border border-[#E25555]/40 bg-[#E25555]/10 p-4 text-sm">
            <p className="font-semibold text-[#F3A5A5]">Couldn't load rooms.</p>
            <p className="mt-1">{error}</p>
            <button onClick={onRetry} className="mt-3 rounded-lg bg-[#2C3359] px-4 py-2 font-semibold">Try again</button>
          </div>
        )}

        {!loading && !error && sub === 'Explore' &&
          (list.length === 0 ? (
            <Empty
              emoji="🔦"
              title={pill === 'Recommend' || pill === 'New' ? 'No live rooms yet' : `No ${pill} rooms live`}
              text="Start one and others can join you."
              action="Start a room"
              onAction={onCreate}
            />
          ) : (
            <ul className="grid grid-cols-2 gap-3">
              {list.map((r) => (
                <li key={r.id}>
                  <RoomCard room={r} onOpen={() => onOpenRoom(r)} />
                </li>
              ))}
            </ul>
          ))}

        {!loading && !error && sub === 'Ranking' &&
          (ranking.length === 0 ? (
            <Empty emoji="🏆" title="No rooms to rank yet" text="The busiest live rooms will show here." />
          ) : (
            <ol className="space-y-2">
              {ranking.map((r, i) => (
                <li key={r.id}>
                  <button onClick={() => onOpenRoom(r)} className="flex w-full items-center gap-3 rounded-2xl bg-[#1C2140] p-3 text-left">
                    <span className={`w-7 text-center text-lg font-black ${i < 3 ? 'text-[#D4A657]' : 'text-[#5E6488]'}`}>
                      {i < 3 ? <Trophy size={20} className="mx-auto" /> : i + 1}
                    </span>
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#2C3359] text-2xl">{r.host_avatar}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-[#F2E6C9]">{r.name}</span>
                      <span className="block truncate text-xs text-[#8A90B0]">{r.host_name}</span>
                    </span>
                    <span className="flex items-center gap-1 text-sm font-semibold text-[#B4B8CE]"><Users size={14} /> {r.total}</span>
                  </button>
                </li>
              ))}
            </ol>
          ))}

        {sub === 'Event' && <Empty emoji="🎉" title="No events scheduled" text="Room events and contests are coming in a later update." />}
        {sub === 'Family' && <Empty emoji="🏠" title="Family rooms are coming soon" text="Families will get their own private rooms." />}
      </section>
    </div>
  );
}

function RoomCard({ room, onOpen }) {
  const color = CAT_COLORS[room.category] || 'bg-[#2C3359]';

  return (
    <button onClick={onOpen} className="flex w-full flex-col overflow-hidden rounded-2xl bg-[#1C2140] text-left active:scale-[0.98]">
      <div className={`relative grid aspect-[4/3] place-items-center ${color}`}>
        <span className="text-5xl">{room.host_avatar}</span>
        <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-bold text-white">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF6B6B]" /> LIVE
        </span>
        <span className="absolute top-2 right-2 rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white">
          {room.category}
        </span>
        <span className="absolute bottom-2 left-2 flex -space-x-1.5">
          {room.speakers.slice(0, 4).map((s) => (
            <span key={s.user_id} className="grid h-6 w-6 place-items-center rounded-full border border-white/40 bg-black/30 text-xs">
              {s.avatar}
            </span>
          ))}
        </span>
      </div>
      <div className="p-2.5">
        <p className="line-clamp-1 text-sm font-bold text-[#F2E6C9]">{room.name}</p>
        <p className="mt-1 flex items-center gap-3 text-xs text-[#8A90B0]">
          <span className="flex items-center gap-1"><Mic size={11} /> {room.speakers.length}/8</span>
          <span className="flex items-center gap-1"><Users size={11} /> {room.total}</span>
        </p>
      </div>
    </button>
  );
}

function Empty({ emoji, title, text, action, onAction }) {
  return (
    <div className="py-14 text-center">
      <p className="text-5xl">{emoji}</p>
      <p className="mt-3 font-semibold text-[#F2E6C9]">{title}</p>
      <p className="mt-1 text-sm text-[#8A90B0]">{text}</p>
      {action && (
        <button onClick={onAction} className="mt-4 rounded-full bg-[#D4A657] px-5 py-2.5 text-sm font-bold text-[#12152A]">
          {action}
        </button>
      )}
    </div>
  );
          }
