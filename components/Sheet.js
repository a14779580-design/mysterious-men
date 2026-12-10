'use client';

import { X } from 'lucide-react';

// Bottom-sheet modal used across the app
export function Sheet({ title, onClose, canClose = true, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={canClose ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-t border-[#2C3359] bg-[#1C2140] px-5 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] text-[#D8DAE6]"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#2C3359]" />
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="text-xl font-bold text-[#F2E6C9]">{title}</h3>
          {canClose && (
            <button onClick={onClose} className="rounded-full bg-[#2C3359] p-2" aria-label="Close">
              <X size={18} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

// "Coming soon" sheet for features that aren't built yet.
// Optional actionLabel + onAction adds a useful shortcut (e.g. open game rooms).
export function ComingSoonSheet({ title, emoji = '🔒', text, actionLabel, onAction, onClose }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="flex flex-col items-center pb-2 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-[#12152A] text-5xl">{emoji}</span>
        <p className="mt-4 text-base font-semibold text-[#F2E6C9]">Coming soon</p>
        <p className="mt-1.5 max-w-xs text-sm text-[#8A90B0]">
          {text || 'This feature is being built. Check back after the next update.'}
        </p>
      </div>

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 w-full rounded-xl bg-[#D4A657] py-3.5 font-bold text-[#12152A] active:scale-[0.98]"
        >
          {actionLabel}
        </button>
      )}

      <button
        onClick={onClose}
        className={`w-full rounded-xl py-3.5 font-semibold text-[#B4B8CE] ${actionLabel ? 'mt-2' : 'mt-6 bg-[#2C3359]'}`}
      >
        {actionLabel ? 'Not now' : 'Got it'}
      </button>
    </Sheet>
  );
          }
