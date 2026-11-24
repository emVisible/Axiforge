import { useEffect } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

interface ToastProps {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}

export default function Toast({
  message,
  type = "success",
  onClose,
}: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 2500);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`animate-toast-in fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-sm ${
        type === "error"
          ? "border-red-200 bg-red-50/95 text-red-600"
          : "border-emerald-200 bg-emerald-50/95 text-emerald-600"
      }`}
    >
      {type === "error" ? (
        <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      )}
      {message}
    </div>
  );
}
