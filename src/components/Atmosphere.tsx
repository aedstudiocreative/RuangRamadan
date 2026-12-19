export function Atmosphere() {
  return (
    <div className="ramadan-atmosphere" aria-hidden="true">
      <div className="ramadan-pattern-screen" />
      <svg
        className="lantern-sway hidden sm:block fixed top-0 left-[220px] lg:left-[268px] w-7 h-28 opacity-40 dark:opacity-55 text-[var(--gold)]"
        viewBox="0 0 28 112"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 0v72" strokeOpacity="0.5" />
        <path d="M9 76h10l2 5v12l-3 4H10l-3-4V81l2-5Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M10 76l2-3h4l2 3M11 97v3h6v-3M14 82v8" />
        <circle cx="14" cy="86" r="2.2" fill="currentColor" fillOpacity="0.55" stroke="none" />
      </svg>
      <svg
        className="lantern-sway-delayed fixed -top-6 right-5 sm:right-12 w-7 h-32 opacity-35 dark:opacity-50 text-[var(--gold)]"
        viewBox="0 0 28 128"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 0v88" strokeOpacity="0.48" />
        <path d="M9 92h10l2 5v12l-3 4H10l-3-4V97l2-5Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M10 92l2-3h4l2 3M11 113v3h6v-3M14 98v8" />
        <circle cx="14" cy="102" r="2.2" fill="currentColor" fillOpacity="0.55" stroke="none" />
      </svg>
    </div>
  );
}
