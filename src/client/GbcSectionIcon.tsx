import type { JSX } from 'react';

export interface GbcSectionIconProps {
  owner?: {
    size?: number;
    active?: boolean;
  };
  size?: number;
  active?: boolean;
}

/**
 * Minimal geometric guitar pick with 5-member chord bars for Settings nav.
 */
export function GbcSectionIcon(props: GbcSectionIconProps): JSX.Element {
  const size = props?.owner?.size ?? props?.size ?? 16;
  const active = props?.owner?.active ?? props?.active ?? false;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <path
        d="M10 2.2C14.3 2.2 17.2 4.5 17.2 8.2C17.2 12.6 12.9 16.9 10.6 18.4C10.2 18.65 9.8 18.65 9.4 18.4C7.1 16.9 2.8 12.6 2.8 8.2C2.8 4.5 5.7 2.2 10 2.2Z"
        stroke={active ? '#DF2B49' : 'currentColor'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="6.4" y="8.2" width="1.15" height="4.2" rx="0.55" fill={active ? '#E5394A' : 'currentColor'} />
      <rect x="8.15" y="6.6" width="1.15" height="6.4" rx="0.55" fill={active ? '#3B82F6' : 'currentColor'} />
      <rect x="9.9" y="5.6" width="1.15" height="7.8" rx="0.55" fill={active ? '#22C57E' : 'currentColor'} />
      <rect x="11.65" y="7.1" width="1.15" height="5.6" rx="0.55" fill={active ? '#EC4899' : 'currentColor'} />
      <rect x="13.4" y="8.6" width="1.15" height="3.6" rx="0.55" fill={active ? '#EAB308' : 'currentColor'} />
    </svg>
  );
}
