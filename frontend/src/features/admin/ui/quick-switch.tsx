'use client';

import { startTransition, useOptimistic } from 'react';
import { Switch } from './switch';

interface Props {
  isOn: boolean;
  label: string;
  /** Resolves once the list on the screen knows about the change. */
  onFlip: (isOn: boolean) => Promise<unknown>;
  disabled?: boolean;
}

/** A switch inside a list: it answers the tap at once, and falls back by itself if the change is refused. */
export function QuickSwitch({ isOn, label, onFlip, disabled }: Props) {
  const [shown, setShown] = useOptimistic(isOn);
  const flip = (next: boolean) =>
    startTransition(async () => {
      setShown(next);
      await onFlip(next).catch(() => undefined);
    });
  return <Switch isOn={shown} onChange={flip} label={label} disabled={disabled} />;
}
