import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

type P = { size?: number; color?: string };

export const CheckIcon = ({ size = 16, color = colors.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const FlameIcon = ({ size = 16, color = colors.fire }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12.6 2.2c.4 3-1.3 4.7-2.8 6.3C8.4 10 7 11.6 7 14.2A5 5 0 0 0 12 19.5a5 5 0 0 0 5-5.3c0-1.7-.7-3-1.6-4.1-.2 1.3-.9 2.3-2 2.8.5-3.3-.1-7.6-.8-10.7zM12 22a7.5 7.5 0 0 1-7.5-7.8c0-3.6 2-5.7 3.5-7.3 1.6-1.7 2.8-3 2.4-6.2C14 1.7 20 6.3 19.5 14.4A7.5 7.5 0 0 1 12 22z"
    />
  </Svg>
);

export const CameraIcon = ({ size = 24, color = colors.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    <Circle cx={12} cy={13.2} r={3.6} stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const PlusIcon = ({ size = 24, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const ChevronIcon = ({ size = 18, color = colors.faint }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 6l6 6-6 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const BackIcon = ({ size = 18, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 6l-6 6 6 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const CloseIcon = ({ size = 18, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const UserIcon = ({ size = 24, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={1.8} />
    <Path d="M4.5 20c1.2-3.3 4-5 7.5-5s6.3 1.7 7.5 5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const DuoIcon = ({ size = 24, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={8} cy={9} r={3.2} stroke={color} strokeWidth={1.8} />
    <Circle cx={16} cy={9} r={3.2} stroke={color} strokeWidth={1.8} />
    <Path d="M2.5 20c.5-3 2.7-5 5.5-5s5 2 5.5 5M10.5 20c.5-3 2.7-5 5.5-5s5 2 5.5 5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const UsersIcon = ({ size = 24, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={9} cy={8} r={3.5} stroke={color} strokeWidth={1.8} />
    <Path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5s5.9 2.1 6.5 5.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Circle cx={17} cy={9} r={2.6} stroke={color} strokeWidth={1.8} />
    <Path d="M17.5 14.6c2.2.4 3.6 2.2 4 4.4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const ArcMark = ({ size = 30 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 30 30">
    <Rect width={30} height={30} rx={9} fill={colors.ink} />
    <Path d="M8 21a7 7 0 0 1 14 0" fill="none" stroke={colors.white} strokeWidth={2.8} strokeLinecap="round" />
    <Circle cx={22} cy={21} r={2.2} fill={colors.fire} />
  </Svg>
);

const line = (color: string) => ({ stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });

export const HomeIcon = ({ size = 24, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" {...line(color)} />
  </Svg>
);
export const GridIcon = ({ size = 24, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={4} y={4} width={6.5} height={6.5} rx={2} {...line(color)} />
    <Rect x={13.5} y={4} width={6.5} height={6.5} rx={2} {...line(color)} />
    <Rect x={4} y={13.5} width={6.5} height={6.5} rx={2} {...line(color)} />
    <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={3.25} {...line(color)} />
  </Svg>
);
export const StepsIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M8.5 3.5c1.8 0 2.7 2.2 2.4 4.6-.3 2.2-1 3.4-2.6 3.4S5.9 10 5.9 7.9C5.9 5.6 6.8 3.5 8.5 3.5zM6.3 14.2l4.4-.6.4 2.4c.3 1.6-.6 2.8-2 3s-2.4-.8-2.6-2.3z" {...line(color)} />
    <Path d="M15.5 7.5c1.7 0 2.6 2.1 2.6 4.4 0 2.1-1.2 3.6-2.4 3.6-1.6 0-2.3-1.2-2.6-3.4-.3-2.4.6-4.6 2.4-4.6zM13.3 17.6l4.4.6-.2 1.9c-.2 1.5-1.2 2.4-2.6 2.2s-2.2-1.4-2-3z" {...line(color)} />
  </Svg>
);
export const DumbbellIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6.5 7.5v9M17.5 7.5v9M3.5 10v4M20.5 10v4M6.5 12h11" {...line(color)} />
  </Svg>
);
export const DropIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" {...line(color)} />
  </Svg>
);
export const BookIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 6.5C10.3 5.2 7.8 4.5 4 4.5v13c3.8 0 6.3.7 8 2 1.7-1.3 4.2-2 8-2v-13c-3.8 0-6.3.7-8 2zM12 6.5v13" {...line(color)} />
  </Svg>
);
export const ForkIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 3.5v6.5a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3.5M9 12v8.5M16.5 20.5v-17c-2 1-3 3.5-3 6.5 0 2 1 3 3 3" {...line(color)} />
  </Svg>
);
export const ClockIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={8.5} {...line(color)} />
    <Path d="M12 7.5V12l3 2" {...line(color)} />
  </Svg>
);
export const SunriseIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 16a5 5 0 0 1 10 0M3.5 19.5h17M12 4v4M5.5 8.5l1.8 1.8M18.5 8.5l-1.8 1.8M9.5 6.5L12 4l2.5 2.5" {...line(color)} />
  </Svg>
);
export const HandIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3.5l7 3v5.2c0 4.2-2.9 7.6-7 8.8-4.1-1.2-7-4.6-7-8.8V6.5z" {...line(color)} />
    <Path d="M9 12l2.2 2.2L15.5 10" {...line(color)} />
  </Svg>
);

export const SoundIcon = ({ size = 18, color = colors.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 10v4h3.5L12 18V6L7.5 10H4z" fill={color} />
    <Path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const ArrowIcon = ({ size = 18, color = colors.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12h13M13 6l6 6-6 6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
