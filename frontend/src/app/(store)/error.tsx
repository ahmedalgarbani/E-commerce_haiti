'use client';

import { ClosedWindow } from '@/components/closed-window';
import { Button, ButtonLink } from '@/components/ui/button';

export default function Failure({ reset }: { error: Error; reset: () => void }) {
  return (
    <ClosedWindow title="تعثّرنا لحظة" text="ما قدرنا نجهّز هذه الصفحة الآن. أصنافك في السفرة محفوظة، جرّب مرة أخرى.">
      <Button onClick={reset}>حاول مرة أخرى</Button>
      <ButtonLink href="/" look="outline">الرئيسية</ButtonLink>
    </ClosedWindow>
  );
}
