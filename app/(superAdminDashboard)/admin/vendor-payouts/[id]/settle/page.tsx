import PayoutSettlement from "@/components/Dashboard/Payouts/MakePayout/PayoutSettlement";
import { withBusinessName } from "@/services/dashboard/payout/payout-links.service";
import { getSinglePayoutReq } from "@/services/dashboard/payout/payout.service";
import { TPayout } from "@/types/payout.type";

export default async function VendorPayoutSettlementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const payout: TPayout = await withBusinessName(await getSinglePayoutReq(id));

  return <PayoutSettlement payout={payout} />;
}
