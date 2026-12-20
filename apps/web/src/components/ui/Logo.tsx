export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="websec-shield-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <path
        fill="url(#websec-shield-grad)"
        d="M16 2.5 4.5 7.2v8.2c0 7.1 4.9 13.1 11.5 14.6 6.6-1.5 11.5-7.5 11.5-14.6V7.2L16 2.5Z"
      />
      <path
        fill="none"
        stroke="#0B1020"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m11.2 16.2 3.2 3.2 6.6-6.8"
      />
    </svg>
  );
}
