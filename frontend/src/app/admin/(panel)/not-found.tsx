import { ButtonLink } from '@/components/ui/button';
import { Nothing } from '@/features/admin/ui/loaded';

export default function NotFound() {
  return (
    <div className="panel">
      <Nothing title="لا توجد شاشة بهذا العنوان">
        <ButtonLink href="/admin" look="outline" className="mt-2">العودة إلى اللوحة</ButtonLink>
      </Nothing>
    </div>
  );
}
