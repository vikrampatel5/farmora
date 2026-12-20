import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Icon } from '@/components/ui/Icon';

interface WakeLock {
  release(): Promise<void>;
}

/** Step-by-step cooking view with large text; keeps the screen awake where the browser allows it. */
export function CookMode({ title, steps }: { title: string; steps: string[] }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    let lock: WakeLock | undefined;
    const nav = navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLock> } };
    nav.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, [open]);

  const last = step === steps.length - 1;
  return (
    <>
      <Button
        variant="outline"
        size="lg"
        className="w-full sm:w-auto"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
      >
        <Icon name="chef" size={18} /> Start cooking mode
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={`Step ${step + 1} of ${steps.length} · the screen stays on while this is open`}
        className="sm:max-w-2xl"
        footer={
          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
            {last ? (
              <Button onClick={() => setOpen(false)}>
                <Icon name="check" size={18} /> Done, enjoy!
              </Button>
            ) : (
              <Button onClick={() => setStep((s) => s + 1)}>
                Next step <Icon name="arrow" size={18} />
              </Button>
            )}
          </div>
        }
      >
        <div className="flex gap-1.5" aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-forest' : 'bg-line'}`} />
          ))}
        </div>
        <p
          key={step}
          aria-live="polite"
          className="mt-6 mb-4 animate-fade-up font-display text-2xl leading-snug text-forest sm:text-3xl"
        >
          {steps[step]}
        </p>
      </Dialog>
    </>
  );
}
