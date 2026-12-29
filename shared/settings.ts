import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const DEFAULT_TITLE_INSTRUCTIONS = [
  "Пиши на языке сообщений пользователя. Определи его по исходному тексту, а не по языку инструкции или примеров.",
  "Назови конкретный проект или объект и текущее действие. Используй 3–7 слов для русского и английского или 8–16 иероглифов.",
  "Сохрани номера задач и PR, имена инструментов и ключевые идентификаторы.",
  "Примеры удачных названий — «Проверка сертификата DERP в Headscale», «Ремонт авторизации #42», «Fix CI runner DNS».",
  "Избегай общих фраз вроде «Обсуждение проекта».",
].join("\n");

/** Previous default; settings saved with it unchanged migrate to the current default. */
export const LEGACY_DEFAULT_TITLE_INSTRUCTIONS =
  "Write a concise, actionable task title in the same language as the user's prompt (under 15 words or 15 CJK characters). Preserve explicit identifiers such as Issue/PR numbers, file names, or key technical terms.";

export const DEFAULT_MAX_LENGTH = 40;

export const titleSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  promptInstructions: z
    .string()
    .trim()
    .min(1, "Enter custom title instructions")
    .max(2000, "Instructions must be at most 2000 characters")
    .default(DEFAULT_TITLE_INSTRUCTIONS)
    .transform((value) =>
      value === LEGACY_DEFAULT_TITLE_INSTRUCTIONS ? DEFAULT_TITLE_INSTRUCTIONS : value,
    ),
  maxLength: z
    .number()
    .int("Max length must be an integer")
    .min(8, "Max length must be at least 8 characters")
    .max(80, "Max length must be at most 80 characters")
    .default(DEFAULT_MAX_LENGTH),
  respectRepoPaseoJson: z.boolean().default(true),
  autoNameEmptyWorkspace: z.boolean().default(true),
  retitleFocusRecent: z.boolean().default(true),
  renameAgentTab: z.boolean().default(true),
});

export type TitleSettingsValues = z.output<typeof titleSettingsSchema>;

export const titleSettings = defineSettings({
  id: "title-generation",
  scope: "host",
  version: 1,
  schema: titleSettingsSchema,
});

export function defaultTitleSettings(): TitleSettingsValues {
  return titleSettingsSchema.parse({});
}
