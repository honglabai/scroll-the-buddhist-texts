import { Platform, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import type { FontScaleLevel } from '../domain/types';

export interface ThemePalette {
  mode: 'light' | 'dark';
  background: string;
  card: string;
  surfaceElevated: string;
  primary: string;
  coral: string;
  secondary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  textOnPrimary: string;
  border: string;
  danger: string;
  highlightBg: string;
}

export const LIGHT_PALETTE: ThemePalette = {
  mode: 'light',
  background: '#F7F5EE',
  card: '#FCFBF7',
  surfaceElevated: '#FCFBF7',
  primary: '#3D5642',
  coral: '#56725B',
  secondary: '#7F867D',
  accent: '#C4A462',
  textPrimary: '#1D241E',
  textSecondary: '#626B62',
  textOnPrimary: '#FFFFFF',
  border: '#E4E1D5',
  danger: '#B65246',
  highlightBg: '#ECEFE7',
};

export const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  background: '#131814',
  card: '#1B231D',
  surfaceElevated: '#222C24',
  primary: '#9CB69F',
  coral: '#7FA084',
  secondary: '#7B887D',
  accent: '#D6B877',
  textPrimary: '#F5F3EB',
  textSecondary: '#A3AEA4',
  textOnPrimary: '#131814',
  border: '#2C382E',
  danger: '#E07A6E',
  highlightBg: '#253227',
};

export const FONT_SCALE_MAP: Record<FontScaleLevel, number> = {
  1: 18,
  2: 21,
  3: 24,
  4: 28,
  5: 34,
};

export const MIN_TOUCH_SIZE = 44;
export const LIQUID_RADIUS = 9;

export type LiquidGlassVariant = 'primary' | 'secondary' | 'darkGlass' | 'danger';

export function getLiquidGlassButtonStyle(
  variant: LiquidGlassVariant,
  mode: 'light' | 'dark'
): ViewStyle {
  if (variant === 'primary') {
    const base: ViewStyle = {
      borderRadius: LIQUID_RADIUS,
      borderWidth: 1,
      borderColor: mode === 'dark' ? 'rgba(214, 184, 119, 0.44)' : 'rgba(255, 252, 244, 0.56)',
      backgroundColor: mode === 'dark' ? 'rgba(110, 144, 116, 0.86)' : 'rgba(86, 114, 91, 0.90)',
    };
    if (Platform.OS === 'web') {
      return {
        ...base,
        backgroundImage:
          mode === 'dark'
            ? 'linear-gradient(180deg, rgba(128, 162, 134, 0.88) 0%, rgba(84, 114, 90, 0.94) 100%)'
            : 'linear-gradient(180deg, rgba(104, 136, 110, 0.90) 0%, rgba(71, 98, 76, 0.95) 100%)',
        backdropFilter: 'blur(14px) saturate(155%)',
        WebkitBackdropFilter: 'blur(14px) saturate(155%)',
        boxShadow:
          'inset 0 1px 1px rgba(248,243,228,0.58), inset 0 -1px 2px rgba(28,46,32,0.22), 0 2px 8px rgba(56,82,61,0.24)',
      } as unknown as ViewStyle;
    }
    return base;
  }

  if (variant === 'darkGlass') {
    const base: ViewStyle = {
      borderRadius: LIQUID_RADIUS,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.34)',
      backgroundColor: 'rgba(20, 22, 20, 0.44)',
    };
    if (Platform.OS === 'web') {
      return {
        ...base,
        backgroundImage:
          'linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, rgba(18, 20, 18, 0.48) 100%)',
        backdropFilter: 'blur(16px) saturate(165%)',
        WebkitBackdropFilter: 'blur(16px) saturate(165%)',
        boxShadow:
          'inset 0 1px 1px rgba(255,255,255,0.48), inset 0 -1px 2px rgba(0,0,0,0.28), 0 2px 8px rgba(0,0,0,0.22)',
      } as unknown as ViewStyle;
    }
    return base;
  }

  if (variant === 'danger') {
    const base: ViewStyle = {
      borderRadius: LIQUID_RADIUS,
      borderWidth: 1,
      borderColor: mode === 'dark' ? 'rgba(227, 116, 99, 0.55)' : 'rgba(184, 68, 53, 0.45)',
      backgroundColor: mode === 'dark' ? 'rgba(184, 68, 53, 0.16)' : 'rgba(184, 68, 53, 0.08)',
    };
    if (Platform.OS === 'web') {
      return {
        ...base,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45), 0 2px 6px rgba(184,68,53,0.1)',
      } as unknown as ViewStyle;
    }
    return base;
  }

  const base: ViewStyle = {
    borderRadius: LIQUID_RADIUS,
    borderWidth: 1,
    borderColor: mode === 'dark' ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.85)',
    backgroundColor: mode === 'dark' ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.68)',
  };
  if (Platform.OS === 'web') {
    return {
      ...base,
      backgroundImage:
        mode === 'dark'
          ? 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.05) 100%)'
          : 'linear-gradient(180deg, rgba(255,255,255,0.84) 0%, rgba(240,236,228,0.56) 100%)',
      backdropFilter: 'blur(14px) saturate(150%)',
      WebkitBackdropFilter: 'blur(14px) saturate(150%)',
      boxShadow:
        mode === 'dark'
          ? 'inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -1px 1px rgba(0,0,0,0.25), 0 2px 6px rgba(0,0,0,0.22)'
          : 'inset 0 1px 1px rgba(255,255,255,0.96), inset 0 -1px 2px rgba(0,0,0,0.07), 0 2px 6px rgba(31,29,26,0.08)',
    } as unknown as ViewStyle;
  }
  return base;
}

export const KEEP_ALL_TEXT_STYLE: TextStyle = Platform.select({
  web: {
    wordBreak: 'keep-all',
    overflowWrap: 'break-word',
  } as unknown as TextStyle,
  default: {},
}) as TextStyle;

export const KEEP_ALL_TEXT_PROPS: Pick<TextProps, 'lineBreakStrategyIOS' | 'textBreakStrategy'> =
  Platform.select({
    ios: { lineBreakStrategyIOS: 'hangul-word' as const },
    android: { textBreakStrategy: 'balanced' as const },
    default: {},
  }) as Pick<TextProps, 'lineBreakStrategyIOS' | 'textBreakStrategy'>;

export const OUTLINED_WHITE_TEXT_STYLE: TextStyle = Platform.select({
  web: {
    color: '#FFFFFF',
    textShadow:
      '-1px -1px 0 #000000, 1px -1px 0 #000000, -1px 1px 0 #000000, 1px 1px 0 #000000, 0 2px 6px rgba(0,0,0,0.85)',
  } as unknown as TextStyle,
  default: {
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
}) as TextStyle;

export function getFontSize(level: FontScaleLevel): number {
  return FONT_SCALE_MAP[level] ?? 24;
}
