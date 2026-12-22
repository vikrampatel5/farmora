import { useState } from 'react';
import { Checkbox } from '@/components/ui/Field';
import { isOptedOut, setOptedOut } from '@/lib/analytics';

/** Lets a visitor leave themselves out of the visitor counts. */
export function AnalyticsChoice() {
  const [counted, setCounted] = useState(() => !isOptedOut());
  return (
    <div className="mt-5 rounded-2xl border border-line bg-white p-5">
      <Checkbox
        label="Include my visits in FARMORA's visitor counts"
        description="Applies to this browser. Turning it off also deletes the random visitor code."
        checked={counted}
        onChange={(e) => {
          setOptedOut(!e.target.checked);
          setCounted(e.target.checked);
        }}
      />
    </div>
  );
}
