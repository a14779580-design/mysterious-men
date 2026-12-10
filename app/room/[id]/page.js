'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Mic, MicOff, Send, Crown, Plus, Users, Volume2, Loader2, LogOut } from 'lucide-react';
import { supabase } from '../../../lib/supabase';

const PROFILE_KEY = 'mm_profile';
const SEATS = [1, 2, 3, 4, 5, 6, 7, 8];

// Free STUN servers. Add a TURN server here later for users on strict mobile networks.
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export default function RoomPage() {
  const { id: roomId } = useParams();
  const router = useRouter();

  const [me, setMe] = useState(null);
  const [room, setRoom] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | missing | error
  const [errorText, setErrorText] = useState('');
  const [members, setMembers] = useState([]);
  const [online, setOnline] = useState(new Set());
  const [presenceReady, setPresenceReady] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [muted, setMuted] = useState(true);
  const [micBusy, setMicBusy] = useState(false);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [toast, setToast] = useState('');

  const meRef = useRef(null);
  const channelRef = useRef(null);
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const chatEndRef = useRef(null);
  const toastTimer = useRef(null);
  const leavingRef = useRef(false);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3000);
  }, []);

  /* ---------------- WebRTC (mesh, signaling over Supabase broadcast) ---------------- */

  const sendSignal = useCallback((payload) => {
    const ch = channelRef.current;
    if (!ch || !meRef.current) return;
    ch.send({ type: 'broadcast', event: 'signal', payload: { ...payload, from: meRef.current.id } });
  }, []);

  const closePeer = useCallback((peerId) => {
    const peer = peersRef.current.get(peerId);
    if (!peer) return;
    try {
      peer.pc.close();
    } catch {}
    if (peer.audio) {
      peer.audio.pause();
      peer.audio.srcObject = null;
    }
    peersRef.current.delete(peerId);
  }, []);

  const createPeer = useCallback(
    (peerId) => {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const peer = {
        pc,
        polite: meRef.current.id > peerId,
        makingOffer: false,
        ignoreOffer: false,
        sender: null,
        audio: null,
      };
      peersRef.current.set(peerId, peer);

      pc.onnegotiationneeded = async () => {
        try {
          peer.makingOffer = true;
          await pc.setLocalDescription();
          sendSignal({
            to: peerId,
            description: { type: pc.localDescription.type, sdp: pc.localDescription.sdp },
          });
        } catch (e) {
          console.warn('negotiation', e);
        } finally {
          peer.makingOffer = false;
        }
      };

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) sendSignal({ to: peerId, candidate: candidate.toJSON() });
      };

      pc.ontrack = ({ track, streams }) => {
        if (!peer.audio) {
          peer.audio = new Audio();
          peer.audio.autoplay = true;
        }
        peer.audio.srcObject = streams[0] || new MediaStream([track]);
        peer.audio.play().catch(() => setNeedsUnlock(true));
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') {
          try {
            pc.restartIce();
          } catch {}
        }
      };

      // If I'm already speaking, send my mic to the new person
      const stream = localStreamRef.current;
      if (stream) {
        const track = stream.getAudioTracks()[0];
        if (track) peer.sender = pc.addTrack(track, stream);
      }

      return peer;
    },
    [sendSignal]
  );

  const handleSignal = useCallback(
    async (payload) => {
      const myId = meRef.current?.id;
      if (!myId || payload.to !== myId || payload.from === myId) return;

      const peer = createPeer(payload.from);
      const { pc } = peer;

      try {
        if (payload.description) {
          const desc = payload.description;
          const collision = desc.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
          peer.ignoreOffer = !peer.polite && collision;
          if (peer.ignoreOffer) return;

          await pc.setRemoteDescription(desc);
          if (desc.type === 'offer') {
            await pc.setLocalDescription();
            sendSignal({
              to: payload.from,
              description: { type: pc.localDescription.type, sdp: pc.localDescription.sdp },
            });
          }
        } else if (payload.candidate) {
          try {
            await pc.addIceCandidate(payload.candidate);
          } catch (e) {
            if (!peer.ignoreOffer) console.warn('ice', e);
          }
        }
      } catch (e) {
        console.warn('signal', e);
      }
    },
    [createPeer, sendSignal]
  );

  const startMic = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    const track = stream.getAudioTracks()[0];
    track.enabled = false;
    localStreamRef.current = stream;

    peersRef.current.forEach((peer) => {
      if (!peer.sender && peer.pc.connectionState !== 'closed') {
        peer.sender = peer.pc.addTrack(track, stream);
      }
    });
    return stream;
  }, []);

  const stopMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    peersRef.current.forEach((peer) => {
      if (peer.sender) {
        try {
          peer.pc.removeTrack(peer.sender);
        } catch {}
        peer.sender = null;
      }
    });
    stream.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setMuted(true);
  }, []);

  /* ---------------- Data ---------------- */

  const fetchMembers = useCallback(async () => {
    const { data } = await supabase
      .from('room_members')
      .select('id, user_id, name, avatar, seat_number, is_muted, joined_at')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true });
    if (data) setMembers(data);
  }, [roomId]);

  // Join the room, load data, connect realtime
  useEffect(() => {
    let cancelled = false;
    let refreshTimer;

    let profile = null;
    try {
      profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    } catch {}
    if (!profile?.id) {
      router.replace('/');
      return;
    }
    meRef.current = profile;
    setMe(profile);

    const removeMe = () =>
      supabase
        .from('room_members')
        .delete()
        .eq('room_id', roomId)
        .eq('user_id', profile.id)
        .then(
          () => {},
          () => {}
        );

    (async () => {
      const { data: roomData, error: roomErr } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .maybeSingle();

      if (cancelled) return;
      if (roomErr) {
        setErrorText(roomErr.message);
        setStatus('error');
        return;
      }
      if (!roomData || !roomData.is_live) {
        setStatus('missing');
        return;
      }
      setRoom(roomData);

      const isHost = roomData.host_id === profile.id;
      const base = {
        room_id: roomId,
        user_id: profile.id,
        name: profile.name,
        avatar: profile.avatar,
        is_muted: true,
      };

      let { error: joinErr } = await supabase
        .from('room_members')
        .upsert({ ...base, seat_number: isHost ? 1 : 0 }, { onConflict: 'room_id,user_id' });

      if (joinErr && isHost) {
        ({ error: joinErr } = await supabase
          .from('room_members')
          .upsert({ ...base, seat_number: 0 }, { onConflict: 'room_id,user_id' }));
      }

      if (cancelled) return;
      if (joinErr) {
        setErrorText(joinErr.message);
        setStatus('error');
        return;
      }

      const { data: msgs } = await supabase
        .from('room_messages')
        .select('id, user_id, name, avatar, content, created_at')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (cancelled) return;
      setMessages((msgs || []).reverse());

      await fetchMembers();
      if (cancelled) return;
      setStatus('ready');

      const refresh = () => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(fetchMembers, 250);
      };

      const ch = supabase.channel(`room-${roomId}`, {
        config: { broadcast: { self: false }, presence: { key: profile.id } },
      });
      channelRef.current = ch;

      ch.on('broadcast', { event: 'signal' }, ({ payload }) => handleSignal(payload))
        .on('presence', { event: 'sync' }, () => {
          const ids = Object.keys(ch.presenceState());
          setOnline(new Set(ids));
          setPresenceReady(true);
          ids.forEach((pid) => {
            if (pid !== profile.id) createPeer(pid);
          });
          Array.from(peersRef.current.keys()).forEach((pid) => {
            if (!ids.includes(pid)) closePeer(pid);
          });
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, refresh)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${roomId}` },
          ({ new: m }) => {
            setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m].slice(-200)));
          }
        )
        .subscribe(async (s) => {
          if (s === 'SUBSCRIBED') await ch.track({ name: profile.name, online_at: Date.now() });
        });
    })();

    const onPageHide = () => removeMe();
    window.addEventListener('pagehide', onPageHide);

    return () => {
      cancelled = true;
      clearTimeout(refreshTimer);
      window.removeEventListener('pagehide', onPageHide);
      stopMic();
      Array.from(peersRef.current.keys()).forEach(closePeer);
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      if (!leavingRef.current) removeMe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  /* ---------------- Derived state ---------------- */

  const visibleMembers = useMemo(
    () => (presenceReady ? members.filter((m) => online.has(m.user_id) || m.user_id === me?.id) : members),
    [members, online, presenceReady, me]
  );

  const myMember = visibleMembers.find((m) => m.user_id === me?.id);
  const mySeat = myMember?.seat_number || 0;

  const seatHolders = useMemo(() => {
    const map = {};
    visibleMembers.forEach((m) => {
      if (m.seat_number > 0) map[m.seat_number] = m;
    });
    return map;
  }, [visibleMembers]);

  const audience = visibleMembers.filter((m) => m.seat_number === 0);

  // If I'm moved to the audience, turn my mic off
  useEffect(() => {
    if (status === 'ready' && myMember && mySeat === 0 && localStreamRef.current) stopMic();
  }, [mySeat, status, myMember, stopMic]);

  // Keep chat scrolled to the newest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  /* ---------------- Actions ---------------- */

  const updateMeLocally = (changes) =>
    setMembers((prev) => prev.map((m) => (m.user_id === me.id ? { ...m, ...changes } : m)));

  const onSeatTap = async (n) => {
    if (!me || !myMember) return;
    const holder = seatHolders[n];

    if (holder) {
      if (holder.user_id === me.id) {
        stopMic();
        updateMeLocally({ seat_number: 0, is_muted: true });
        const { error } = await supabase
          .from('room_members')
          .update({ seat_number: 0, is_muted: true })
          .eq('id', myMember.id);
        if (error) {
          showToast(error.message);
          fetchMembers();
        }
      } else {
        showToast(`${holder.name} is on this seat`);
      }
      return;
    }

    // Clear a seat left behind by someone who closed the app
    const stale = members.find((m) => m.seat_number === n && m.user_id !== me.id);
    if (stale) await supabase.from('room_members').delete().eq('id', stale.id);

    const { error } = await supabase
      .from('room_members')
      .update({ seat_number: n, is_muted: true })
      .eq('id', myMember.id);

    if (error) {
      showToast(error.code === '23505' ? 'Someone just took that seat' : error.message);
      fetchMembers();
      return;
    }

    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = false;
    setMuted(true);
    updateMeLocally({ seat_number: n, is_muted: true });
    showToast('You are on a seat. Tap the mic to talk.');
  };

  const toggleMic = async () => {
    if (!myMember || mySeat === 0 || micBusy) return;
    setMicBusy(true);
    try {
      const stream = await startMic();
      const track = stream.getAudioTracks()[0];
      const nextMuted = !muted;
      track.enabled = !nextMuted;
      setMuted(nextMuted);
      updateMeLocally({ is_muted: nextMuted });
      await supabase.from('room_members').update({ is_muted: nextMuted }).eq('id', myMember.id);
    } catch (e) {
      showToast(
        e?.name === 'NotAllowedError'
          ? 'Microphone blocked. Allow mic access for this site in Chrome settings.'
          : 'Could not start the microphone.'
      );
    } finally {
      setMicBusy(false);
    }
  };

  const sendMessage = async () => {
    const text = draft.trim();
    if (!text || !me) return;
    setDraft('');

    const { data, error } = await supabase
      .from('room_messages')
      .insert({ room_id: roomId, user_id: me.id, name: me.name, avatar: me.avatar, content: text.slice(0, 300) })
      .select('id, user_id, name, avatar, content, created_at')
      .single();

    if (error) {
      showToast('Message not sent. Try again.');
      setDraft(text);
      return;
    }
    setMessages((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data]));
  };

  const unlockAudio = () => {
    peersRef.current.forEach((p) => p.audio?.play().catch(() => {}));
    setNeedsUnlock(false);
  };

  const leaveRoom = async () => {
    leavingRef.current = true;
    stopMic();
    if (me) await supabase.from('room_members').delete().eq('room_id', roomId).eq('user_id', me.id);
    router.push('/');
  };

  /* ---------------- Screens ---------------- */

  if (status === 'loading') {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#12152A] text-[#8A90B0]">
        <span className="flex items-center gap-2">
          <Loader2 className="animate-spin" size={20} /> Joining room
        </span>
      </main>
    );
  }

  if (status === 'missing' || status === 'error') {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#12152A] px-6 text-center text-[#D8DAE6]">
        <div>
          <p className="text-5xl">🔦</p>
          <p className="mt-4 text-lg font-semibold text-[#F2E6C9]">
            {status === 'missing' ? 'This room has ended' : "Couldn't join this room"}
          </p>
          {errorText && <p className="mt-2 text-sm text-[#8A90B0]">{errorText}</p>}
          <button
            onClick={() => router.push('/')}
            className="mt-6 rounded-full bg-[#D4A657] px-6 py-3 font-bold text-[#12152A]"
          >
            Back to rooms
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex h-[100dvh] flex-col bg-[#12152A] text-[#D8DAE6]">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-[#2C3359] px-3 py-3">
        <button onClick={leaveRoom} className="rounded-full bg-[#1C2140] p-2" aria-label="Back to rooms">
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-[#F2E6C9]">{room?.name}</h1>
          <p className="flex items-center gap-2 text-xs text-[#8A90B0]">
            <span className="flex items-center gap-1 font-bold text-[#E25555]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E25555]" /> Live
            </span>
            {room?.category && <span>{room.category}</span>}
            <span className="flex items-center gap-1">
              <Users size={12} /> {visibleMembers.length}
            </span>
          </p>
        </div>
        <button
          onClick={leaveRoom}
          className="flex items-center gap-1.5 rounded-full border border-[#E25555]/50 px-3 py-1.5 text-sm font-semibold text-[#F3A5A5]"
        >
          <LogOut size={15} /> Leave
        </button>
      </header>

      {needsUnlock && (
        <button
          onClick={unlockAudio}
          className="flex items-center justify-center gap-2 bg-[#D4A657] py-2.5 text-sm font-bold text-[#12152A]"
        >
          <Volume2 size={16} /> Tap to turn on room sound
        </button>
      )}

      {/* Speaker seats */}
      <section className="px-4 pt-4 pb-2">
        <div className="grid grid-cols-4 gap-y-4">
          {SEATS.map((n) => (
            <Seat
              key={n}
              n={n}
              holder={seatHolders[n]}
              isMe={seatHolders[n]?.user_id === me?.id}
              isHost={!!seatHolders[n] && seatHolders[n].user_id === room?.host_id}
              onTap={() => onSeatTap(n)}
            />
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-[#5E6488]">
          {mySeat > 0 ? 'Tap your seat to step down' : 'Tap an empty seat to speak'}
        </p>
      </section>

      {/* Audience */}
      <section className="border-y border-[#2C3359] px-4 py-2.5">
        <p className="text-xs font-semibold text-[#8A90B0]">Listening ({audience.length})</p>
        {audience.length > 0 ? (
          <div className="mt-2 flex gap-3 overflow-x-auto [scrollbar-width:none]">
            {audience.map((m) => (
              <div key={m.user_id} className="flex w-12 shrink-0 flex-col items-center gap-1">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#1C2140] text-xl">{m.avatar}</span>
                <span className="w-full truncate text-center text-[10px] text-[#B4B8CE]">
                  {m.user_id === me?.id ? 'You' : m.name}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-xs text-[#5E6488]">Everyone here is on a seat.</p>
        )}
      </section>

      {/* Chat */}
      <section className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {messages.length === 0 ? (
          <p className="pt-6 text-center text-sm text-[#5E6488]">No messages yet. Say hi to the room.</p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className="flex gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1C2140] text-base">
                  {m.avatar}
                </span>
                <div className="min-w-0">
                  <p className={`text-xs font-semibold ${m.user_id === me?.id ? 'text-[#D4A657]' : 'text-[#8A90B0]'}`}>
                    {m.user_id === me?.id ? 'You' : m.name}
      
