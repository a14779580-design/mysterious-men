'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  STARTER_WALLET,
  loadProfile,
  saveProfile,
  loadWallet,
  claimTask,
  countUnclaimed,
} from '../lib/profile';
import { useLiveRooms } from '../lib/useLiveRooms';
import HomeTab from '../components/HomeTab';
import PartyTab from '../components/PartyTab';
import ChatTab from '../components/ChatTab';
import MineTab from '../components/MineTab';
import ProfileSheet from '../components/ProfileSheet';
import CreateRoomSheet from '../components/CreateRoomSheet';
import TasksSheet from '../components/TasksSheet';

const TABS = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'party', label: 'Party', icon: '🎉' },
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'mine', label: 'Mine', icon: '🕵🏻' },
];

export default function Page() {
  const router = useRouter();
  const [tab, setTab] = useState('home');
  const [profile, setProfile] = useState(null);
  const [wallet, setWallet] = useState(STARTER_WALLET);
  const [chats] = useState([]);

  const [profileOpen, setProfileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [comingSoon, setComingSoon] = useState('');

  const { rooms, onlineUsers, activeCount, loading, error, refresh } =
    useLiveRooms();

  useEffect(() => {
    let p = loadProfile();
    if (!p) {
      p = saveProfile('Agent_' + Math.floor(1000 + Math.random() * 9000), '🕵🏻');
      setProfileOpen(true);
    }
    setProfile(p);
    setWallet(loadWallet());
  }, []);

  if (!profile) {
    return (
      <main className="min-h-screen bg-[#12152A] flex items-center justify-center text-[#D4A657] text-sm tracking-widest">
        MYSTERIOUS🕵🏻MEN
      </main>
    );
  }

  const unclaimed = countUnclaimed(wallet);

  const handleOpenRoom = (room) => {
    const id = typeof room === 'string' ? room : room?.id || room?.roomId || room?.code;
    if (!id) return;
    router.push(`/room/${encodeURIComponent(id)}`);
  };

  const handleSaveProfile = (nameOrObj, avatarArg) => {
    const nextName = typeof nameOrObj === 'string' ? nameOrObj : nameOrObj?.name || profile.name;
    const nextAvatar = avatarArg || nameOrObj?.avatar || profile.avatar;
    const saved = saveProfile(nextName, nextAvatar, profile);
    setProfile(saved);
    setProfileOpen(false);
  };

  const handleRoomCreated = (room) => {
    setCreateOpen(false);
    refresh?.();
    if (room) handleOpenRoom(room);
  };

  const handleClaimTask = (taskId) => {
    const updated = claimTask(taskId);
    setWallet(updated || loadWallet());
  };

  const handleComingSoon = (item) => {
    const label = typeof item === 'string' ? item : item?.title || 'This feature';
    setComingSoon(label);
  };

  return (
    <main className="min-h-screen bg-[#12152A] pb-24 text-[#F2E6C9]">
      {tab === 'home' && (
        <HomeTab
          profile={profile}
          wallet={wallet}
          unclaimed={unclaimed}
          rooms={rooms}
          onlineUsers={onlineUsers}
          activeCount={activeCount}
          onOpenRoom={handleOpenRoom}
          onOpenCreate={() => setCreateOpen(true)}
          onOpenTasks={() => setTasksOpen(true)}
          onOpenTab={setTab}
          onComingSoon={handleComingSoon}
        />
      )}

      {tab === 'party' && (
        <PartyTab
          rooms={rooms}
          loading={loading}
          error={error}
          refresh={refresh}
          onOpenRoom={handleOpenRoom}
          onOpenCreate={() => setCreateOpen(true)}
        />
      )}

      {tab === 'chat' && (
        <ChatTab
          onlineUsers={onlineUsers}
          meId={profile.id}
          chats={chats}
          onOpenRoom={handleOpenRoom}
          onOpenChat={(chat) => handleComingSoon(chat?.name || 'Direct Messages')}
          onComingSoon={handleComingSoon}
        />
      )}

      {tab === 'mine' && (
        <MineTab
          profile={profile}
          wallet={wallet}
          unclaimed={unclaimed}
          onEditProfile={() => setProfileOpen(true)}
          onOpenTasks={() => setTasksOpen(true)}
          onComingSoon={handleComingSoon}
        />
      )}

      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2C3359] bg-[#12152A]/95 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-2">
          {TABS.map((item) => {
            const active = tab === item.id;
            const showDot = item.id === 'mine' && unclaimed > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition ${
                  active ? 'text-[#D4A657]' : 'text-[#F2E6C9]/55 hover:text-[#F2E6C9]'
                }`}
              >
                <span className="relative text-lg leading-none">
                  {item.icon}
                  {showDot && (
                    <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-[#D4A657]" />
                  )}
                </span>
                <span className="text-[11px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ProfileSheet
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <CreateRoomSheet
        open={createOpen}
        profile={profile}
        onClose={() => setCreateOpen(false)}
        onCreated={handleRoomCreated}
      />

      <TasksSheet
        open={tasksOpen}
        wallet={wallet}
        onClose={() => setTasksOpen(false)}
        onClaim={handleClaimTask}
      />

      {comingSoon && (
        <div
          onClick={() => setComingSoon('')}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl border border-[#2C3359] bg-[#1C2140] p-5 text-center shadow-2xl"
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4A657]/50 bg-[#12152A] text-2xl">
              🕵🏻
            </div>
            <h3 className="text-base font-bold text-[#F2E6C9]">{comingSoon}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#F2E6C9]/70">
              Arriving in the next update of MYSTERIOUS🕵🏻MEN.
            </p>
            <button
              type="button"
              onClick={() => setComingSoon('')}
              className="mt-4 w-full rounded-xl bg-[#D4A657] py-2 text-xs font-bold text-[#12152A]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </main>
  );
  }
          
