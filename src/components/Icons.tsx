import { palette } from '../theme/palette';

interface IconProps {
  size?: number;
  className?: string;
}

const ink = palette.deepInk;

export function FolderIcon({ size = 44, tabColor = palette.lightAqua }: IconProps & { tabColor?: string }) {
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 64 52" aria-hidden="true" className="icon icon-folder">
      <path
        d="M4 12 Q4 6 10 6 L24 6 L30 12 L54 12 Q60 12 60 18 L60 42 Q60 48 54 48 L10 48 Q4 48 4 42 Z"
        fill={palette.warmPaper}
        stroke={ink}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M4 20 L60 20 L60 42 Q60 48 54 48 L10 48 Q4 48 4 42 Z" fill={tabColor} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <path d="M4 12 Q4 6 10 6 L24 6 L30 12 Z" fill={palette.moonCream} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <line x1="13" y1="30" x2="51" y2="30" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
      <line x1="13" y1="39" x2="41" y2="39" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
    </svg>
  );
}

export function ClockIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9" fill={palette.moonCream} stroke={ink} strokeWidth="2.4" />
      <path d="M12 7 L12 12 L15.5 14" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BookIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M3 5 Q7 3 12 5 Q17 3 21 5 L21 19 Q17 17 12 19 Q7 17 3 19 Z" fill={palette.moonCream} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
      <line x1="12" y1="5" x2="12" y2="19" stroke={ink} strokeWidth="2.2" />
      <line x1="6.5" y1="9" x2="9.5" y2="9.6" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
      <line x1="14.5" y1="9.6" x2="17.5" y2="9" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon({ size = 22, className, fill = palette.gold }: IconProps & { fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 2.5 L15 8.4 L21.5 9.3 L16.7 13.9 L17.9 20.4 L12 17.3 L6.1 20.4 L7.3 13.9 L2.5 9.3 L9 8.4 Z"
        fill={fill}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ScissorsIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="6" cy="18" r="3" fill="none" stroke={ink} strokeWidth="2.2" />
      <circle cx="18" cy="18" r="3" fill="none" stroke={ink} strokeWidth="2.2" />
      <path d="M8.2 15.8 L19 3 M15.8 15.8 L5 3" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowIcon({ size = 20, className, color = palette.deepInk }: IconProps & { color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M4 12 L19 12 M13 6 L19 12 L13 18" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon({ size = 22, className, color = palette.deepInk }: IconProps & { color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M5 5 L19 19 M19 5 L5 19" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function BulbIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 2.5 a6.5 6.5 0 0 0 -4 11.6 c0.7 0.6 1.1 1.3 1.1 2.1 v0.3 h5.8 v-0.3 c0 -0.8 0.4 -1.5 1.1 -2.1 A6.5 6.5 0 0 0 12 2.5 Z"
        fill={palette.gold}
        stroke={ink}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M9.6 19 h4.8 M10.4 21.4 h3.2" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 7 v4 M10 9 h4" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function BoltIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M13 2 L4 14 L11 14 L10 22 L20 9 L13 9 Z" fill={palette.moonCream} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
