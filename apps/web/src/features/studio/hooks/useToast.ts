import { useCallback, useState } from "react";

export interface EditorToast {
  message: string;
  type: "success" | "error";
}

export function useToast() {
  const [toast, setToast] = useState<EditorToast | null>(null);
  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 2500);
    },
    [],
  );
  return { toast, setToast, showToast };
}
