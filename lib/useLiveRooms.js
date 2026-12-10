// Live rooms + online users from Supabase, refreshed in realtime.
// Used by the Home, Party and Chat tabs.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';

export function useLiveRooms() {
  const [rawRooms, setRawRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('rooms')
      .select(
        'id, name, category, host_id, host_name, host_avatar, created_at, room_members(user_id, name, avatar, seat_number)'
      )
      .eq('is_live', true)
      .order('created_at', { ascending: false })
      .limit(60);

    if (err) {
      setError(err.message);
    } else {
      setError('');
      setRawRooms(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    let timer;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 400);
    };

    const channel = supabase
      .channel('lobby-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, later)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, later)
      .subscribe();

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  // Only rooms with at least one person inside
  const rooms = useMemo(
    () =>
      rawRooms
        .map((r) => {
          const members = r.room_members || [];
          return {
            ...r,
            members,
            total: members.length,
            speakers: members.filter((m) => m.seat_number > 0),
          };
        })
        .filter((r) => r.total > 0),
    [rawRooms]
  );

  // Everyone currently in any room, each person once
  const onlineUsers = useMemo(() => {
    const seen = new Map();
    rooms.forEach((r) =>
      r.members.forEach((m) => {
        if (!seen.has(m.user_id)) {
          seen.set(m.user_id, { ...m, room_id: r.id, room_name: r.name });
        }
      })
    );
    return Array.from(seen.values());
  }, [rooms]);

  return {
    rooms,
    onlineUsers,
    activeCount: onlineUsers.length,
    loading,
    error,
    refresh,
  };
}
