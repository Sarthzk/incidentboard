import { createContext, useContext, useState } from 'react';

const ToastContext = createContext(null);

// showToast('message', 'error' | 'success') shows a message for 4 seconds.
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  function showToast(message, type = 'error') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  const color = toast?.type === 'success' ? 'bg-green-600' : 'bg-red-600';
  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && (
        <div
          role="alert"
          className={`fixed right-4 bottom-4 rounded px-4 py-3 text-sm text-white shadow-lg ${color}`}
        >
          {toast.message}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
