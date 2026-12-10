'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Mic, MicOff, Send, Crown, Plus, Users, Volume2, Loader2, LogOut } from 'lucide-react';
import { supabase } from '../../../lib/supabase';

const PROFILE_KEY = 'mm_profile';
const SEATS = [1, 2, 3, 4, 5, 6, 7, 8];
// Free STUN servers. Add a TURN server here later for strict mobile networks.
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
const MEMBER_COLS = 'id, user_id, name, avatar, seat_number, is_muted, joined_at';
const MSG_COLS = 'id, user_id, name, avatar, content, created_at';

export default function RoomPage() {
  const { id: roomId } = useParams();
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [room, setRoom] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errorText, setErrorText] = useState('');
  const [members, setMembers] = useState([]);
  const [online, setOnline] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [muted, setMuted] = useState(true);
  const [micBusy, setMicBusy] = useState(false);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [toast, setToast] = useState('');
  const meRef = useRef(null), chRef = useRef(null), peers = useRef(new Map());
  const streamRef = useRef(null), endRef = useRef(null), toastT = useRef(null), leaving = useRef(false);

  const flash = (t) => { setToast(t); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(''), 3000); };

  // ---------- WebRTC: mesh audio, signaling over Supabase broadcast ----------
  const signal = useCallback((p) => {
    chRef.current?.send({ type: 'broadcast', event: 'signal', payload: { ...p, from: meRef.current.id } });
  }, []);

  const closePeer = useCallback((pid) => {
    const p = peers.current.get(pid);
    if (!p) return;
    try { p.pc.close(); } catch {}
    if (p.audio) { p.audio.pause(); p.audio.srcObject = null; }
    peers.current.delete(pid);
  }, []);

  const getPeer = useCallback((pid) => {
    if (peers.current.has(pid)) return peers.current.get(pid);
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const p = { pc, polite: meRef.current.id > pid, making: false, ignore: false, sender: null, audio: null };
    p.sendDesc = () => signal({ to: pid, description: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
    peers.current.set(pid, p);
    pc.onnegotiationneeded = async () => {
      try { p.making = true; await pc.setLocalDescription(); p.sendDesc(); }
      catch (e) { console.warn(e); } finally { p.making = false; }
    };
    pc.onicecandidate = ({ candidate }) => { if (candidate) signal({ to: pid, candidate: candidate.toJSON() }); };
    pc.ontrack = ({ track, streams }) => {
      if (!p.audio) { p.audio = new Audio(); p.audio.autoplay = true; }
      p.audio.srcObject = streams[0] || new MediaStream([track]);
      p.audio.play().catch(() => setNeedsUnlock(true));
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') { try { pc.restartIce(); } catch {} }
    };
    const s = streamRef.current;
    if (s) p.sender = pc.addTrack(s.getAudioTracks()[0], s);
    return p;
  }, [signal]);

  const onSignal = useCallback(async ({ from, to, description, candidate }) => {
    if (!meRef.current || to !== meRef.current.id || from === to) return;
    const p = getPeer(from), pc = p.pc;
    try {
      if (description) {
        const collision = description.type === 'offer' && (p.making || pc.signalingState !== 'stable');
        p.ignore = !p.polite && collision;
        if (p.ignore) return;
        await pc.setRemoteDescription(description);
        if (description.type === 'offer') { await pc.setLocalDescription(); p.sendDesc(); }
      } else if (candidate) {
        await pc.addIceCandidate(candidate).catch((e) => { if (!p.ignore) console.warn(e); });
      }
    } catch (e) { console.warn(e); }
  }, [getPeer]);

  const startMic = useCallback(async () => {
    if (streamRef.current) return streamRef.current;
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const track = s.getAudioTracks()[0];
    track.enabled = false;
    streamRef.current = s;
    peers.current.forEach((p) => { if (!p.sender && p.pc.connectionState !== 'closed') p.sender = p.pc.addTrack(track, s); });
    return s;
  }, []);

  const stopMic = useCallback(() => {
    const s = streamRef.current;
    if (!s) return;
    peers.current.forEach((p) => { if (p.sender) { try { p.pc.removeTrack(p.sender); } catch {} p.sender = null; } });
    s.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMuted(true);
  }, []);

  // ---------- Data + realtime ----------
  const fetchMembers = useCallback(async () => {
    const { data } = await supabase.from('room_members').select(MEMBER_COLS).eq('room_id', roomId).order('joined_at');
    if (data) setMembers(data);
  }, [roomId]);

  useEffect(() => {
    let cancelled = false, timer, profile = null;
    try { profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch {}
    if (!profile?.id) { router.replace('/'); return; }
    meRef.current = profile;
    setMe(profile);
    const removeMe = () => supabase.from('room_members').delete().eq('room_id', roomId).eq('user_id', profile.id).then(() => {}, () => {});
    const fail = (msg) => { setErrorText(msg); setStatus('error'); };

    (async () => {
      const { data: r, error: rErr } = await supabase.from('rooms').select('*').eq('id', roomId).maybeSingle();
      if (cancelled) return;
      if (rErr) return fail(rErr.message);
      if (!r || !r.is_live) return setStatus('missing');
      setRoom(r);
      const isHost = r.host_id === profile.id;
      const base = { room_id: roomId, user_id: profile.id, name: profile.name, avatar: profile.avatar, is_muted: true };
      const join = (seat) => supabase.from('room_members').upsert({ ...base, seat_number: seat }, { onConflict: 'room_id,user_id' });
      let { error: jErr } = await join(isHost ? 1 : 0);
      if (jErr && isHost) ({ error: jErr } = await join(0));
      if (cancelled) return;
      if (jErr) return fail(jErr.message);
      const { data: msgs } = await supabase.from('room_messages').select(MSG_COLS).eq('room_id', roomId).order('created_at', { ascending: false }).limit(50);
      await fetchMembers();
      if (cancelled) return;
      setMessages((msgs || []).reverse());
      setStatus('ready');

      const ch = supabase.channel(`room-${roomId}`, { config: { broadcast: { self: false }, presence: { key: profile.id } } });
      chRef.current = ch;
      ch.on('broadcast', { event: 'signal' }, ({ payload }) => onSignal(payload))
        .on('presence', { event: 'sync' }, () => {
          const ids = Object.keys(ch.presenceState());
          setOnline(new Set(ids));
          ids.forEach((pid) => { if (pid !== profile.id) getPeer(pid); });
          [...peers.current.keys()].forEach((pid) => { if (!ids.includes(pid)) closePeer(pid); });
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, () => {
          clearTimeout(timer);
          timer = setTimeout(fetchMembers, 250);
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${roomId}` },
          ({ new: m }) => setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m].slice(-200))))
        .subscribe((s) => { if (s === 'SUBSCRIBED') ch.track({ name: profile.name, at: Date.now() }); });
    })();

    window.addEventListener('pagehide', removeMe);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener('pagehide', removeMe);
      stopMic();
      [...peers.current.keys()].forEach(closePeer);
      if (chRef.current) { supabase.removeChannel(chRef.current); chRef.current = null; }
      if (!leaving.current) removeMe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // ---------- Derived state ----------
  const visible = useMemo(() => (online ? members.filter((m) => online.has(m.user_id) || m.user_id === me?.id) : members), [members, online, me]);
  const mine = visible.find((m) => m.user_id === me?.id);
  const mySeat = mine?.seat_number || 0;
  const seatOf = useMemo(() => Object.fromEntries(visible.filter((m) => m.seat_number > 0).map((m) => [m.seat_number, m])), [visible]);
  const audience = visible.filter((m) => m.seat_number === 0);

  useEffect(() => { if (mine && mySeat === 0 && streamRef.current) stopMic(); }, [mine, mySeat, stopMic]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length]);

  // ---------- Actions ----------
  const patchMe = (c) => setMembers((prev) => prev.map((m) => (m.user_id === me.id ? { ...m, ...c } : m)));
  const updateMe = (c) => supabase.from('room_members').update(c).eq('id', mine.id);

  const onSeatTap = async (n) => {
    if (!me || !mine) return;
    const holder = seatOf[n];
    if (holder && holder.user_id !== me.id) return flash(`${holder.name} is on this seat`);
    if (holder) {
      stopMic();
      patchMe({ seat_number: 0, is_muted: true });
      const { error } = await updateMe({ seat_number: 0, is_muted: true });
      if (error) { flash(error.message); fetchMembers(); }
      return;
    }
    const stale = members.find((m) => m.seat_number === n && m.user_id !== me.id);
    if (stale) await supabase.from('room_members').delete().eq('id', stale.id);
    const { error } = await updateMe({ seat_number: n, is_muted: true });
    if (error) { flash(error.code === '23505' ? 'Someone just took that seat' : error.message); fetchMembers(); return; }
    const track = streamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = false;
    setMuted(true);
    patchMe({ seat_number: n, is_muted: true });
    flash('You are on a seat. Tap the mic to talk.');
  };

  const toggleMic = async () => {
    if (!mine || !mySeat || micBusy) return;
    setMicBusy(true);
    try {
      const s = await startMic();
      const next = !muted;
      s.getAudioTracks()[0].enabled = !next;
      setMuted(next);
      patchMe({ is_muted: next });
      await updateMe({ is_muted: next });
    } catch (e) {
      flash(e?.name === 'NotAllowedError' ? 'Microphone blocked. Allow mic access for this site in Chrome settings.' : 'Could not start the microphone.');
    } finally { setMicBusy(false); }
  };

  const sendMessage = async () => {
    const text = draft.trim();
    if (!text || !me) return;
    setDraft('');
    const { data, error } = await supabase.from('room_messages')
      .insert({ room_id: roomId, user_id: me.id, name: me.name, avatar: me.avatar, content: text.slice(0, 300) }).select(MSG_COLS).single();
    if (error) { flash('Message not sent. Try again.'); setDraft(text); return; }
    setMessages((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data]));
  };

  const unlockAudio = () => { peers.current.forEach((p) => p.audio?.play().catch(() => {})); setNeedsUnlock(false); };

  const leaveRoom = async () => {
    leaving.current = true;
    stopMic();
    if (me) await supabase.from('room_members').delete().eq('room_id', roomId).eq('user_id', me.id);
    router.push('/');
  };

  // ---------- Screens ----------
  if (status === 'loading') return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#12152A] text-[#8A90B0]">
      <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={20} /> Joining room</span>
    </main>
  );

  if (status !== 'ready') return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#12152A] px-6 text-center text-[#D8DAE6]">
      <div>
        <p className="text-5xl">🔦</p>
        <p className="mt-4 text-lg font-semibold text-[#F2E6C9]">{status === 'missing' ? 'This room has ended' : "Couldn't join this room"}</p>
        {errorText && <p className="mt-2 text-sm text-[#8A90B0]">{errorText}</p>}
        <button onClick={() => router.push('/')} className="mt-6 rounded-full bg-[#D4A657] px-6 py-3 font-bold text-[#12152A]">Back to rooms</button>
      </div>
    </main>
  );

  return (
    <main className="flex h-[100dvh] flex-col bg-[#12152A] text-[#D8DAE6]">
      <header className="flex items-center gap-3 border-b border-[#2C3359] px-3 py-3">
        <button onClick={leaveRoom} className="rounded-full bg-[#1C2140] p-2" aria-label="Back to rooms"><ArrowLeft size={20} /></button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-[#F2E6C9]">{room?.name}</h1>
          <p className="flex items-center gap-2 text-xs text-[#8A90B0]">
            <span className="flex items-center gap-1 font-bold text-[#E25555]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E25555]" /> Live</span>
            {room?.category && <span>{room.category}</span>}
            <span className="flex items-center gap-1"><Users size={12} /> {visible.length}</span>
          </p>
        </div>
        <button onClick={leaveRoom} className="flex items-center gap-1.5 rounded-full border border-[#E25555]/50 px-3 py-1.5 text-sm font-semibold text-[#F3A5A5]"><LogOut size={15} /> Leave</button>
      </header>

      {needsUnlock && (
        <button onClick={unlockAudio} className="flex items-center justify-center gap-2 bg-[#D4A657] py-2.5 text-sm font-bold text-[#12152A]"><Volume2 size={16} /> Tap to turn on room sound</button>
      )}

      <section className="px-4 pt-4 pb-2">
        <div className="grid grid-cols-4 gap-y-4">
          {SEATS.map((n) => {
            const h = seatOf[n], isMe = h?.user_id === me?.id, live = h && !h.is_muted;
            return (
              <button key={n} onClick={() => onSeatTap(n)} className="flex flex-col items-center gap-1.5" aria-label={h ? `Seat ${n}: ${h.name}` : `Empty seat ${n}`}>
                <span className={`relative grid h-16 w-16 place-items-center rounded-full text-3xl ${h ? 'bg-[#2C3359]' : 'border-2 border-dashed border-[#2C3359] text-[#5E6488]'} ${live ? 'ring-2 ring-[#D4A657] ring-offset-2 ring-offset-[#12152A]' : ''}`}>
                  {h ? h.avatar : <Plus size={20} />}
                  {h && h.user_id === room?.host_id && <Crown size={16} fill="currentColor" className="absolute -top-2 left-1/2 -translate-x-1/2 text-[#D4A657]" />}
                  {h && (
                    <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-[#2C3359] bg-[#12152A]">
                      {h.is_muted ? <MicOff size={12} className="text-[#E25555]" /> : <Mic size={12} className="text-[#D4A657]" />}
                    </span>
                  )}
                </span>
                <span className={`max-w-[72px] truncate text-xs ${isMe ? 'font-semibold text-[#D4A657]' : 'text-[#B4B8CE]'}`}>{h ? (isMe ? 'You' : h.name) : `Seat ${n}`}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-center text-xs text-[#5E6488]">{mySeat ? 'Tap your seat to step down' : 'Tap an empty seat to speak'}</p>
      </section>

      <section className="border-y border-[#2C3359] px-4 py-2.5">
        <p className="text-xs font-semibold text-[#8A90B0]">Listening ({audience.length})</p>
        <div className="mt-2 flex gap-3 overflow-x-auto [scrollbar-width:none]">
          {audience.map((m) => (
            <div key={m.user_id} className="flex w-12 shrink-0 flex-col items-center gap-1">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#1C2140] text-xl">{m.avatar}</span>
              <span className="w-full truncate text-center text-[10px] text-[#B4B8CE]">{m.user_id === me?.id ? 'You' : m.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {messages.length === 0 && <p className="pt-6 text-center text-sm text-[#5E6488]">No messages yet. Say hi to the room.</p>}
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className="flex gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1C2140] text-base">{m.avatar}</span>
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${m.user_id === me?.id ? 'text-[#D4A657]' : 'text-[#8A90B0]'}`}>{m.user_id === me?.id ? 'You' : m.name}</p>
                <p className="break-words text-sm leading-relaxed">{m.content}</p>
              </div>
            </li>
          ))}
        </ul>
        <div ref={endRef} />
      </section>

      <footer className="flex items-center gap-2 border-t border-[#2C3359] bg-[#1C2140] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {mySeat > 0 && (
          <button onClick={toggleMic} disabled={micBusy} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full active:scale-95 ${muted ? 'bg-[#2C3359] text-[#F3A5A5]' : 'bg-[#D4A657] text-[#12152A]'}`}>
            {micBusy ? <Loader2 className="animate-spin" size={20} /> : muted ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
        )}
        <input value={draft} onChange={(e) => setDraft(e.target.value.slice(0, 300))} onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
          placeholder="Message the room" className="min-w-0 flex-1 rounded-full border border-[#2C3359] bg-[#12152A] px-4 py-2.5 text-base outline-none focus:border-[#D4A657]" />
        <button onClick={sendMessage} disabled={!draft.trim()} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#D4A657] text-[#12152A] disabled:opacity-40"><Send size={18} /></button>
      </footer>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
          <p className="rounded-full border border-[#2C3359] bg-[#1C2140] px-4 py-2 text-sm shadow-lg">{toast}</p>
        </div>
      )}
    </main>
  );
    }
