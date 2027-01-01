'use client';

import { useState } from 'react';
import { create } from 'zustand';
import { Button } from '@/components/ui/button';
import { TextArea } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { cx } from '@/lib/cx';

interface Question {
  title: string;
  /** Usual answers, one tap each. */
  reasons: string[];
  action: string;
  answer: (reason: string | null) => void;
}

const useQuestion = create<{ question: Question | null }>(() => ({ question: null }));

/** Asks why, so that the movement table can say it later. Null when the person backs out. */
export function askReason(question: Omit<Question, 'answer'>): Promise<string | null> {
  return new Promise((answer) => useQuestion.setState({ question: { ...question, answer } }));
}

export function ReasonHost() {
  const question = useQuestion((state) => state.question);
  const close = (reason: string | null) => {
    question?.answer(reason);
    useQuestion.setState({ question: null });
  };
  return (
    <Sheet isOpen={question !== null} onClose={() => close(null)} title={question?.title ?? 'السبب'} className="md:w-[28rem]!">
      {question && <ReasonForm key={question.title} question={question} onClose={close} />}
    </Sheet>
  );
}

function ReasonForm({ question, onClose }: { question: Question; onClose: (reason: string | null) => void }) {
  const [reason, setReason] = useState('');
  return (
    <div className="grid gap-5 overflow-y-auto px-5 pb-6">
      <div className="flex flex-wrap gap-2">
        {question.reasons.map((usual) => (
          <button
            key={usual}
            type="button"
            aria-pressed={reason === usual}
            onClick={() => setReason(reason === usual ? '' : usual)}
            className={cx('min-h-10 rounded-full px-4 text-[0.9375rem] font-medium transition', reason === usual ? 'bg-tone text-on-tone' : 'bg-sunken hover:bg-line')}
          >
            {usual}
          </button>
        ))}
      </div>
      <TextArea label="السبب" isOptional hint="يظهر في جدول حركة الطلب، ولا يراه العميل" rows={2} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={() => onClose(reason.trim())} className="bg-bad! text-wall! shadow-none!">{question.action}</Button>
        <Button look="outline" onClick={() => onClose(null)}>تراجع</Button>
      </div>
    </div>
  );
}
