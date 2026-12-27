import type { TFunction } from 'i18next';
import type {
  AddonOption,
  FontCategoryId,
  FontOption,
  FontStylePreset,
  MusicMood,
  MusicTrackOption,
  SpeedOption,
  ThemeSwatch,
  TransitionDirection,
  TransitionGroupId,
  TransitionOption,
} from '../types/invitation';

/**
 * Resolves only display labels and descriptions for studio options while
 * preserving all technical IDs, hex values, CSS font families, and logic.
 */

export function getLocalizedEventTypeLabel(t: TFunction<'studio'>, eventType: string): string {
  return t(`eventTypes.${eventType}`, { defaultValue: eventType });
}

export function getLocalizedThemeSwatchLabel(
  t: TFunction<'studio'>,
  swatch: ThemeSwatch
): string {
  return t(`swatches.theme.${swatch.id}`, { defaultValue: swatch.label });
}

export function getLocalizedBackgroundSwatchLabel(
  t: TFunction<'studio'>,
  swatch: ThemeSwatch
): string {
  return t(`swatches.background.${swatch.id}`, { defaultValue: swatch.label });
}

export function getLocalizedMusicMoodLabel(t: TFunction<'studio'>, mood: MusicMood): string {
  return t(`music.moods.${mood}`, { defaultValue: mood });
}

export function getLocalizedMusicTrackMeta(
  t: TFunction<'studio'>,
  track: MusicTrackOption
): { label: string; subtitle: string } {
  return {
    label: t(`music.tracks.${track.id}.label`, { defaultValue: track.label }),
    subtitle: t(`music.tracks.${track.id}.subtitle`, { defaultValue: track.subtitle }),
  };
}

export function getLocalizedFontCategoryLabel(
  t: TFunction<'studio'>,
  category: { id: FontCategoryId; label: string }
): string {
  return t(`fonts.categories.${category.id}`, { defaultValue: category.label });
}

export function getLocalizedFontLabel(t: TFunction<'studio'>, font: FontOption): string {
  return t(`fonts.items.${font.id}`, { defaultValue: font.label });
}

export function getLocalizedFontPresetMeta(
  t: TFunction<'studio'>,
  preset: FontStylePreset
): { label: string; subtitle: string } {
  return {
    label: t(`fonts.presets.${preset.id}.label`, { defaultValue: preset.label }),
    subtitle: t(`fonts.presets.${preset.id}.subtitle`, { defaultValue: preset.subtitle }),
  };
}

export function getLocalizedAddonLabel(t: TFunction<'studio'>, addon: AddonOption): string {
  return t(`animations.addonItems.${addon.id}`, { defaultValue: addon.label });
}

export function getLocalizedSpeedLabel(
  t: TFunction<'studio'>,
  speed: SpeedOption,
  useMediumForNormal = false
): string {
  if (useMediumForNormal && speed.id === 'normal') {
    return t('animations.speedOptions.normalMedium', { defaultValue: 'Orta' });
  }
  return t(`animations.speedOptions.${speed.id}`, { defaultValue: speed.label });
}

export function getLocalizedTransitionGroupLabel(
  t: TFunction<'studio'>,
  group: { id: TransitionGroupId; label: string }
): string {
  return t(`animations.groups.${group.id}`, { defaultValue: group.label });
}

export function getLocalizedTransitionMeta(
  t: TFunction<'studio'>,
  transition: TransitionOption
): { label: string; description: string } {
  return {
    label: t(`animations.transitions.${transition.id}.label`, { defaultValue: transition.label }),
    description: t(`animations.transitions.${transition.id}.description`, {
      defaultValue: transition.description,
    }),
  };
}

export function getLocalizedDirectionLabel(
  t: TFunction<'studio'>,
  direction: TransitionDirection,
  fallback: string
): string {
  return t(`animations.directions.${direction}`, { defaultValue: fallback });
}
