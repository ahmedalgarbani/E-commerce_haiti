import { Qamariya } from '@/components/qamariya/qamariya';
import type { Account, Settings } from '@/lib/api/types';
import { SignInForm } from './sign-in-form';

/** The way into the staff side: one tall door of the house, lit from inside. */
export function Doorway({ general, visitor }: { general: Settings['general']; visitor: Account | null }) {
  return (
    <main className="bricks grid min-h-dvh place-items-center px-4 pt-10">
      <div className="window w-full max-w-[25rem] self-end" data-tone="primary">
        <div className="window-frame">
          <div className="window-glass lit">
            <Qamariya pattern="sunburst" />
          </div>
          <div className="window-beam" />
          <div className="doorway grid gap-6 px-6 pt-7 pb-9 sm:px-8">
            <div className="text-center">
              <h1 className="text-3xl">{general.name}</h1>
              <p className="mt-1 text-ink-2">{visitor ? `أنت داخل بحساب عميل باسم ${visitor.name}. ادخل بحساب الموظف.` : 'لوحة الإدارة'}</p>
            </div>
            <SignInForm />
          </div>
        </div>
        <div className="window-sill" />
      </div>
    </main>
  );
}
