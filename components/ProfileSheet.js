'use client';

import { useState } from 'react';
import { Sheet } from './Sheet';
import { AVATARS } from '../lib/profile';

// Pick an avatar and display name. Used on first visit and from the Mine tab.
export default function ProfileSheet({ initial, canClose = true, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || '');
  const [avatar, setAvatar] = useState(initial?.avatar || AVATARS[0]);
  const valid = name.trim().length >= 2;

  return (
    <Sheet title={initial ? 'Edit your profile' : 'Choose your disguise'} onClose={onClose} canClose={canClose}>
      <div className="flex flex-col items-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-[#2C3359] text-5xl">{avatar}</span>
        {initial?.uid && <p className="mt-2 text-xs text-[#8A90B0]">ID: {initial.uid}</p>}
      </div>

      <div className="mt-5 grid grid-cols-6 gap-2">
        {AVATARS.map((a) => (
          <button
            key={a}
            onClick={() => setAvatar(a)}
            aria-label={`Pick avatar ${a}`}
            className={`grid aspect-square place-items-center rounded-xl text-2xl transition ${
              avatar === a ? 'bg-[#D4A657]/20 ring-2 ring-[#D4A657]' : 'bg-[#12152A]'
            }`}
          >
            {a}
          </button>
        ))}
      </div>

      <label className="mt-5 block text-sm font-medium text-[#B4B8CE]">Display name</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 20))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && valid) onSave(name, avatar);
        }}
        placeholder="e.g. Shadow"
        className="mt-1.5 w-full rounded-xl border border-[#2C3359] bg-[#12152A] px-4 py-3 text-base outline-none focus:border-[#D4A657]"
      />
      <p className="mt-1 text-xs text-[#5E6488]">{name.length}/20 · at least 2 characters</p>

      <button
        disabled={!valid}
        onClick={() => onSave(name, avatar)}
        className="mt-6 w-full rounded-xl bg-[#D4A657] py-3.5 font-bold text-[#12152A] disabled:opacity-40"
      >
        Save profile
      </button>
    </Sheet>
  );
}
