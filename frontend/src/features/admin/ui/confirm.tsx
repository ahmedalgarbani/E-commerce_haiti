'use client';

import { create } from 'zustand';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';

interface Question {
  title: string;
  text?: string;
  /** The words on the button that goes ahead. */
  action: string;
  answer: (isSure: boolean) => void;
}

const useQuestion = create<{ question: Question | null }>(() => ({ question: null }));

/** Asks before something that is hard to undo. Resolves to false when the person backs out. */
export function askFirst(question: Omit<Question, 'answer'>): Promise<boolean> {
  return new Promise((answer) => useQuestion.setState({ question: { ...question, answer } }));
}

export function ConfirmHost() {
  const question = useQuestion((state) => state.question);
  const close = (isSure: boolean) => {
    question?.answer(isSure);
    useQuestion.setState({ question: null });
  };
  return (
    <Sheet isOpen={question !== null} onClose={() => close(false)} title={question?.title ?? 'تأكيد'} className="md:w-[26rem]!">
      <div className="grid gap-6 px-5 pb-6">
        {question?.text && <p className="text-ink-2">{question.text}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => close(true)} className="bg-bad! text-wall! shadow-none!">{question?.action}</Button>
          <Button look="outline" onClick={() => close(false)}>تراجع</Button>
        </div>
      </div>
    </Sheet>
  );
}
