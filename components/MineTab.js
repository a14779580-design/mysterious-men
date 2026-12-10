'use client';

import { useState } from 'react';

export default function MineTab({
  profile,
  wallet,
  unclaimed = 0,
  onEditProfile,
  onOpenTasks,
  onComingSoon,
}) {
  const [copied, setCopied] = useState(false);

  const name = profile?.name || profile?.nickname || 'Mysterious Guest';
  const uid = profile?.uid || '00000000';
  const level = profile?.level ?? 1;
  const avatar = profile?.avatar || '🕵🏻';
  const diamonds = wallet?.diamonds ?? 0;
  const coins = wallet?.coins ?? 0;

  const isImgAvatar =
    typeof avatar === 'string' &&
    (avatar.startsWith('http') || avatar.startsWith('/') || avatar.startsWith('data:'));

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(String(uid));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const stats = [
    { label: 'Following', value: profile?.following ?? 0 },
    { label: 'Followers', value: profile?.followers ?? 0 },
    { label: 'Visitors', value: profile?.visitors ?? 0 },
  ];

  const socialCards = [
    {
      title: 'Family',
      subtitle: 'Join or build your inner circle',
      badge: 'Soon',
      icon: '🏰',
      feature: 'Family',
    },
    {
      title: 'Close Friends',
      subtitle: 'Bond badges & private perks',
      badge: 'Soon',
      icon: '🤝',
      feature: 'Close Friends',
    },
  ];

  return (
    <div className="min-h-screen bg-[#12152A] text-[#F2E6C9] px-4 pt-4 pb-28">
      <div className="mx-auto max-w-md space-y-4">
        {/* Top Wallet Bar */}
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-base font-bold tracking-wider text-[#D4A657]">
            MYSTERIOUS🕵🏻MEN
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onComingSoon?.('Diamonds Wallet')}
              className="flex items-center gap-1.5 rounded-full bg-[#1C2140] border border-[#2C3359] px-3 py-1.5 text-xs font-semibold hover:border-[#D4A657] transition"
            >
              <span>💎</span>
              <span>{diamonds.toLocaleString()}</span>
            </button>
            <button
              type="button"
              onClick={() => onComingSoon?.('Coins Wallet')}
              className="flex items-center gap-1.5 rounded-full bg-[#1C2140] border border-[#2C3359] px-3 py-1.5 text-xs font-semibold hover:border-[#D4A657] transition"
            >
              <span>🪙</span>
              <span className="text-[#D4A657]">{coins.toLocaleString()}</span>
            </button>
          </div>
        </div>

        {/* Profile Header Card */}
        <section className="rounded-2xl bg-[#1C2140] border border-[#2C3359] p-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onEditProfile}
              aria-label="Edit avatar"
              className="relative h-16 w-16 shrink-0 rounded-full bg-[#12152A] border-2 border-[#D4A657] flex items-center justify-center overflow-hidden text-3xl"
            >
              {isImgAvatar ? (
                <img src={avatar} alt={name} className="h-full w-full object-cover" />
              ) : (
                <span>{avatar}</span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-lg font-bold text-[#F2E6C9]">{name}</h2>
                <span className="shrink-0 rounded-full bg-[#D4A657]/20 border border-[#D4A657]/60 px-2 py-0.5 text-[11px] font-bold text-[#D4A657]">
                  Lv.{level}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-2 text-xs text-[#F2E6C9]/70">
                <span className="font-mono tracking-wide">ID: {uid}</span>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="rounded border border-[#2C3359] bg-[#12152A] px-1.5 py-0.5 text-[10px] text-[#D4A657] hover:border-[#D4A657] transition"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onEditProfile}
              className="shrink-0 rounded-xl bg-[#D4A657] px-3 py-1.5 text-xs font-bold text-[#12152A] hover:brightness-110 transition"
            >
              Edit
            </button>
          </div>

          {/* Following / Followers / Visitors Stats Row */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-[#2C3359] rounded-xl bg-[#12152A]/70 border border-[#2C3359] py-2.5">
            {stats.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onComingSoon?.(item.label)}
                className="flex flex-col items-center justify-center hover:opacity-90 transition"
              >
                <span className="text-base font-bold text-[#F2E6C9]">
                  {Number(item.value).toLocaleString()}
                </span>
                <span className="text-[11px] text-[#F2E6C9]/60">{item.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Daily Tasks Shortcut */}
        <button
          type="button"
          onClick={onOpenTasks}
          className="w-full flex items-center justify-between rounded-2xl bg-[#1C2140] border border-[#2C3359] p-4 text-left hover:border-[#D4A657] transition"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4A657]/15 border border-[#D4A657]/40 text-xl">
              🎁
            </div>
            <div>
              <p className="text-sm font-bold text-[#F2E6C9]">Daily Tasks</p>
              <p className="text-xs text-[#F2E6C9]/65">
                Complete missions for free coins & XP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unclaimed > 0 && (
              <span className="rounded-full bg-[#D4A657] px-2 py-0.5 text-[11px] font-bold text-[#12152A]">
                {unclaimed} ready
              </span>
            )}
            <span className="text-sm text-[#D4A657]">›</span>
          </div>
        </button>

        {/* Family / Close Friends Card */}
        <section className="rounded-2xl bg-[#1C2140] border border-[#2C3359] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#D4A657]">
              Circle & Bonds
            </h3>
            <span className="text-[11px] text-[#F2E6C9]/50">Phase 2</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {socialCards.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onComingSoon?.(card.feature)}
                className="flex flex-col justify-between rounded-xl bg-[#12152A] border border-[#2C3359] p-3 text-left hover:border-[#D4A657] transition"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl">{card.icon}</span>
                  <span className="rounded-full border border-[#2C3359] px-2 py-0.5 text-[10px] text-[#D4A657]">
                    {card.badge}
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[#F2E6C9]">{card.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#F2E6C9]/60">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
                }
