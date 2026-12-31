import { en, type Messages } from "./en";
import type { Locale } from "./locales";
import { pt } from "./pt";

const MESSAGES: Record<Locale, Messages> = {
  en,
  pt,
};

export const messagesFor = (locale: Locale): Messages => MESSAGES[locale];
