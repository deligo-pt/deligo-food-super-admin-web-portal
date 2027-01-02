export const WHATSAPP_EVENTS = [
  "DISPATCH_STUCK",
  "DELIVERY_SOS",
  "SOS_ALERT",
] as const;

export type TWhatsAppEvent = (typeof WHATSAPP_EVENTS)[number];
export type TWhatsAppLanguage = "en" | "pt";

export type TWhatsAppNumber = {
  /** Only saved numbers have one. It must be sent back when the list is saved. */
  _id?: string;
  number: string;
  label: string;
  enabled: boolean;
  events: TWhatsAppEvent[];
  language: TWhatsAppLanguage;
};

export type TWhatsAppSettings = {
  enabled: boolean;
  enabledEvents: Record<TWhatsAppEvent, boolean>;
  adminAlertNumbers: TWhatsAppNumber[];
};

/** `adminAlertNumbers` replaces the whole list; the event flags are merged. */
export type TWhatsAppSettingsUpdate = {
  enabled?: boolean;
  enabledEvents?: Partial<Record<TWhatsAppEvent, boolean>>;
  adminAlertNumbers?: TWhatsAppNumber[];
};

export type TWhatsAppFieldError = { path: string; message: string };
