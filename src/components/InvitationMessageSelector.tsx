import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, PenLine } from 'lucide-react';
import {
  getInvitationDir,
  getInvitationPresetMessages,
  resolveInvitationBaseFonts,
  resolveInvitationLocale,
  shouldApplyArabicTypographyProtection,
  type PresetMessageTone,
} from '../i18n/invitation';
import type { InvitationData } from '../types/invitation';
import {
  buildEditCustomSubtitlePatch,
  buildSelectCustomSubtitlePatch,
  buildSelectPresetSubtitlePatch,
  resolveActiveSubtitleOption,
} from '../utils/subtitleSelection';

interface InvitationMessageSelectorProps {
  data: InvitationData;
  onChange: (patch: Partial<InvitationData>) => void;
  textareaId?: string;
}

export function InvitationMessageSelector({
  data,
  onChange,
  textareaId = 'invitation-subtitle',
}: InvitationMessageSelectorProps) {
  const { t } = useTranslation('studio');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const invitationLocale = resolveInvitationLocale(data.invitationLocale);
  const invitationDir = getInvitationDir(invitationLocale);
  const presets = getInvitationPresetMessages(data.eventType, invitationLocale);
  const activeOption = resolveActiveSubtitleOption(data);
  const isCustomActive = activeOption === 'custom';

  const handleSelectPreset = (tone: PresetMessageTone) => {
    onChange(buildSelectPresetSubtitlePatch(data, tone));
  };

  const handleSelectCustom = () => {
    onChange(buildSelectCustomSubtitlePatch(data));
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 20);
  };

  const baseFonts = resolveInvitationBaseFonts({
    locale: invitationLocale,
    includeAllScriptFallbacks: true,
  });

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label
          htmlFor={textareaId}
          className="text-xs font-medium text-[#4A463F]"
        >
          {t('form.subtitleLabel')}
        </label>
      </div>

      <p className="mb-2.5 text-[11px] leading-relaxed text-[#756D62]">
        {t('form.messageOptions.hint')}
      </p>

      <div
        role="radiogroup"
        aria-label={t('form.messageOptions.groupAria')}
        className="space-y-2"
      >
        {presets.map((option) => {
          const selected = activeOption === option.tone;
          const isArabicPreset = shouldApplyArabicTypographyProtection({
            locale: invitationLocale,
            text: option.text,
          });

          return (
            <button
              key={option.tone}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => handleSelectPreset(option.tone)}
              className={`group flex w-full flex-col gap-1.5 rounded-xl border px-3.5 py-2.5 text-start transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171513] ${
                selected
                  ? 'border-[#171513] bg-[#FAF6EE] shadow-xs ring-1 ring-[#171513]/10'
                  : 'border-[#E4DFD7] bg-[#FAF8F5] hover:border-[#BDB2A1] hover:bg-white'
              }`}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span
                  className={`text-[11.5px] font-semibold ${
                    selected ? 'text-[#171513]' : 'text-[#5A5247]'
                  }`}
                >
                  {t(`form.messageOptions.tones.${option.tone}`)}
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    selected
                      ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                      : 'border-[#CFC7BA] bg-white text-transparent group-hover:border-[#8E7342]'
                  }`}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              </span>

              <span
                dir={invitationDir}
                lang={invitationLocale}
                className={`block w-full text-[12.5px] leading-relaxed text-[#2C2824] ${
                  invitationDir === 'rtl' ? 'text-right' : 'text-left'
                } ${isArabicPreset ? 'invitation-arabic-typography' : ''}`}
                style={{ fontFamily: baseFonts.sans }}
              >
                {option.text}
              </span>
            </button>
          );
        })}

        {/* 4th Option: Write / Edit Custom Message */}
        <div
          className={`rounded-xl border transition-all ${
            isCustomActive
              ? 'border-[#171513] bg-white shadow-xs ring-1 ring-[#171513]/10'
              : 'border-[#E4DFD7] bg-[#FAF8F5] hover:border-[#BDB2A1] hover:bg-white'
          }`}
        >
          <button
            type="button"
            role="radio"
            aria-checked={isCustomActive}
            onClick={handleSelectCustom}
            className="flex w-full items-start justify-between gap-2 rounded-xl px-3.5 py-2.5 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171513]"
          >
            <span className="min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold ${
                  isCustomActive ? 'text-[#171513]' : 'text-[#5A5247]'
                }`}
              >
                <PenLine className="h-3.5 w-3.5 shrink-0 text-[#8E7342]" />
                <span>{t('form.messageOptions.customTitle')}</span>
              </span>
              <span className="mt-0.5 block text-[11px] leading-snug text-[#756D62]">
                {t('form.messageOptions.customDescription')}
              </span>
            </span>

            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isCustomActive
                  ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                  : 'border-[#CFC7BA] bg-white text-transparent'
              }`}
            >
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          </button>

          {isCustomActive && (
            <div className="px-3.5 pb-3 pt-0.5">
              <textarea
                ref={textareaRef}
                id={textareaId}
                dir="auto"
                rows={3}
                value={data.subtitle}
                onChange={(e) => onChange(buildEditCustomSubtitlePatch(e.target.value))}
                placeholder={t('form.subtitlePlaceholder')}
                className="w-full resize-none rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] px-3 py-2 text-sm leading-relaxed text-[#171513] placeholder:text-[#9A9286] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
                style={{ fontFamily: baseFonts.sans }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
