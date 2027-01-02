import WhatsAppAlerts from "@/components/Dashboard/Settings/WhatsAppAlerts/WhatsAppAlerts";
import WhatsAppAlertsError from "@/components/Dashboard/Settings/WhatsAppAlerts/WhatsAppAlertsError";
import { getWhatsAppSettingsReq } from "@/services/dashboard/whatsapp-alerts/whatsapp-alerts.service";

export default async function WhatsAppAlertsPage() {
  const { data, message } = await getWhatsAppSettingsReq();

  if (!data) return <WhatsAppAlertsError message={message} />;

  // The key starts the form again from the saved values after a save
  return <WhatsAppAlerts key={JSON.stringify(data)} settings={data} />;
}
