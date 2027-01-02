"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";
import {
  TWhatsAppLanguage,
  TWhatsAppNumber,
  WHATSAPP_EVENTS,
} from "@/types/whatsapp-alerts.type";
import {
  MAX_WHATSAPP_LABEL,
  normalizeWhatsAppNumber,
  whatsAppNumberError,
} from "@/utils/whatsappAlerts";
import { FormEvent, useState } from "react";

interface IProps {
  /** The number being edited; leave out to add a new one. */
  entry?: TWhatsAppNumber;
  otherNumbers: string[];
  onClose: () => void;
  onSubmit: (entry: TWhatsAppNumber) => void;
}

const NEW_ENTRY: TWhatsAppNumber = {
  number: "",
  label: "",
  enabled: true,
  events: [...WHATSAPP_EVENTS],
  language: "pt",
};

export default function WhatsAppNumberDialog({
  entry,
  otherNumbers,
  onClose,
  onSubmit,
}: IProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<TWhatsAppNumber>(entry ?? NEW_ENTRY);
  const [submitted, setSubmitted] = useState(false);

  const labelError = values.label.trim() ? null : "wa_error_label_required";
  const numberError = whatsAppNumberError(values.number, otherNumbers);

  const change = (part: Partial<TWhatsAppNumber>) =>
    setValues((current) => ({ ...current, ...part }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (labelError || numberError) return;

    onSubmit({
      ...values,
      label: values.label.trim(),
      number: normalizeWhatsAppNumber(values.number),
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t(entry ? "wa_edit_number" : "wa_add_number")}
          </DialogTitle>
          <DialogDescription>{t("wa_number_dialog_help")}</DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="wa-label"
              className="mb-1.5 block text-sm font-semibold text-gray-700"
            >
              {t("name")}
            </label>
            <Input
              id="wa-label"
              value={values.label}
              maxLength={MAX_WHATSAPP_LABEL}
              placeholder={t("wa_label_placeholder")}
              aria-invalid={submitted && !!labelError}
              onChange={(e) => change({ label: e.target.value })}
            />
            {submitted && labelError && (
              <p className="mt-1 text-sm text-red-600">{t(labelError)}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="wa-number"
              className="mb-1.5 block text-sm font-semibold text-gray-700"
            >
              {t("wa_number")}
            </label>
            <Input
              id="wa-number"
              type="tel"
              value={values.number}
              placeholder="+351 912 345 678"
              aria-invalid={submitted && !!numberError}
              onChange={(e) => change({ number: e.target.value })}
            />
            {submitted && numberError ? (
              <p className="mt-1 text-sm text-red-600">{t(numberError)}</p>
            ) : (
              <p className="mt-1 text-xs text-gray-500">
                {t("wa_number_help")}
              </p>
            )}
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-gray-700">
              {t("wa_number_events")}
            </legend>
            <div className="space-y-2">
              {WHATSAPP_EVENTS.map((event) => (
                <label
                  key={event}
                  className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
                >
                  <Checkbox
                    className="data-[state=checked]:border-[#DC3173] data-[state=checked]:bg-[#DC3173]"
                    checked={values.events.includes(event)}
                    onCheckedChange={(checked) =>
                      change({
                        events: checked
                          ? [...values.events, event]
                          : values.events.filter((e) => e !== event),
                      })
                    }
                  />
                  {t(`wa_event_${event}`)}
                </label>
              ))}
            </div>
            {values.events.length === 0 && (
              <p className="mt-1.5 text-xs text-amber-700">
                {t("wa_no_events")}
              </p>
            )}
          </fieldset>

          <div>
            <label
              htmlFor="wa-language"
              className="mb-1.5 block text-sm font-semibold text-gray-700"
            >
              {t("wa_message_language")}
            </label>
            <Select
              value={values.language}
              onValueChange={(language) =>
                change({ language: language as TWhatsAppLanguage })
              }
            >
              <SelectTrigger id="wa-language" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pt">{t("wa_language_pt")}</SelectItem>
                <SelectItem value="en">{t("wa_language_en")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              className="bg-[#DC3173] hover:bg-[#DC3173]/90"
            >
              {t(entry ? "wa_update_list" : "wa_add_to_list")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
