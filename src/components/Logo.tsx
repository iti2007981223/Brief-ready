export function BriefReadyMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="7" className="fill-slate-900 dark:fill-indigo-600" />
      <path
        d="M8.5 7.5H16.2L20.5 11.8V19.5C20.5 20.0523 20.0523 20.5 19.5 20.5H8.5C7.94772 20.5 7.5 20.0523 7.5 19.5V8.5C7.5 7.94772 7.94772 7.5 8.5 7.5Z"
        stroke="white"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M16 7.5V12H20.5" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d="M11 15.6L13.1 17.7L17.4 13.4"
        className="stroke-indigo-300 dark:stroke-white"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
