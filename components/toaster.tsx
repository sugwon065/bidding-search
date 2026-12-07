"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string }[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev, { id, message: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 2600);
    };
    window.addEventListener("ap-toast", onToast);
    return () => window.removeEventListener("ap-toast", onToast);
  }, []);

  return (
    <div className="no-print fixed bottom-24 left-1/2 md:bottom-8 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {items.map((t) => (
        <div key={t.id} className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink shadow-float">
          <CheckCircle2 className="h-4 w-4 text-brand" />
          {t.message}
        </div>
      ))}
    </div>
  );
}
