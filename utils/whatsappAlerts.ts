import {
  TWhatsAppNumber,
  TWhatsAppSettings,
  TWhatsAppSettingsUpdate,
  WHATSAPP_EVENTS,
} from "@/types/whatsapp-alerts.type";

export const MAX_WHATSAPP_NUMBERS = 20;
export const MAX_WHATSAPP_LABEL = 60;

/** Same clean-up as the backend: no spaces, hyphens or brackets. */
export const normalizeWhatsAppNumber = (value: string) =>
  value.replace(/[\s\-()[\]]/g, "");

/**
 * Translation key of the problem with a number, or null when it is fine.
 * Which countries are allowed is only known by the backend.
 */
export const whatsAppNumberError = (
  value: string,
  otherNumbers: string[],
): string | null => {
  const number = normalizeWhatsAppNumber(value);

  if (!number) return "wa_error_number_required";
  if (!number.startsWith("+")) return "wa_error_country_code";
  if (!/^\+[1-9]\d{6,14}$/.test(number)) return "wa_error_number_invalid";
  if (number.startsWith("+351") && !/^\+3519[1236]\d{7}$/.test(number)) {
    return "wa_error_pt_mobile";
  }
  if (otherNumbers.some((n) => normalizeWhatsAppNumber(n) === number)) {
    return "wa_error_number_taken";
  }
  return null;
};

/** Only the fields the API knows: it refuses anything else. */
const toNumberPayload = (entry: TWhatsAppNumber): TWhatsAppNumber => ({
  ...(entry._id && { _id: entry._id }),
  number: entry.number,
  label: entry.label,
  enabled: entry.enabled,
  events: WHATSAPP_EVENTS.filter((event) => entry.events.includes(event)),
  language: entry.language,
});

/** Only what changed, or null when nothing did. */
export const whatsAppSettingsChanges = (
  saved: TWhatsAppSettings,
  draft: TWhatsAppSettings,
): TWhatsAppSettingsUpdate | null => {
  const changes: TWhatsAppSettingsUpdate = {};

  if (draft.enabled !== saved.enabled) changes.enabled = draft.enabled;

  const events = WHATSAPP_EVENTS.filter(
    (event) => draft.enabledEvents[event] !== saved.enabledEvents[event],
  );
  if (events.length) {
    changes.enabledEvents = Object.fromEntries(
      events.map((event) => [event, draft.enabledEvents[event]]),
    );
  }

  const numbers = draft.adminAlertNumbers.map(toNumberPayload);
  if (
    JSON.stringify(numbers) !==
    JSON.stringify(saved.adminAlertNumbers.map(toNumberPayload))
  ) {
    changes.adminAlertNumbers = numbers;
  }

  return Object.keys(changes).length ? changes : null;
};
