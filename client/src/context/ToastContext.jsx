import { createContext, use, useCallback, useEffect, useState } from 'react';

const ToastContext = createContext(null);

// const toast = useToast(); toast('Customer saved'); toast('Could not save', 'error');
export const useToast = () => use(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null);
  const show = useCallback((text, type = 'success') => setMessage({ text, type }), []);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), message.type === 'error' ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8"
      >
        {message && (
          <p
            className={`rounded-md px-4 py-3 font-medium text-white shadow-lg ${
              message.type === 'error' ? 'bg-orange' : 'bg-green'
            }`}
          >
            {message.text}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
