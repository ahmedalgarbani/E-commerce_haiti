'use client';

import { CircleNotch, MapPin, MapPinPlus, X } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** A pin on the map saves the driver three phone calls. */
export function LocationButton({ value, onChange }: { value: Coordinates | null; onChange: (value: Coordinates | null) => void }) {
  const [isLooking, setIsLooking] = useState(false);

  const find = () => {
    if (!navigator.geolocation) return toast.problem('متصفحك لا يدعم تحديد الموقع، اكتب العنوان بدلًا عنه');
    setIsLooking(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onChange({ latitude: coords.latitude, longitude: coords.longitude });
        setIsLooking(false);
      },
      () => {
        toast.problem('ما قدرنا نحدد موقعك. اسمح بالموقع من المتصفح أو اكتب العنوان');
        setIsLooking(false);
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  if (value) {
    return (
      <p className="flex min-h-12 w-fit items-center gap-2 rounded-2xl bg-good-soft ps-4 pe-1 font-semibold text-good">
        <MapPin size={21} weight="fill" />
        أرفقنا موقعك على الخريطة
        <button type="button" aria-label="احذف الموقع" onClick={() => onChange(null)} className="grid size-10 place-items-center rounded-xl transition hover:bg-current/10">
          <X size={16} weight="bold" />
        </button>
      </p>
    );
  }
  return (
    <Button look="soft" onClick={find} disabled={isLooking} className="justify-self-start">
      {isLooking ? <CircleNotch size={21} className="animate-spin" /> : <MapPinPlus size={21} weight="bold" />}
      {isLooking ? 'نحدد موقعك…' : 'أرفق موقعي على الخريطة'}
    </Button>
  );
}
