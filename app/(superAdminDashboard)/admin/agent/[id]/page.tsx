/* eslint-disable @typescript-eslint/no-explicit-any */
import FleetManagerDetails from "@/components/Dashboard/FleetManagers/FleetManagerDetails/FleetManagerDetails";
import { getSingleFleetManagerReq } from "@/services/dashboard/fleet-manager/fleet-manager.service";
import { getProfileReq } from "@/services/dashboard/profile/profile.service";

export default async function FleetManagerDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const agent = await getSingleFleetManagerReq(id, (await searchParams) || {});
  // Who may verify a landline: SUPER_ADMIN or CAN_MANAGE_FLEET (the API checks it too).
  const admin = await getProfileReq();
  const canVerifyPhone =
    admin?.role === "SUPER_ADMIN" || Boolean(admin?.permissions?.includes("CAN_MANAGE_FLEET"));

  return <FleetManagerDetails agentData={agent as any} canVerifyPhone={canVerifyPhone} />;
}
