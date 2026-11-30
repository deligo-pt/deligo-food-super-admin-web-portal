import ActivityLogDetails from "@/components/Dashboard/ActivityLogs/ActivityLogDetails";
import { getActivityContext, getSingleActivityLog } from "@/services/dashboard/activity-logs/activity-logs.service";

interface IProps {
  params: Promise<{ id: string }>;
}

const ActivityLogDetailsPage = async ({ params }: IProps) => {
  const { id } = await params;
  const log = await getSingleActivityLog(id);
  const context = log ? await getActivityContext(log) : null;

  return <ActivityLogDetails log={log} context={context} />;
};

export default ActivityLogDetailsPage;
