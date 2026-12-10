'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, Users, Mic, Search, Pencil, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

const PROFILE_KEY = 'mm_profile';

const AVATARS = ['🕵🏻', '🎩', '🦉', '🐺', '🦊', '🐈‍⬛', '🎭', '🌙', '🗝️', '🔦', '🃏', '🦇'];

const CATEGORIES = ['All', 'Chill', 'Music', 'Gaming', 'Talk', 'Late night', 'Hindi'];

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'g-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export default function Lobby() {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  // Load the guest profile saved on this phone
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
      if (saved && saved.id && saved.name && saved.avatar) {
        setProfile(saved);
      } else {
        setProfileOpen(true);
      }
    } catch {
      setProfileOpen(true);
    }
  }, []);

  const saveProfile = (name, avatar) => {
    const next = { id: profile?.id || makeId(), name: name.trim(), avatar };
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {}
    setProfile(next);
    setProfileOpen(false);
  };

  // Fetch live rooms with their members
  const fetchRooms = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('rooms')
      .select('id, name, category, host_name, host_avatar, created_at, room_members(user_id, avatar, seat_number)')
      .eq('is_live', true)
      .order('created_at', { ascending: false })
      .limit(50);

    if (err) {
      setError(err.message);
    } else {
      setError('');
      setRooms(data || []);
    }
    setLoading(false);
  }, []);

  // Realtime: refresh the list whenever rooms or members change
  useEffect(() => {
    fetchRooms();
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(fetchRooms, 400);
    };
    const channel = supabase
      .channel('lobby-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, refresh)
      .subscribe();

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [fetchRooms]);

  const visibleRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms
      .filter((r) => (r.room_members || []).length > 0)
      .filter((r) => category === 'All' || r.category === category)
      .filter((r) => !q || r.name.toLowerCase().includes(q) || (r.host_name || '').toLowerCase().includes(q));
  }, [rooms, category, query]);

  const createRoom = async (name, cat) => {
    const { data, error: err } = await supabase
      .from('rooms')
      .insert({
        name: name.trim(),
        category: cat,
        host_id: profile.id,
        host_name: profile.name,
        host_avatar: profile.avatar,
        is_live: true,
      })
      .select('id')
      .single();

    if (err) throw new Error(err.message);
    router.push(`/room/${data.id}`);
  };

  const openCreate = () => {
    if (!profile) {
      setProfileOpen(true);
      return;
    }
    setCreateOpen(true);
  };

  return (
    <main className="min-h-screen bg-[#12152A] text-[#D8DAE6] pb-28">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#12152A]/95 backdrop-blur border-b border-[#2C3359]">
        <div className="mx-auto max-w-xl px-4 pt-5 pb-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-[1.6rem] font-black leading-none tracking-tight text-[#F2E6C9]">
              MYSTERIOUS<span className="mx-0.5">🕵🏻</span>MEN
            </h1>
            <p className="mt-1.5 text-sm text-[#8A90B0]">Live voice rooms. Take a seat or just listen.</p>
          </div>
          {profile && (
            <button
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2 rounded-full border border-[#2C3359] bg-[#1C2140] pl-1 pr-3 py-1 active:scale-95 transition"
              aria-label="Edit your profile"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#2C3359] text-xl">{profile.avatar}</span>
              <span className="max-w-[90px] truncate text-sm font-semibold">{profile.name}</span>
              <Pencil size={14} className="text-[#8A90B0]" />
            </button>
          )}
        </div>

        {/* Search */}
        <div className="mx-auto max-w-xl px-4">
          <label className="flex items-center gap-2 rounded-xl bg-[#1C2140] px-3 py-2.5 border border-[#2C3359] focus-within:border-[#D4A657]">
            <Search size={18} className="text-[#8A90B0]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rooms or hosts"
              className="w-full bg-transparent text-base outline-none placeholder:text-[#5E6488]"
            />
          </label>
        </div>

        {/* Category chips */}
        <div className="mx-auto max-w-xl px-4 py-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium border transition ${
                category === c
                  ? 'bg-[#D4A657] text-[#12152A] border-[#D4A657]'
                  : 'bg-transparent text-[#B4B8CE] border-[#2C3359]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      {/* Room list */}
      <section className="mx-auto max-w-xl px-4 pt-2">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-16 text-[#8A90B0]">
            <Loader2 className="animate-spin" size={20} /> Loading rooms
          </div>
        )}

        {!loading && error && (
          <div className="mt-6 rounded-xl border border-[#E25555]/40 bg-[#E25555]/10 p-4 text-sm">
            <p className="font-semibold text-[#F3A5A5]">Couldn't load rooms.</p>
            <p className="mt-1 text-[#D8DAE6]">{error}</p>
            <p className="mt-2 text-[#8A90B0]">Check your Supabase keys and that the tables exist.</p>
            <button onClick={fetchRooms} className="mt-3 rounded-lg bg-[#2C3359] px-4 py-2 font-semibold">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && visibleRooms.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-5xl">🔦</p>
            <p className="mt-4 text-lg font-semibold text-[#F2E6C9]">No live rooms here yet</p>
            <p className="mt-1 text-sm text-[#8A90B0]">Start one and others can join you.</p>
            <button
              onClick={openCreate}
              className="mt-5 rounded-full bg-[#D4A657] px-6 py-3 font-bold text-[#12152A] active:scale-95 transition"
            >
              Start a room
            </button>
          </div>
        )}

        <ul className="divide-y divide-[#2C3359]">
          {visibleRooms.map((room) => (
            <RoomRow key={room.id} room={room} onOpen={() => router.push(`/room/${room.id}`)} />
          ))}
        </ul>
      </section>

      {/* Floating create button */}
      <button
        onClick={openCreate}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full bg-[#D4A657] px-6 py-3.5 font-bold text-[#12152A] shadow-[0_8px_24px_rgba(212,166,87,0.35)] active:scale-95 transition"
      >
        <Plus size={20} strokeWidth={3} /> Start a room
      </button>

      {profileOpen && (
        <ProfileSheet
          initial={profile}
          canClose={!!profile}
          onClose={() => setProfileOpen(false)}
          onSave={saveProfile}
        />
      )}

      {createOpen && <CreateRoomSheet onClose={() => setCreateOpen(false)} onCreate={createRoom} />}
    </main>
  );
}

function RoomRow({ room, onOpen }) {
  const members = room.room_members || [];
  const speakers = members.filter((m) => m.seat_number > 0);
  const total = members.length;

  return (
    <li>
      <button onClick={onOpen} className="w-full py-4 text-left active:bg-[#1C2140] transition rounded-lg">
        <div className="flex items-center gap-2 text-xs">
          <span className="flex items-center gap-1 font-bold text-[#E25555]">
            <span className="h-2 w-2 rounded-full bg-[#E25555] animate-pulse" /> Live
          </span>
          {room.category && <span className="text-[#8A90B0]">{room.category}</span>}
        </div>

        <h2 className="mt-1.5 text-lg font-bold leading-snug text-[#F2E6C9] line-clamp-2">{room.name}</h2>

        <div className="mt-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {speakers.slice(0, 4).map((s) => (
                <span
                  key={s.user_id}
                  className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#12152A] bg-[#2C3359] text-base"
                >
                  {s.avatar}
                </span>
              ))}
            </div>
            <span className="text-sm text-[#B4B8CE] truncate max-w-[150px]">
              {room.host_avatar} {room.host_name}
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-[#8A90B0]">
            <span className="flex items-center gap-1">
              <Mic size={14} /> {speakers.length}
            </span>
            <span className="flex items-center gap-1">
              <Users size={14} /> {total}
            </span>
          </div>
        </div>
      </button>
    </li>
  );
}

function Sheet({ title, onClose, canClose = true, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={canClose ? onClose : undefined}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-t-3xl border-t border-[#2C3359] bg-[#1C2140] px-5 pt-4 pb-8 max-h-[90vh] overflow-y-auto"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#2C3359]" />
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-bold text-[#F2E6C9]">{title}</h3>
          {canClose && (
            <button onClick={onClose} className="rounded-full p-2 bg-[#2C3359]" aria-label="Close">
              <X size={18} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

function ProfileSheet({ initial, canClose, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || '');
  const [avatar, setAvatar] = useState(initial?.avatar || AVATARS[0]);
  const valid = name.trim().length >= 2;

  return (
    <Sheet title={initial ? 'Edit your profile' : 'Choose your disguise'} onClose={onClose} canClose={canClose}>
      <div className="flex flex-col items-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-[#2C3359] text-5xl">{avatar}</span>
      </div>

      <div className="mt-5 grid grid-cols-6 gap-2">
        {AVATARS.map((a) => (
          <button
            key={a}
            onClick={() => setAvatar(a)}
            className={`grid aspect-square place-items-center rounded-xl text-2xl transition ${
              avatar === a ? 'bg-[#D4A657]/20 ring-2 ring-[#D4A657]' : 'bg-[#12152A]'
            }`}
            aria-label={`Pick avatar ${a}`}
          >
            {a}
          </button>
        ))}
      </div>

      <label className="mt-5 block text-sm font-medium text-[#B4B8CE]">Display name</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 20))}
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

function CreateRoomSheet({ onClose, onCreate }) {
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Chill');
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
      setErr(e.message || 'Room could not be created.');
      setBusy(false);
    }
  };

  return (
    <Sheet title="Start a room" onClose={onClose}>
      <label className="block text-sm font-medium text-[#B4B8CE]">Room name</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 40))}
        placeholder="What's the room about?"
        className="mt-1.5 w-full rounded-xl border border-[#2C3359] bg-[#12152A] px-4 py-3 text-base outline-none focus:border-[#D4A657]"
      />
      <p className="mt-1 text-xs text-[#5E6488]">{name.length}/40</p>

      <label className="mt-5 block text-sm font-medium text-[#B4B8CE]">Category</label>
      <div className="mt-2 flex flex-wrap gap-2">
        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium border ${
              cat === c ? 'bg-[#D4A657] text-[#12152A] border-[#D4A657]' : 'border-[#2C3359] text-[#B4B8CE]'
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
