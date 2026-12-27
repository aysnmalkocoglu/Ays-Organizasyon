import {
  getInvitationPresetMessage,
  getInvitationPresetMessages,
  type InvitationSubtitleMode,
  type PresetMessageTone,
} from '../i18n/invitation/presetMessages';
import type { InvitationData } from '../types/invitation';

function isSubtitleUserEdited(data: Pick<InvitationData, 'contentOrigin'>): boolean {
  if (!data.contentOrigin) return true;
  return data.contentOrigin.userEditedFields.includes('subtitle');
}

/**
 * Determines which of the 4 options (`classic`, `emotional`, `warm`, `custom`)
 * should be marked active in the UI without ever mutating `data.subtitle`.
 *
 * - Legacy drafts (undefined `subtitlePresetMode`) resolve safely to `'custom'`.
 * - Fresh drafts keep their template sample untouched and resolve to `'custom'`
 *   until the user explicitly picks one of the 3 presets.
 * - If the user picked a preset and later changed `invitationLocale` or `eventType`,
 *   `data.subtitle` is preserved untouched; because it no longer matches the new
 *   preset text, the UI switches active state to `'custom'` so the user can
 *   explicitly pick one of the newly displayed presets when ready.
 */
export function resolveActiveSubtitleOption(
  data: Pick<
    InvitationData,
    'subtitle' | 'eventType' | 'invitationLocale' | 'subtitlePresetMode'
  >
): InvitationSubtitleMode {
  const mode = data.subtitlePresetMode;
  if (mode === 'classic' || mode === 'emotional' || mode === 'warm') {
    const presets = getInvitationPresetMessages(data.eventType, data.invitationLocale);
    const matched = presets.find((item) => item.tone === mode);
    if (matched && matched.text === data.subtitle) {
      return mode;
    }
    return 'custom';
  }
  return 'custom';
}

/**
 * Builds the draft patch when the user explicitly chooses one of the 3 preset tones.
 * Preserves any previously entered custom or legacy user subtitle in `customSubtitleDraft`.
 */
export function buildSelectPresetSubtitlePatch(
  data: Pick<
    InvitationData,
    | 'subtitle'
    | 'eventType'
    | 'invitationLocale'
    | 'subtitlePresetMode'
    | 'customSubtitleDraft'
    | 'contentOrigin'
  >,
  tone: PresetMessageTone
): Partial<InvitationData> {
  const presetText = getInvitationPresetMessage(
    data.eventType,
    tone,
    data.invitationLocale
  );

  let nextCustomDraft = data.customSubtitleDraft;
  if (typeof nextCustomDraft !== 'string') {
    const wasInCustomOrLegacy =
      data.subtitlePresetMode === 'custom' ||
      (data.subtitlePresetMode === undefined && isSubtitleUserEdited(data));
    if (wasInCustomOrLegacy && data.subtitle.trim().length > 0) {
      nextCustomDraft = data.subtitle;
    }
  }

  return {
    subtitle: presetText,
    subtitlePresetMode: tone,
    ...(typeof nextCustomDraft === 'string'
      ? { customSubtitleDraft: nextCustomDraft }
      : {}),
  };
}

/**
 * Builds the draft patch when the user selects "write my own message" (`custom`).
 * - If the user previously wrote a custom message, restores it without data loss.
 * - If the user first selected a preset and now wants to edit it, seeds the custom
 *   editor with the currently selected subtitle text.
 */
export function buildSelectCustomSubtitlePatch(
  data: Pick<InvitationData, 'subtitle' | 'customSubtitleDraft'>
): Partial<InvitationData> {
  if (typeof data.customSubtitleDraft === 'string') {
    return {
      subtitle: data.customSubtitleDraft,
      subtitlePresetMode: 'custom',
      customSubtitleDraft: data.customSubtitleDraft,
    };
  }

  return {
    subtitle: data.subtitle,
    subtitlePresetMode: 'custom',
    customSubtitleDraft: data.subtitle,
  };
}

/**
 * Builds the draft patch when the user edits the custom invitation message text.
 */
export function buildEditCustomSubtitlePatch(
  nextSubtitle: string
): Partial<InvitationData> {
  return {
    subtitle: nextSubtitle,
    subtitlePresetMode: 'custom',
    customSubtitleDraft: nextSubtitle,
  };
}
