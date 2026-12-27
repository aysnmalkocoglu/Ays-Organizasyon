import type { TFunction } from 'i18next';
import type { EventCategory, TemplateDefinition } from '../types/invitation';

/**
 * Resolves only the display label of a category while keeping internal
 * EventCategory IDs and URL slugs completely untouched.
 */
export function getLocalizedCategoryLabel(t: TFunction<'catalog'>, category: EventCategory): string {
  return t(`categories.${category}`, { defaultValue: category });
}

export interface LocalizedTemplateMeta {
  name: string;
  shortLabel: string;
  categoryLabel: string;
  description: string;
}

/**
 * Resolves only display copy for a template card/showcase while keeping
 * template IDs, renderers, assets, categories, defaults, and animations untouched.
 */
export function getLocalizedTemplateMeta(
  t: TFunction<'catalog'>,
  template: TemplateDefinition
): LocalizedTemplateMeta {
  return {
    name: t(`templates.${template.id}.name`, { defaultValue: template.name }),
    shortLabel: t(`templates.${template.id}.shortLabel`, { defaultValue: template.shortLabel }),
    categoryLabel: t(`templates.${template.id}.categoryLabel`, {
      defaultValue: template.categoryLabel,
    }),
    description: t(`templates.${template.id}.description`, {
      defaultValue: template.description,
    }),
  };
}
