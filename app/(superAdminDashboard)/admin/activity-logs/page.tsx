import ActivityLogs from "@/components/Dashboard/ActivityLogs/ActivityLogs";
import { getAllActivityLogs } from "@/services/dashboard/activity-logs/activity-logs.service";
import type { ActivityLogResponse } from "@/types/activity-logs.type";
import { queryStringFormatter } from "@/utils/formatter";

interface IProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

// The API filters on any other key as if it were a field, and finds nothing.
const ALLOWED = ["searchTerm", "action", "role", "entityType", "type", "sortBy", "limit", "page"];

const ActivityLogsPage = async ({ searchParams }: IProps) => {
  const params = await searchParams;
  const query: Record<string, string> = { sortBy: "-createdAt" };
  ALLOWED.forEach((key) => {
    const value = params[key];
    if (typeof value === "string" && value) query[key] = value;
  });

  const logsData = await getAllActivityLogs(queryStringFormatter(query));

  return <ActivityLogs logsData={logsData as unknown as ActivityLogResponse} />;
};

export default ActivityLogsPage;
