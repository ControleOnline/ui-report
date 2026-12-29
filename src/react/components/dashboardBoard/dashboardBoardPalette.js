/*
 * Board colors come only from theme tokens (app-community#2255 prototype rule). On web the theme store
 * holds `var(--co-theme-*)` strings, so no color math happens here: tokens are passed through as they are.
 * The fallbacks are only for a tenant missing a token (the dev tenant has no `border`, for example).
 */
import {useMemo} from 'react';
import {useStore} from '@store';

const FALLBACK = {
  surface: '#FFFFFF',
  background: '#F8FAFC',
  cardBorder: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textSuccess: '#15803D',
  textWarning: '#B45309',
  textDanger: '#B91C1C',
  primary: '#0F766E',
  badgeBackground: '#E2E8F0',
  badgeText: '#0F172A',
  buttonBackground: '#0F766E',
  buttonText: '#FFFFFF',
};

const pick = (colors, ...keys) => {
  for (const key of keys) {
    const value = String(colors?.[key] || '').trim();
    if (value) return value;
  }
  return '';
};

export const resolveDashboardPalette = (colors = {}) => ({
  surface: pick(colors, 'surface', 'cardBg', 'cardBackground') || FALLBACK.surface,
  background: pick(colors, 'background', 'appBackground') || FALLBACK.background,
  cardBorder: pick(colors, 'cardBorder', 'inputBorder', 'containerBorder', 'border') || FALLBACK.cardBorder,
  textPrimary: pick(colors, 'textPrimary', 'text') || FALLBACK.textPrimary,
  textSecondary: pick(colors, 'textSecondary') || FALLBACK.textSecondary,
  textSuccess: pick(colors, 'textSuccess', 'success', 'positive') || FALLBACK.textSuccess,
  textWarning: pick(colors, 'textWarning', 'warning') || FALLBACK.textWarning,
  textDanger: pick(colors, 'textDanger', 'error', 'negative') || FALLBACK.textDanger,
  primary: pick(colors, 'primary') || FALLBACK.primary,
  badgeBackground: pick(colors, 'badgeBackground') || FALLBACK.badgeBackground,
  badgeText: pick(colors, 'badgeText', 'textPrimary') || FALLBACK.badgeText,
  buttonBackground: pick(colors, 'buttonBackground', 'primary') || FALLBACK.buttonBackground,
  buttonText: pick(colors, 'buttonText') || FALLBACK.buttonText,
});

export const useDashboardPalette = () => {
  const themeStore = useStore('theme');
  const colors = themeStore?.getters?.colors || {};
  return useMemo(() => resolveDashboardPalette(colors), [colors]);
};

export const toneColor = (palette, tone) => {
  if (tone === 'success') return palette.textSuccess;
  if (tone === 'danger') return palette.textDanger;
  if (tone === 'warning') return palette.textWarning;
  return palette.textSecondary;
};
