export default function Logo({ size = 32, showName = true }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#4F46E5" />
        <path d="M7 9h9l5 5v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" fill="#fff" />
        <rect x="11" y="18" width="7" height="1.8" rx=".9" fill="#4F46E5" />
        <rect x="11" y="21.5" width="5" height="1.8" rx=".9" fill="#4F46E5" />
        <path d="M25 3l1.1 2.9L29 7l-2.9 1.1L25 11l-1.1-2.9L21 7l2.9-1.1z" fill="#F59E0B" />
      </svg>
      {showName && (
        <span className="text-xl font-bold tracking-tight text-slate-900">
          Draft<span className="text-brand-600">ly</span>
        </span>
      )}
    </span>
  );
}