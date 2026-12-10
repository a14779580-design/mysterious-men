'use client';

import { useState } from 'react';
import { Loader2, Mic } from 'lucide-react';
import { Sheet } from './Sheet';

// Categories a room can be saved with (stored in rooms.category)
export const ROOM_CATEGORIES = ['Chill', 'Music', 'Game', 'Talk', 'Hindi', 'Late night'];

// Start a new room. defaultName/defaultCategory let Home cards pre-fill it
// (e.g. "Truth & Dare" opens this with a ready-made name).
export default function CreateRoomSheet({ onClose, onCreate, defaultName = '', defaultCategory = 'Chill' }) {
  const [name, setName] = useState(defaultName);
  const [cat, setCat] = useState(ROOM_CATEGORIES.includes(defaultCategory) ? defaultCategory : 'Chill');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const valid = name.trim().length >= 3;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setErr('');
    try {
      await onCreate(name, cat);
    } catch (e) {
      setErr(e?.message || 'Room could not be created. Try again.');
      setBusy(false);
    }
  };

  return (
    <Sheet title="Start a room" onClose={onClose}>
      <label className="block text-sm font-medium text-[#B4B8CE]">Room name</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 40))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="What's the room about?"
        className="mt-1.5 w-full rounded-xl border border-[#2C3359] bg-[#12152A] px-4 py-3 text-base outline-none focus:border-[#D4A657]"
      />
      <p className="mt-1 text-xs text-[#5E6488]">{name.length}/40 · at least 3 characters</p>

      <label className="mt-5 block text-sm font-medium text-[#B4B8CE]">Category</label>
      <div className="mt-2 flex flex-wrap gap-2">
        {ROOM_CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
              cat === c ? 'border-[#D4A657] bg-[#D4A657] text-[#12152A]' : 'border-[#2C3359] text-[#B4B8CE]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {err && <p className="mt-4 rounded-lg bg-[#E25555]/10 p-3 text-sm text-[#F3A5A5]">{err}</p>}

      <button
        disabled={!valid || busy}
        onClick={submit}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4A657] py-3.5 font-bold text-[#12152A] disabled:opacity-40"
      >
        {busy ? <Loader2 className="animate-spin" size={18} /> : <Mic size={18} />}
        {busy ? 'Starting room' : 'Start room'}
      </button>
    </Sheet>
  );
          }
