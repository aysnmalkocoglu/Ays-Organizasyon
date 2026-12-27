import {
  buildScheduleFieldUpdate,
  getTemplateSampleContent,
  isValidIanaTimeZone,
  resolveInvitationLocale,
  type InvitationLocale,
} from '../i18n/invitation';
import { normalizeLocale } from '../routing/locales';
import {
  TEMPLATES,
  type DraftContentOrigin,
  type InvitationData,
  type InvitationSubtitleMode,
  type SampleEditableField,
  type TemplateDefinition,
  type TemplateId,
} from '../types/invitation';
import {
  resolveCountdownTarget,
  type CountdownTargetFailureReason,
} from './countdown';

export const STORAGE_DRAFTS_KEY = 'davetname_drafts_v3';
export const STORAGE_SELECTED_KEY = 'davetname_selected_template_v3';

export const SAMPLE_EDITABLE_FIELDS: readonly SampleEditableField[] = [
  'names',
  'subtitle',
  'date',
  'time',
  'venue',
];

const SAMPLE_EDITABLE_FIELD_SET = new Set<string>(SAMPLE_EDITABLE_FIELDS);
const VALID_TEMPLATE_ID_SET = new Set<string>(TEMPLATES.map((t) => t.id));
const VALID_SUBTITLE_PRESET_MODES = new Set<string>([
  'classic',
  'emotional',
  'warm',
  'custom',
]);

function normalizeSubtitlePresetMode(raw: unknown): InvitationSubtitleMode | undefined {
  if (typeof raw === 'string' && VALID_SUBTITLE_PRESET_MODES.has(raw)) {
    return raw as InvitationSubtitleMode;
  }
  return undefined;
}

/**
 * Schema version policy:
 * - `undefined` (or `< 2`): Legacy record saved before 10.2.5. Never bulk-migrated,
 *   never auto-assigned an IANA timezone, and defaults display language to `'tr'`
 *   when `invitationLocale` is absent.
 * - `2`: New record created in 10.2.5+. Seeds localized sample copy for the active
 *   initial locale, tracks explicit user edits via `contentOrigin`, supports explicit
 *   IANA timezone selection, and never silently falls back to device timezone.
 */
export const CURRENT_DRAFT_SCHEMA_VERSION = 2;

export interface CuratedTimeZoneOption {
  iana: string;
  label: string;
}

export const CURATED_IANA_TIMEZONES: readonly CuratedTimeZoneOption[] = [
  { iana: 'Europe/Istanbul', label: 'Europe/Istanbul (UTC+03:00)' },
  { iana: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { iana: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { iana: 'Europe/Paris', label: 'Europe/Paris (CET/CEST)' },
  { iana: 'Europe/Madrid', label: 'Europe/Madrid (CET/CEST)' },
  { iana: 'Europe/Rome', label: 'Europe/Rome (CET/CEST)' },
  { iana: 'Europe/Amsterdam', label: 'Europe/Amsterdam (CET/CEST)' },
  { iana: 'Europe/Zurich', label: 'Europe/Zurich (CET/CEST)' },
  { iana: 'Europe/Vienna', label: 'Europe/Vienna (CET/CEST)' },
  { iana: 'Europe/Athens', label: 'Europe/Athens (EET/EEST)' },
  { iana: 'Europe/Moscow', label: 'Europe/Moscow (MSK)' },
  { iana: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { iana: 'Asia/Riyadh', label: 'Asia/Riyadh (AST)' },
  { iana: 'Africa/Cairo', label: 'Africa/Cairo (EET/EEST)' },
  { iana: 'Asia/Baku', label: 'Asia/Baku (AZT)' },
  { iana: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, +05:30)' },
  { iana: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
  { iana: 'Australia/Sydney', label: 'Australia/Sydney (AEST/AEDT)' },
  { iana: 'America/New_York', label: 'America/New_York (ET)' },
  { iana: 'America/Chicago', label: 'America/Chicago (CT)' },
  { iana: 'America/Los_Angeles', label: 'America/Los_Angeles (PT)' },
  { iana: 'America/Toronto', label: 'America/Toronto (ET)' },
  { iana: 'America/Mexico_City', label: 'America/Mexico_City (CST)' },
  { iana: 'UTC', label: 'UTC' },
];

export type ScheduleValidationCode =
  | CountdownTargetFailureReason
  | 'missing-timezone-hint';

export interface ScheduleValidationFeedback {
  severity: 'error' | 'info';
  code: ScheduleValidationCode;
}

export function isLegacyInvitationDraft(data: Partial<InvitationData>): boolean {
  return (
    typeof data.draftSchemaVersion !== 'number' ||
    data.draftSchemaVersion < CURRENT_DRAFT_SCHEMA_VERSION
  );
}

function normalizeContentOrigin(
  raw: unknown,
  fallbackLocale: InvitationLocale
): DraftContentOrigin {
  if (raw && typeof raw === 'object') {
    const candidate = raw as Partial<DraftContentOrigin>;
    const sampleLocale = resolveInvitationLocale(candidate.sampleLocale ?? fallbackLocale);
    const edited = Array.isArray(candidate.userEditedFields)
      ? Array.from(
          new Set(
            candidate.userEditedFields.filter(
              (f): f is SampleEditableField =>
                typeof f === 'string' && SAMPLE_EDITABLE_FIELD_SET.has(f)
            )
          )
        )
      : [];
    const hasUserEdits =
      typeof candidate.hasUserEdits === 'boolean'
        ? candidate.hasUserEdits || edited.length > 0
        : edited.length > 0;
    return {
      sampleLocale,
      userEditedFields: edited,
      hasUserEdits,
    };
  }

  // Pre-10.3.4 saved records without explicit provenance are conservatively
  // treated as user-edited — never guessed from string equality with defaults.
  return {
    sampleLocale: fallbackLocale,
    userEditedFields: [...SAMPLE_EDITABLE_FIELDS],
    hasUserEdits: true,
  };
}

export function isDraftUserEdited(data: Partial<InvitationData>): boolean {
  if (!data.contentOrigin) return true;
  return data.contentOrigin.hasUserEdits || data.contentOrigin.userEditedFields.length > 0;
}

/**
 * Creates a fresh draft for a template with v2 schema marker, localized sample
 * copy matching `initialLocale` (defaults to `'tr'`), explicit clean
 * `contentOrigin`, and WITHOUT auto-assigning a device timezone.
 */
export function createFreshDraft(
  template: TemplateDefinition,
  initialLocale?: unknown
): InvitationData {
  const locale = resolveInvitationLocale(initialLocale);
  const sample = getTemplateSampleContent(template.id, locale);
  return {
    ...template.defaults,
    names: sample.names,
    subtitle: sample.subtitle,
    date: sample.date,
    time: sample.time,
    venue: sample.venue,
    draftSchemaVersion: CURRENT_DRAFT_SCHEMA_VERSION,
    invitationLocale: locale,
    contentOrigin: {
      sampleLocale: locale,
      userEditedFields: [],
      hasUserEdits: false,
    },
  };
}

/**
 * Hydrates a single template draft from localStorage without bulk-converting
 * legacy records or altering any user content (names, venue, subtitle, date,
 * time, music, photo, font, animation).
 */
export function hydrateSavedDraft(
  template: TemplateDefinition,
  saved?: Partial<InvitationData> | null,
  initialLocale?: unknown
): InvitationData {
  if (!saved || typeof saved !== 'object') {
    return createFreshDraft(template, initialLocale);
  }

  const normalizedLocale: InvitationLocale | undefined =
    typeof saved.invitationLocale === 'string'
      ? (normalizeLocale(saved.invitationLocale.trim()) ?? undefined)
      : undefined;

  const isLegacy = isLegacyInvitationDraft(saved);
  const effectiveOriginLocale: InvitationLocale = normalizedLocale ?? 'tr';
  const normalizedSubtitlePresetMode = normalizeSubtitlePresetMode(saved.subtitlePresetMode);
  const normalizedCustomSubtitleDraft =
    typeof saved.customSubtitleDraft === 'string' ? saved.customSubtitleDraft : undefined;

  return {
    ...template.defaults,
    ...saved,
    // Legacy records keep invitationLocale untouched when absent (resolved as 'tr' at read time)
    // and never receive an automatic draftSchemaVersion upgrade or automatic timezone.
    ...(normalizedLocale !== undefined
      ? { invitationLocale: normalizedLocale }
      : isLegacy
        ? { invitationLocale: undefined }
        : { invitationLocale: 'tr' as InvitationLocale }),
    ...(isLegacy ? {} : { draftSchemaVersion: saved.draftSchemaVersion }),
    contentOrigin: normalizeContentOrigin(saved.contentOrigin, effectiveOriginLocale),
    subtitlePresetMode: normalizedSubtitlePresetMode,
    customSubtitleDraft: normalizedCustomSubtitleDraft,
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Returns the set of template IDs that currently have persisted draft records
 * in localStorage, allowing the catalog to distinguish untouched preview cards
 * from user-opened/saved drafts.
 */
export function loadCommittedTemplateIdsFromStorage(
  storage?: StorageLike | null
): Set<TemplateId> {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (!targetStorage) return new Set();

  try {
    const raw = targetStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return new Set();

    const committed = new Set<TemplateId>();
    for (const key of Object.keys(parsed)) {
      if (VALID_TEMPLATE_ID_SET.has(key) && parsed[key] && typeof parsed[key] === 'object') {
        committed.add(key as TemplateId);
      }
    }
    return committed;
  } catch {
    return new Set();
  }
}

export function loadDraftsFromStorage(
  storage?: StorageLike | null,
  initialLocale?: unknown
): Record<TemplateId, InvitationData> {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  const freshAll = () =>
    TEMPLATES.reduce(
      (acc, tpl) => {
        acc[tpl.id] = createFreshDraft(tpl, initialLocale);
        return acc;
      },
      {} as Record<TemplateId, InvitationData>
    );

  if (!targetStorage) return freshAll();

  try {
    const raw = targetStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return freshAll();
    const parsed = JSON.parse(raw) as Partial<
      Record<TemplateId, Partial<InvitationData>>
    >;
    if (!parsed || typeof parsed !== 'object') return freshAll();

    return TEMPLATES.reduce(
      (acc, tpl) => {
        acc[tpl.id] = hydrateSavedDraft(tpl, parsed[tpl.id], initialLocale);
        return acc;
      },
      {} as Record<TemplateId, InvitationData>
    );
  } catch {
    return freshAll();
  }
}

export function saveDraftsToStorage(
  drafts: Record<TemplateId, InvitationData>,
  storage?: StorageLike | null
): boolean {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return false;
  try {
    targetStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    return true;
  } catch {
    return false;
  }
}

/**
 * Persists only the templates that the user has explicitly opened or modified
 * (`committedIds`), preventing unvisited catalog templates from being frozen
 * prematurely into the visitor's initial UI language.
 */
export function saveCommittedDraftsToStorage(
  drafts: Record<TemplateId, InvitationData>,
  committedIds: ReadonlySet<TemplateId>,
  storage?: StorageLike | null
): boolean {
  if (committedIds.size === 0) return false;
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return false;
  try {
    const subset: Partial<Record<TemplateId, InvitationData>> = {};
    for (const id of committedIds) {
      if (drafts[id]) {
        subset[id] = drafts[id];
      }
    }
    targetStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(subset));
    return true;
  } catch {
    return false;
  }
}

/**
 * Applies a partial field update to an invitation draft:
 * - Invalidates stale `eventDateIso` when `date` changes without a synchronized ISO value.
 * - Invalidates stale `eventTime24` when `time` changes without a synchronized 24h value.
 * - Normalizes empty `eventTimeZone` to `undefined`.
 * - Explicitly marks edited sample text fields (`names`, `subtitle`, `date`, `time`, `venue`)
 *   inside `contentOrigin` without relying on string equality with defaults.
 * - Preserves all unrelated user content and never translates or overwrites fields when
 *   `invitationLocale` changes.
 */
export function applyDraftPatch(
  prev: InvitationData,
  patch: Partial<InvitationData>
): InvitationData {
  const nextPatch: Partial<InvitationData> = { ...patch };

  if (
    Object.prototype.hasOwnProperty.call(patch, 'date') ||
    Object.prototype.hasOwnProperty.call(patch, 'time')
  ) {
    const schedulePatch = buildScheduleFieldUpdate({
      ...(Object.prototype.hasOwnProperty.call(patch, 'date')
        ? { date: patch.date }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(patch, 'time')
        ? { time: patch.time }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(patch, 'eventDateIso')
        ? { eventDateIso: patch.eventDateIso }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(patch, 'eventTime24')
        ? { eventTime24: patch.eventTime24 }
        : {}),
    });
    Object.assign(nextPatch, schedulePatch);
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'eventTimeZone')) {
    const rawTz = typeof patch.eventTimeZone === 'string' ? patch.eventTimeZone.trim() : '';
    nextPatch.eventTimeZone = rawTz.length > 0 ? rawTz : undefined;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'invitationLocale')) {
    nextPatch.invitationLocale = resolveInvitationLocale(patch.invitationLocale);
  }

  const touchedEditableFields = SAMPLE_EDITABLE_FIELDS.filter((field) =>
    Object.prototype.hasOwnProperty.call(patch, field)
  );

  let nextContentOrigin = prev.contentOrigin;
  if (touchedEditableFields.length > 0 && !Object.prototype.hasOwnProperty.call(patch, 'contentOrigin')) {
    const baseOrigin = normalizeContentOrigin(
      prev.contentOrigin,
      resolveInvitationLocale(prev.invitationLocale)
    );
    const mergedFields = Array.from(
      new Set<SampleEditableField>([...baseOrigin.userEditedFields, ...touchedEditableFields])
    );
    nextContentOrigin = {
      sampleLocale: baseOrigin.sampleLocale,
      userEditedFields: mergedFields,
      hasUserEdits: true,
    };
  }

  return {
    ...prev,
    ...nextPatch,
    ...(nextContentOrigin ? { contentOrigin: nextContentOrigin } : {}),
  };
}

/**
 * Refreshes ONLY the sample text fields (`names`, `subtitle`, `date`, `time`, `venue`)
 * for the requested invitation locale after explicit user confirmation.
 *
 * Strictly preserves photo, music, custom audio, font, colors, animations,
 * transition settings, timezone, countdown toggle, eventType, and schema version.
 */
export function applyLocalizedSampleContent(
  prev: InvitationData,
  template: TemplateDefinition,
  targetLocale?: unknown
): InvitationData {
  const resolvedLocale = resolveInvitationLocale(targetLocale ?? prev.invitationLocale);
  const sample = getTemplateSampleContent(template.id, resolvedLocale);

  return {
    ...prev,
    names: sample.names,
    subtitle: sample.subtitle,
    date: sample.date,
    time: sample.time,
    venue: sample.venue,
    eventDateIso: undefined,
    eventTime24: undefined,
    subtitlePresetMode: undefined,
    customSubtitleDraft: undefined,
    contentOrigin: {
      sampleLocale: resolvedLocale,
      userEditedFields: [],
      hasUserEdits: false,
    },
  };
}

/**
 * Evaluates date, time, and timezone validity for StudioForm feedback.
 * Never guesses or falls back to the device timezone for new records.
 */
export function evaluateDraftScheduleValidation(
  data: InvitationData
): ScheduleValidationFeedback | null {
  const hasExplicitTimeZone =
    typeof data.eventTimeZone === 'string' && data.eventTimeZone.trim().length > 0;

  if (hasExplicitTimeZone && !isValidIanaTimeZone(data.eventTimeZone)) {
    return { severity: 'error', code: 'invalid-timezone' };
  }

  const target = resolveCountdownTarget({
    date: data.date,
    time: data.time,
    eventDateIso: data.eventDateIso,
    eventTime24: data.eventTime24,
    eventTimeZone: data.eventTimeZone,
    invitationLocale: data.invitationLocale,
    draftSchemaVersion: data.draftSchemaVersion,
  });

  if (target.status === 'unavailable') {
    if (
      target.reason === 'missing-timezone' &&
      !isLegacyInvitationDraft(data) &&
      !hasExplicitTimeZone
    ) {
      return { severity: 'info', code: 'missing-timezone-hint' };
    }
    return { severity: 'error', code: target.reason };
  }

  return null;
}
