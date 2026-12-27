import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  getLocalizedDirectionLabel,
  getLocalizedSpeedLabel,
  getLocalizedTransitionGroupLabel,
  getLocalizedTransitionMeta,
} from '../i18n/studioLabels';
import {
  SPEED_OPTIONS,
  TRANSITION_GROUPS,
  TRANSITION_OPTIONS,
  type InvitationData,
  type TemplateDefinition,
  type TransitionDirection,
  type TransitionEffectId,
  type TransitionSpeedId,
} from '../types/invitation';
import { TransitionStage } from './TransitionStage';
import { InvitationCanvasBoundary, InvitationText } from './InvitationCanvasBoundary';
import { resolveInvitationFontFamily } from '../i18n/invitation';

interface AnimationPanelProps {
  open: boolean;
  template: TemplateDefinition;
  data: InvitationData;
  transitionSpeed: TransitionSpeedId;
  onClose: () => void;
  onChangeData: (patch: Partial<InvitationData>) => void;
  onChangeSpeed: (speed: TransitionSpeedId) => void;
  onReplayPreview: () => void;
  onOpenLivePreview: () => void;
}

const DIRECTION_BUTTONS: { id: TransitionDirection; label: string; icon: typeof ArrowLeft }[] = [
  { id: 'left', label: 'Sola', icon: ArrowLeft },
  { id: 'right', label: 'Sağa', icon: ArrowRight },
  { id: 'up', label: 'Yukarı', icon: ArrowUp },
  { id: 'down', label: 'Aşağı', icon: ArrowDown },
];

function EffectThumbnail({ id, active }: { id: TransitionEffectId; active: boolean }) {
  const accent = active ? '#C5A56A' : '#8A7E6D';
  const cardBg = active ? '#171513' : '#EAE4DA';
  const dotColor = active ? '#E8CFA0' : '#FFFFFF';

  const getVisual = () => {
    switch (id) {
      case 'cut':
        return (
          <div className="flex h-7 w-10 overflow-hidden rounded-[4px] border border-black/10">
            <div className="h-full w-1/2" style={{ backgroundColor: accent }} />
            <div className="h-full w-1/2 bg-white/80" />
          </div>
        );
      case 'dip-black':
        return (
          <div className="h-7 w-10 rounded-[4px] bg-gradient-to-r from-[#171513] via-[#050404] to-[#C5A56A]/60" />
        );
      case 'dip-white':
        return (
          <div className="h-7 w-10 rounded-[4px] border border-black/10 bg-gradient-to-r from-[#D5CEC2] via-white to-[#D5CEC2]" />
        );
      case 'blur':
      case 'morph':
        return (
          <div
            className="h-7 w-7 rounded-lg blur-[2.5px]"
            style={{ backgroundColor: accent, opacity: 0.85 }}
          />
        );
      case 'circular-wipe':
        return (
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full border-2"
            style={{ borderColor: accent }}
          >
            <div className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: accent }} />
          </div>
        );
      case 'shape-wipe':
        return (
          <div
            className="h-6 w-6 rotate-45 rounded-[3px]"
            style={{ backgroundColor: accent }}
          />
        );
      case 'light-leak':
      case 'film-burn':
        return (
          <div className="relative h-7 w-10 overflow-hidden rounded-[4px] bg-[#211A14]">
            <div
              className="absolute inset-0"
              style={{
                background:
                  id === 'film-burn'
                    ? 'radial-gradient(circle at 22% 28%, #EB7828 0%, transparent 72%)'
                    : 'radial-gradient(circle at 75% 30%, #F7D892 0%, transparent 70%)',
              }}
            />
          </div>
        );
      case 'lens-flare':
        return (
          <div className="relative h-7 w-10 overflow-hidden rounded-[4px] bg-[#1C1814]">
            <div className="absolute -inset-y-2 left-3 w-3 rotate-[22deg] bg-gradient-to-r from-transparent via-[#FFF4D6] to-transparent" />
          </div>
        );
      case 'slide':
      case 'swipe':
      case 'whip-pan':
      case 'glide':
        return (
          <div className="flex items-center gap-0.5">
            <div className="h-5 w-1 rounded-full opacity-40" style={{ backgroundColor: accent }} />
            <div className="h-6 w-1 rounded-full opacity-70" style={{ backgroundColor: accent }} />
            <div
              className="flex h-7 w-6 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: accent }}
            >
              <ArrowRight className="h-3.5 w-3.5 text-white" />
            </div>
          </div>
        );
      case 'zoom-in':
        return (
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border"
            style={{ borderColor: accent }}
          >
            <div className="h-4 w-4 rounded-[3px]" style={{ backgroundColor: accent }} />
          </div>
        );
      case 'zoom-out':
        return (
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-dashed"
            style={{ borderColor: accent }}
          >
            <div className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: accent }} />
          </div>
        );
      case 'spin':
        return (
          <div
            className="h-6 w-6 rotate-[18deg] rounded-md border-2"
            style={{ borderColor: accent, backgroundColor: `${accent}33` }}
          />
        );
      case 'parallax':
        return (
          <div className="relative h-7 w-9">
            <div
              className="absolute left-0 top-0.5 h-5 w-6 rounded-[4px] opacity-45"
              style={{ backgroundColor: accent }}
            />
            <div
              className="absolute bottom-0.5 right-0 h-5 w-6 rounded-[4px]"
              style={{ backgroundColor: accent }}
            />
          </div>
        );
      default:
        return (
          <div className="relative h-7 w-10 overflow-hidden rounded-[4px]" style={{ backgroundColor: cardBg }}>
            <div
              className="absolute inset-1 rounded-[2px] opacity-85"
              style={{
                background: `linear-gradient(135deg, ${dotColor} 0%, ${accent} 100%)`,
              }}
            />
          </div>
        );
    }
  };

  return (
    <div
      dir="ltr"
      className={`flex h-12 w-full items-center justify-center rounded-xl transition-colors ${
        active ? 'bg-[#1F1C18]' : 'bg-[#F5F2EC] group-hover:bg-[#EFEAE0]'
      }`}
    >
      {getVisual()}
    </div>
  );
}

export function AnimationPanel({
  open,
  template,
  data,
  transitionSpeed,
  onClose,
  onChangeData,
  onChangeSpeed,
  onReplayPreview,
  onOpenLivePreview,
}: AnimationPanelProps) {
  const { t } = useTranslation('studio');
  const { t: tCommon } = useTranslation('common');
  const [showCustomSpeed, setShowCustomSpeed] = useState(
    typeof data.transitionSpeedScale === 'number'
  );
  const [miniReplayKey, setMiniReplayKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    setMiniReplayKey((k) => k + 1);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeEffect: TransitionEffectId = data.transitionEffect ?? 'smooth-dissolve';
  const activeDirection: TransitionDirection = data.transitionDirection ?? 'right';
  const activeIntensity = data.transitionIntensity ?? 70;
  const activeMeta =
    TRANSITION_OPTIONS.find((opt) => opt.id === activeEffect) ?? TRANSITION_OPTIONS[0];
  const activeLocalizedMeta = getLocalizedTransitionMeta(t, activeMeta);
  const baseSpeedScale =
    SPEED_OPTIONS.find((s) => s.id === transitionSpeed)?.scale ?? 2.2;
  const effectiveSpeedScale = data.transitionSpeedScale ?? baseSpeedScale;
  const previewBackdrop = data.customPhoto || template.thumbnail;
  const previewNames = data.names || 'Elif & Mert';
  const previewFontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale: data.invitationLocale,
    text: previewNames,
    includeAllScriptFallbacks: true,
  });

  const replayBoth = () => {
    setMiniReplayKey((k) => k + 1);
    onReplayPreview();
  };

  const applyAndPreview = (patch: Partial<InvitationData>) => {
    onChangeData(patch);
    setMiniReplayKey((k) => k + 1);
    onReplayPreview();
  };

  const handleSelectSpeedPreset = (speedId: TransitionSpeedId) => {
    onChangeSpeed(speedId);
    onChangeData({ transitionSpeedScale: undefined });
    setShowCustomSpeed(false);
    replayBoth();
  };

  const handleResetAnimation = () => {
    onChangeSpeed('normal');
    onChangeData({
      transitionEffect: 'smooth-dissolve',
      transitionDirection: 'right',
      transitionIntensity: 70,
      transitionSpeedScale: undefined,
      transitionReverse: false,
      animationAddon: 'none',
    });
    setShowCustomSpeed(false);
    replayBoth();
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={t('animations.dialogAria')}
      className="pointer-events-none fixed inset-0 z-[65] flex justify-end"
    >
      {/* Light backdrop on mobile only so desktop users can watch the live invitation stage beside the panel */}
      <button
        type="button"
        aria-label={t('animations.closePanelAria')}
        onClick={onClose}
        className="pointer-events-auto absolute inset-0 bg-black/40 backdrop-blur-[2px] lg:bg-transparent lg:backdrop-blur-none animate-drawer-backdrop"
      />

      {/* Canva-inspired Sleek Slide-Over Panel */}
      <aside className="pointer-events-auto relative z-10 flex h-full w-[min(92vw,372px)] flex-col border-s border-[#E2DCD2] bg-white text-[#171513] shadow-[-20px_0_50px_-16px_rgba(23,21,19,0.28)] rtl:shadow-[20px_0_50px_-16px_rgba(23,21,19,0.28)] animate-drawer-slide-in-right">
        {/* Panel Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#EFEBE3] px-5 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#8E7342]" />
            <h2 className="font-serif text-[22px] font-medium text-[#171513]">
              {t('animations.panelTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tCommon('actions.close')}
            className="flex h-10 w-10 -me-1.5 items-center justify-center rounded-full text-[#5D564C] transition-colors hover:bg-[#F3EFE9] hover:text-[#171513]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Mini Transition Preview Stage — visible right inside the panel on mobile & desktop */}
        <div className="shrink-0 border-b border-[#EFEBE3] bg-[#FAF7F1] px-5 py-3">
          <button
            type="button"
            onClick={() => setMiniReplayKey((k) => k + 1)}
            aria-label={t('animations.replayAria')}
            className="group relative block h-28 w-full overflow-hidden rounded-2xl border border-[#DFD6C7] bg-[#1C1814] shadow-inner"
          >
            <TransitionStage
              effect={activeEffect}
              direction={activeDirection}
              intensity={activeIntensity}
              speedScale={effectiveSpeedScale}
              reverse={data.transitionReverse}
              replayKey={miniReplayKey}
            >
              <div className="relative flex h-full w-full items-center justify-center">
                <img
                  src={previewBackdrop}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  style={{
                    objectPosition: data.customPhoto
                      ? 'center center'
                      : template.thumbnailPosition || 'center center',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/45"
                />
                <div className="relative z-10 px-4 text-center">
                  <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-[#F2D9A6]">
                    {activeLocalizedMeta.label}
                  </p>
                  <InvitationCanvasBoundary
                    invitationLocale={data.invitationLocale}
                    fontFamily={data.fontFamily}
                    textSample={previewNames}
                  >
                    <p
                      className="mt-0.5 truncate text-xl text-white drop-shadow"
                      style={{ fontFamily: previewFontCss }}
                    >
                      <InvitationText
                        text={previewNames}
                        invitationLocale={data.invitationLocale}
                      />
                    </p>
                  </InvitationCanvasBoundary>
                </div>
              </div>
            </TransitionStage>

            <span className="pointer-events-none absolute bottom-2 end-2 z-20 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-xs">
              <Play className="h-2.5 w-2.5 fill-current" />
              <span>{t('animations.replayLabel')}</span>
            </span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="preview-scroll flex-1 overflow-y-auto px-5 py-5">
          {/* Grouped Transition Picker */}
          <div className="space-y-6">
            {TRANSITION_GROUPS.map((group) => {
              const items = TRANSITION_OPTIONS.filter((opt) => opt.group === group.id);
              return (
                <div key={group.id}>
                  <p className="mb-2.5 text-[11px] font-semibold tracking-[0.1em] text-[#8E7342]">
                    {getLocalizedTransitionGroupLabel(t, group)}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {items.map((item) => {
                      const active = activeEffect === item.id;
                      const itemMeta = getLocalizedTransitionMeta(t, item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => applyAndPreview({ transitionEffect: item.id })}
                          title={itemMeta.description}
                          className={`group flex flex-col items-center rounded-2xl border p-1.5 text-center transition-all duration-200 ${
                            active
                              ? 'border-[#171513] bg-[#FAF8F4] shadow-sm ring-1 ring-[#C5A56A]/50'
                              : 'border-[#EAE4DA] bg-white hover:border-[#C7BBA7]'
                          }`}
                        >
                          <EffectThumbnail id={item.id} active={active} />
                          <span
                            className={`mt-1.5 w-full truncate px-0.5 text-[10.5px] leading-tight ${
                              active ? 'font-semibold text-[#171513]' : 'font-medium text-[#5A5248]'
                            }`}
                          >
                            {itemMeta.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Transition Controls (Canva-style Speed, Intensity, Direction, Reverse) */}
          <div className="mt-7 space-y-5 border-t border-[#EFEBE3] pt-5">
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#171513]">{t('animations.speed')}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !showCustomSpeed;
                    setShowCustomSpeed(next);
                    if (next && typeof data.transitionSpeedScale !== 'number') {
                      onChangeData({ transitionSpeedScale: baseSpeedScale });
                    }
                  }}
                  className="text-xs font-medium text-[#8E7342] transition-opacity hover:opacity-75"
                >
                  {showCustomSpeed ? t('animations.speedPresetToggle') : t('animations.speedCustomToggle')}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {SPEED_OPTIONS.map((opt) => {
                  const active =
                    !showCustomSpeed && transitionSpeed === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectSpeedPreset(opt.id)}
                      className={`min-h-[42px] rounded-xl border text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                          : 'border-[#E0D9CE] bg-[#FAF8F5] text-[#4E4840] hover:border-[#B5AA99]'
                      }`}
                    >
                      {getLocalizedSpeedLabel(t, opt, true)}
                    </button>
                  );
                })}
              </div>

              {showCustomSpeed && (
                <div className="mt-3 rounded-xl border border-[#EAE4DA] bg-[#FAF8F5] px-3.5 py-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-[#6B6358]">{t('animations.speedMultiplierLabel')}</span>
                    <span className="font-semibold text-[#171513] tabular-nums">
                      {t('animations.speedMultiplierValue', { value: effectiveSpeedScale.toFixed(1) })}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={4.2}
                    step={0.1}
                    value={effectiveSpeedScale}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChangeData({ transitionSpeedScale: val });
                    }}
                    onPointerUp={replayBoth}
                    onTouchEnd={replayBoth}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#DDD5C7] accent-[#171513]"
                    aria-label={t('animations.speedSliderAria')}
                  />
                  <div className="mt-1 flex justify-between text-[10px] text-[#8E8577]">
                    <span>{t('animations.speedFastEnd')}</span>
                    <span>{t('animations.speedVerySlowEnd')}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Yoğunluk (Intensity) */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#171513]">{t('animations.intensity')}</span>
                <span className="font-medium text-[#8E7342] tabular-nums">
                  %{activeIntensity}
                </span>
              </div>
              <div className="mb-2 grid grid-cols-3 gap-2">
                {[
                  { key: 'light' as const, value: 35 },
                  { key: 'medium' as const, value: 70 },
                  { key: 'strong' as const, value: 100 },
                ].map((preset) => {
                  const active = Math.abs(activeIntensity - preset.value) <= 10;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() =>
                        applyAndPreview({ transitionIntensity: preset.value })
                      }
                      className={`min-h-[38px] rounded-xl border text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                          : 'border-[#E0D9CE] bg-[#FAF8F5] text-[#4E4840] hover:border-[#B5AA99]'
                      }`}
                    >
                      {t(`animations.intensityPresets.${preset.key}`)}
                    </button>
                  );
                })}
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={activeIntensity}
                onChange={(e) =>
                  onChangeData({ transitionIntensity: Number(e.target.value) })
                }
                onPointerUp={replayBoth}
                onTouchEnd={replayBoth}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#DDD5C7] accent-[#171513]"
                aria-label={t('animations.intensityAria')}
              />
            </div>

            {/* Yön (Direction) */}
            {activeMeta.supportsDirection && (
              <div>
                <span className="mb-2 block text-xs font-semibold text-[#171513]">
                  {t('animations.direction')}
                </span>
                <div dir="ltr" className="grid grid-cols-4 gap-2">
                  {DIRECTION_BUTTONS.map((dir) => {
                    const Icon = dir.icon;
                    const active = activeDirection === dir.id;
                    const dirLabel = getLocalizedDirectionLabel(t, dir.id, dir.label);
                    return (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() =>
                          applyAndPreview({ transitionDirection: dir.id })
                        }
                        aria-label={dirLabel}
                        title={dirLabel}
                        className={`flex min-h-[42px] items-center justify-center rounded-xl border transition-colors ${
                          active
                            ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                            : 'border-[#E0D9CE] bg-[#FAF8F5] text-[#4E4840] hover:border-[#B5AA99]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Reverse Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EAE4DA] bg-[#FAF8F5] px-3.5 py-3">
              <span className="text-xs font-medium text-[#171513]">
                {t('animations.reverseLabel')}
              </span>
              <input
                type="checkbox"
                checked={Boolean(data.transitionReverse)}
                onChange={(e) =>
                  applyAndPreview({ transitionReverse: e.target.checked })
                }
                className="h-4 w-4 accent-[#171513]"
              />
            </label>
          </div>
        </div>

        {/* Sticky Bottom Actions */}
        <div className="shrink-0 space-y-2 border-t border-[#EFEBE3] bg-[#FAF8F5] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onOpenLivePreview}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#312C27] active:scale-[0.99]"
          >
            <Play className="h-3.5 w-3.5 text-[#DFC48D]" />
            <span>{t('animations.fullScreenPreview')}</span>
          </button>

          <button
            type="button"
            onClick={handleResetAnimation}
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#DCD5C9] bg-white px-4 py-2 text-xs font-medium text-[#5D564C] transition-colors hover:border-[#171513] hover:text-[#171513]"
          >
            {t('animations.resetAnimation')}
          </button>
        </div>
      </aside>
    </div>
  );
}
