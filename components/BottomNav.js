'use client';

import { Compass, Radio, MessageCircle, User } from 'lucide-react';

export const TABS = [
  { id: 'home', label: 'Home', Icon: Compass },
  { id: 'party', label: 'Party', Icon: Radio },
  { id: 'chat', label: 'Chat', Icon: MessageCircle },
  { id: 'mine', label: 'Mine', Icon: User },
];

// Fixed bottom navigation. badges = { chat: 2, mine: true } shows a count or a dot.
export default function BottomNav({ tab, onChange, badges = {} }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2C3359] bg-[#151931]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      aria-label="Main"
    >
      <ul className="mx-auto flex max-w-xl">
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          const badge = badges[id];

          return (
            <li key={id} className="flex-1">
              <button
                onClick={() => onChange(id)}
                aria-current={active ? 'page' : undefined}
                className="relative flex w-full flex-col items-center gap-1 py-2.5 active:scale-95 transition"
              >
                <span
                  className={`relative grid h-8 w-12 place-items-center rounded-full transition ${
                    active ? 'bg-[#D4A657]/15 text-[#D4A657]' : 'text-[#8A90B0]'
                  }`}
                >
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} />

                  {typeof badge === 'number' && badge > 0 && (
                    <span className="absolute -top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#E25555] px-1 text-[10px] font-bold text-white">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                  {badge === true && (
                    <span className="absolute top-0 right-2 h-2.5 w-2.5 rounded-full border-2 border-[#151931] bg-[#E25555]" />
                  )}
                </span>

                <span className={`text-[11px] font-semibold ${active ? 'text-[#D4A657]' : 'text-[#8A90B0]'}`}>
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
                   }
