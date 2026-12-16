import { useCallback, useEffect, useRef, useState } from 'react';

export interface StatusMessage {
  text: string;
  action?: { label: string; run: () => void };
}

/** A short status line ("Link copied", "Deleted … Undo"), announced to screen readers. */
export function useStatus(timeoutMs = 5000) {
  const [message, setMessage] = useState<StatusMessage | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback(
    (m: StatusMessage) => {
      clearTimeout(timer.current);
      setMessage(m);
      timer.current = setTimeout(() => setMessage(null), timeoutMs);
    },
    [timeoutMs],
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  return { message, show, clear: () => setMessage(null) };
}

export function Status({ message, onDone }: { message: StatusMessage | null; onDone: () => void }) {
  return (
    <div className="status" role="status" aria-live="polite">
      {message && (
        <p className="status-message" key={message.text}>
          {message.text}
          {message.action && (
            <button
              type="button"
              onClick={() => {
                message.action!.run();
                onDone();
              }}
            >
              {message.action.label}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
