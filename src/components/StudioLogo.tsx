interface StudioLogoProps {
  size?: number;
  className?: string;
}

export function StudioLogo({ size = 24, className = '' }: StudioLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`text-light-on-surface dark:text-electric shrink-0 ${className}`}
    >
      <path
        d="M4 5H20M4 12H15M4 19H20"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    </svg>
  );
}
