export default function SyncNotice({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 animate-fade-in rounded-xl border border-red-400/40 bg-black/85 px-4 py-2 text-xs text-red-200 shadow-lg backdrop-blur-md"
    >
      {message}
    </div>
  );
}
