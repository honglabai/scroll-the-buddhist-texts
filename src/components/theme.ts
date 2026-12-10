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
  background: '#F5F2EB',
  card: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  primary: '#2B4237',
  coral: '#C95B4B',
  secondary: '#8C877E',
  accent: '#B68E52',
  textPrimary: '#1F1D1A',
  textSecondary: '#736E66',
  textOnPrimary: '#FFFFFF',
  border: '#E8E2D5',
  danger: '#B84435',
  highlightBg: '#F6E8D9',
};

export const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  background: '#141715',
  card: '#1E2320',
  surfaceElevated: '#272D29',
  primary: '#91A89A',
  coral: '#DF6D5C',
  secondary: '#7B827C',
  accent: '#CFA96D',
  textPrimary: '#F4F0E8',
  textSecondary: '#A4A79E',
  textOnPrimary: '#141715',
  border: '#2D3430',
  danger: '#E37463',
  highlightBg: '#3B2B26',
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
      borderColor: mode === 'dark' ? 'rgba(255, 200, 188, 0.42)' : 'rgba(255, 255, 255, 0.58)',
      backgroundColor: mode === 'dark' ? 'rgba(223, 109, 92, 0.86)' : 'rgba(201, 91, 75, 0.88)',
    };
    if (Platform.OS === 'web') {
      return {
        ...base,
        backgroundImage:
          mode === 'dark'
            ? 'linear-gradient(180deg, rgba(235, 130, 114, 0.88) 0%, rgba(196, 86, 70, 0.94) 100%)'
            : 'linear-gradient(180deg, rgba(217, 113, 98, 0.88) 0%, rgba(186, 77, 62, 0.94) 100%)',
        backdropFilter: 'blur(14px) saturate(160%)',
        WebkitBackdropFilter: 'blur(14px) saturate(160%)',
        boxShadow:
          'inset 0 1px 1px rgba(255,255,255,0.62), inset 0 -1px 2px rgba(90,20,10,0.18), 0 2px 8px rgba(180,70,55,0.22)',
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
