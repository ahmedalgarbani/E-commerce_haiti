import { ButtonLink } from '@/components/ui/button';
import { ClosedWindow } from '@/components/closed-window';

export default function NotFound() {
  return (
    <ClosedWindow title="هذي النافذة مغلقة" text="الصفحة غير موجودة، أو أن الصنف رُفع من القائمة.">
      <ButtonLink href="/menu">افتح القائمة</ButtonLink>
      <ButtonLink href="/" look="outline">الرئيسية</ButtonLink>
    </ClosedWindow>
  );
}
