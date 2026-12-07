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
