'use client';

import { BellRinging, BellSlash, Key, SignOut, Storefront } from '@phosphor-icons/react/ssr';
import { api } from '@/lib/api/browser';
import { useStored } from '@/lib/use-stored';
import { allowSound, playChime, useChime } from './chime';

/** What a person can do about their own session, shown in the tower's menu and in the phone's sheet. */
export function AccountActions({ onPassword }: { onPassword: () => void }) {
  const isReady = useStored(useChime.persist);
  const isChimeOn = useChime((state) => state.isOn) || !isReady;

  const toggleChime = () => {
    useChime.setState({ isOn: !isChimeOn });
    if (isChimeOn) return;
    allowSound();
    setTimeout(playChime, 80);
  };
  const signOut = async () => {
    await api('/auth/logout', { method: 'POST' });
    location.reload();
  };

  return (
    <>
      <button type="button" role="switch" aria-checked={isChimeOn} onClick={toggleChime} className="popup-item">
        {isChimeOn ? <BellRinging size={20} /> : <BellSlash size={20} className="text-ink-3" />}
        {isChimeOn ? 'صوت الطلب الجديد مفعّل' : 'صوت الطلب الجديد مغلق'}
      </button>
      <a href="/" target="_blank" className="popup-item">
        <Storefront size={20} />
        افتح المتجر
      </a>
      <button type="button" onClick={onPassword} className="popup-item">
        <Key size={20} />
        غيّر كلمة المرور
      </button>
      <button type="button" onClick={() => void signOut()} className="popup-item text-bad">
        <SignOut size={20} />
        اخرج من اللوحة
      </button>
    </>
  );
}
