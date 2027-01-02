"use client";

import SettingsCard from "@/components/Dashboard/Settings/GlobalSettings/SettingsCard";
import SettingsToggle from "@/components/Dashboard/Settings/GlobalSettings/SettingsToggle";
import WhatsAppNumberDialog from "@/components/Dashboard/Settings/WhatsAppAlerts/WhatsAppNumberDialog";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/hooks/use-translation";
import { updateWhatsAppSettingsReq } from "@/services/dashboard/whatsapp-alerts/whatsapp-alerts.service";
import {
  TWhatsAppFieldError,
  TWhatsAppNumber,
  TWhatsAppSettings,
  WHATSAPP_EVENTS,
} from "@/types/whatsapp-alerts.type";
import {
  MAX_WHATSAPP_NUMBERS,
  whatsAppSettingsChanges,
} from "@/utils/whatsappAlerts";
import {
  BellRing,
  MessageCircle,
  Pencil,
  Plus,
  Save,
  Trash2,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

export default function WhatsAppAlerts({
  settings,
}: {
  settings: TWhatsAppSettings;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [draft, setDraft] = useState(settings);
  const [errors, setErrors] = useState<TWhatsAppFieldError[]>([]);
  // Place in the list of the number being edited, or "new"
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [isSaving, startSaving] = useTransition();

  const numbers = draft.adminAlertNumbers;
  const changes = whatsAppSettingsChanges(settings, draft);
  const listIsFull = numbers.length >= MAX_WHATSAPP_NUMBERS;

  const setNumbers = (next: TWhatsAppNumber[]) => {
    setErrors([]);
    setDraft((current) => ({ ...current, adminAlertNumbers: next }));
  };

  const changeNumber = (index: number, entry: TWhatsAppNumber) =>
    setNumbers(numbers.map((n, i) => (i === index ? entry : n)));

  const errorText = ({ message }: TWhatsAppFieldError) =>
    message.startsWith("Phone numbers from this country are not supported")
      ? t("wa_error_country")
      : message;

  const numberErrors = (index: number) =>
    errors.filter((e) => e.path.startsWith(`adminAlertNumbers.${index}.`));

  const otherErrors = errors.filter(
    (e) => !/^adminAlertNumbers\.\d+\./.test(e.path),
  );

  const save = () => {
    if (!changes) return;
    setErrors([]);

    startSaving(async () => {
      const result = await updateWhatsAppSettingsReq(changes);

      if (result.success) {
        toast.success(t("wa_saved"));
        router.refresh();
        return;
      }

      setErrors(result.errors);
      toast.error(
        result.errors.length
          ? t("wa_save_check")
          : result.message || t("wa_save_failed"),
      );
    });
  };

  return (
    <div className="min-h-screen">
      <TitleHeader
        title={t("wa_title")}
        subtitle={t("wa_subtitle")}
        buttonInfo={{
          text: isSaving ? t("saving") : t("save_changes"),
          icon: Save,
          disabled: !changes || isSaving,
          onClick: save,
        }}
      />

      {changes && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          <span>{t("wa_unsaved")}</span>
          <Button
            variant="ghost"
            size="sm"
            disabled={isSaving}
            onClick={() => {
              setErrors([]);
              setDraft(settings);
            }}
          >
            {t("discard")}
          </Button>
        </div>
      )}

      {otherErrors.length > 0 && (
        <ul className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {otherErrors.map((e) => (
            <li key={`${e.path}-${e.message}`}>{errorText(e)}</li>
          ))}
        </ul>
      )}

      <fieldset disabled={isSaving} className="min-w-0 space-y-6">
        <SettingsCard
          title={t("wa_sending")}
          description={t("wa_sending_desc")}
          icon={MessageCircle}
        >
          <SettingsToggle
            label={t("wa_master")}
            description={t("wa_master_desc")}
            checked={draft.enabled}
            disabled={isSaving}
            onChange={(enabled) => setDraft((d) => ({ ...d, enabled }))}
          />
          {draft.enabled && !settings.enabled && (
            <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              {t("wa_master_warning")}
            </p>
          )}
        </SettingsCard>

        <SettingsCard
          title={t("wa_events")}
          description={t("wa_events_desc")}
          icon={BellRing}
          delay={0.05}
        >
          {WHATSAPP_EVENTS.map((event) => (
            <SettingsToggle
              key={event}
              label={t(`wa_event_${event}`)}
              description={t(`wa_event_${event}_desc`)}
              checked={!!draft.enabledEvents[event]}
              disabled={isSaving}
              onChange={(on) =>
                setDraft((d) => ({
                  ...d,
                  enabledEvents: { ...d.enabledEvents, [event]: on },
                }))
              }
            />
          ))}
        </SettingsCard>

        <SettingsCard
          title={`${t("wa_numbers")} (${numbers.length}/${MAX_WHATSAPP_NUMBERS})`}
          description={t("wa_numbers_desc")}
          icon={Users}
          delay={0.1}
        >
          {numbers.length === 0 ? (
            <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
              {t("wa_no_numbers")}
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {numbers.map((entry, index) => (
                <li key={entry._id ?? entry.number} className="py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="min-w-0 basis-52 grow lg:grow-0">
                      <p className="wrap-break-word text-sm font-semibold text-gray-900">
                        {entry.label}
                      </p>
                      <p className="text-sm text-gray-500">
                        {entry.number} ·{" "}
                        {t(
                          entry.language === "en"
                            ? "wa_language_en"
                            : "wa_language_pt",
                        )}
                      </p>
                    </div>

                    <div className="flex basis-64 grow flex-wrap gap-1.5">
                      {entry.events.length === 0 && (
                        <span className="text-xs text-amber-700">
                          {t("wa_no_events")}
                        </span>
                      )}
                      {WHATSAPP_EVENTS.filter((event) =>
                        entry.events.includes(event),
                      ).map((event) => (
                        <span
                          key={event}
                          className="rounded-full bg-[#DC3173]/10 px-2.5 py-1 text-xs font-medium text-[#DC3173]"
                        >
                          {t(`wa_event_${event}`)}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      <Switch
                        className="mr-2 data-[state=checked]:bg-[#DC3173]"
                        checked={entry.enabled}
                        aria-label={`${t("wa_number_on")}: ${entry.label}`}
                        onCheckedChange={(enabled) =>
                          changeNumber(index, { ...entry, enabled })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${t("edit")}: ${entry.label}`}
                        title={t("edit")}
                        onClick={() => setEditing(index)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        aria-label={`${t("remove")}: ${entry.label}`}
                        title={t("remove")}
                        onClick={() =>
                          setNumbers(numbers.filter((_, i) => i !== index))
                        }
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>

                  {numberErrors(index).map((e) => (
                    <p
                      key={`${e.path}-${e.message}`}
                      className="mt-1 text-sm text-red-600"
                    >
                      {errorText(e)}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="bg-[#DC3173] hover:bg-[#DC3173]/90"
              disabled={listIsFull}
              onClick={() => setEditing("new")}
            >
              <Plus /> {t("wa_add_number")}
            </Button>
            {listIsFull && (
              <span className="text-sm text-gray-500">{t("wa_list_full")}</span>
            )}
          </div>

          <p className="text-xs text-gray-500">{t("wa_rule")}</p>
        </SettingsCard>
      </fieldset>

      {editing !== null && (
        <WhatsAppNumberDialog
          entry={editing === "new" ? undefined : numbers[editing]}
          otherNumbers={numbers
            .filter((_, i) => i !== editing)
            .map((n) => n.number)}
          onClose={() => setEditing(null)}
          onSubmit={(entry) => {
            if (editing === "new") setNumbers([...numbers, entry]);
            else changeNumber(editing, entry);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
