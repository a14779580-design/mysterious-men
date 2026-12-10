'use client';

import { useState } from 'react';
import { Search, MessageCircle, Megaphone } from 'lucide-react';

// Built-in chat rows shown until real DMs arrive in Phase 3
const SYSTEM_CHATS = [
  {
    id: 'team',
    name: 'MYSTERIOUS🕵🏻MEN Team',
    avatar: '🕵🏻',
    last: 'Welcome! Claim your daily rewards and join a Voice Party.',
    time: 'Today',
    official: true,
  },
];

// chats: future Phase 3 DM list, each { id, name, avatar, last, time, unread }
export default function ChatTab({ onlineUsers = [], meId, chats = [], onOpenRoom, onOpenChat, onComingSoon }) {
  const [sub, setSub] = useState('Chats');
  const [query, setQuery] = useState('');
  const others = onlineUsers.filter((u) => u.user_id !== meId);
  const q = query.trim().toLowerCase();

  const allChats = [...SYSTEM_CHATS, ...chats].filter((c) => !q || c.name.toLowerCase().includes(q));
  const contacts = others.filter((u) => !q || u.name.toLowerCase().includes(q));

  const openChat = (c) => {
    if (onOpenChat && !c.official) return onOpenChat(c);
    onComingSoon({
      title: c.name,
      emoji: c.avatar,
      text: c.official ? c.last : 'Private messages arrive in the next update.',
    });
  };

  const sayHi = () =>
    onComingSoon({ title: 'Private messages', emoji: '💬', text: 'Direct messages arrive in the next update. For now, join their room to talk.' });

  return (
    <div className="pb-6">
      <header className="sticky top-0 z-10 bg-[#12152A]/95 px-4 pt-5 pb-3 backdrop-blur">
        <div className="flex items-center gap-5">
          {['Chats', 'Contacts'].map((t) => (
            <button
              key={t}
              onClick={() => setSub(t)}
              className={`font-bold transition ${sub === t ? 'text-xl text-[#F2E6C9]' : 'text-base text-[#8A90B0]'}`}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 rounded-xl border border-[#2C3359] bg-[#1C2140] px-3 py-2.5 focus-within:border-[#D4A657]">
          <Search size={17} className="text-[#8A90B0]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={sub === 'Chats' ? 'Search chats' : 'Search people online'}
            className="w-full bg-transparent text-base outline-none placeholder:text-[#5E6488]"
          />
        </label>
      </header>

      {/* Online strip */}
      <section className="px-4 pt-1">
        <h2 className="text-sm font-bold text-[#F2E6C9]">Online now</h2>
        {others.length === 0 ? (
          <p className="mt-2 text-sm text-[#5E6488]">No one else is online. Share your app link to invite friends.</p>
        ) : (
          <div className="mt-3 flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none]">
            {others.map((u) => (
              <button key={u.user_id} onClick={() => onOpenRoom({ id: u.room_id })} className="flex w-14 shrink-0 flex-col items-center gap-1">
                <span className="relative grid h-14 w-14 place-items-center rounded-full bg-[#1C2140] text-3xl ring-2 ring-[#D4A657]/60">
                  {u.avatar}
                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#12152A] bg-[#3DD68C]" />
                </span>
                <span className="w-full truncate text-center text-[11px] text-[#B4B8CE]">{u.name}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-4 border-t border-[#2C3359] px-4">
        {sub === 'Chats' && (
          <>
            <ul className="divide-y divide-[#2C3359]">
              {allChats.map((c) => (
                <li key={c.id}>
                  <button onClick={() => openChat(c)} className="flex w-full items-center gap-3 py-3.5 text-left active:bg-[#1C2140]">
                    <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#1C2140] text-2xl">
                      {c.avatar}
                      {c.official && (
                        <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-[#D4A657] text-[#12152A]">
                          <Megaphone size={11} />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-[#F2E6C9]">{c.name}</span>
                        <span className="shrink-0 text-[11px] text-[#5E6488]">{c.time}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-sm text-[#8A90B0]">{c.last}</span>
                        {c.unread > 0 && (
                          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[#E25555] px-1.5 text-[10px] font-bold text-white">
                            {c.unread}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {chats.length === 0 && !q && (
              <div className="py-10 text-center">
                <MessageCircle size={36} className="mx-auto text-[#2C3359]" />
                <p className="mt-3 font-semibold text-[#F2E6C9]">Your chats will appear here</p>
                <p className="mt-1 text-sm text-[#8A90B0]">Private messages arrive in the next update.</p>
              </div>
            )}
          </>
        )}

        {sub === 'Contacts' &&
          (contacts.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#8A90B0]">{q ? 'No one online matches that name.' : 'No contacts online right now.'}</p>
          ) : (
            <ul className="divide-y divide-[#2C3359]">
              {contacts.map((u) => (
                <li key={u.user_id} className="flex items-center gap-3 py-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1C2140] text-2xl">{u.avatar}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[#F2E6C9]">{u.name}</span>
                    <span className="block truncate text-xs text-[#8A90B0]">In {u.room_name}</span>
                  </span>
                  <button onClick={sayHi} className="rounded-full border border-[#2C3359] px-3 py-1.5 text-xs font-semibold text-[#B4B8CE]">
                    Say hi
                  </button>
                  <button onClick={() => onOpenRoom({ id: u.room_id })} className="rounded-full bg-[#D4A657] px-3.5 py-1.5 text-xs font-bold text-[#12152A]">
                    Join
                  </button>
                </li>
              ))}
            </ul>
          ))}
      </section>
    </div>
  );
          }
