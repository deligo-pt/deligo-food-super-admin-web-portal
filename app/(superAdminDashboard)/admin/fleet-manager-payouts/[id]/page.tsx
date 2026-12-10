import PayoutDetails from "@/components/Dashboard/Payouts/PayoutDetails/PayoutDetails";
import { getOrderRidersReq, withBusinessName } from "@/services/dashboard/payout/payout-links.service";
import { getSinglePayoutReq } from "@/services/dashboard/payout/payout.service";
import { TPayout } from "@/types/payout.type";

export default async function FleetManagerPayoutDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // The business name goes on the invoice PDF (see withBusinessName).
  const payout: TPayout = await withBusinessName(await getSinglePayoutReq(id));
  const orderRiders = await getOrderRidersReq(
    (payout?.includedOrders ?? []).map((o) => o.orderId),
  );

  return <PayoutDetails payout={payout} orderRiders={orderRiders} />;
}
