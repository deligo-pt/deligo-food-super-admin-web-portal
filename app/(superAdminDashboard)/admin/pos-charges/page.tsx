import PosCharges from "@/components/Dashboard/PosCharges/PosCharges";
import { getPosChargesReq } from "@/services/dashboard/pos-rental/pos-rental.service";
import { TPosChargeStatus, TPosChargeType } from "@/types/vendor-rank.type";

type IProps = {
  searchParams?: Promise<Record<string, string | undefined>>;
};

const STATUSES: TPosChargeStatus[] = ["DUE", "PARTIAL", "PAID", "WAIVED"];
const TYPES: TPosChargeType[] = ["RENTAL", "INSTALLMENT"];

export default async function PosChargesPage({ searchParams }: IProps) {
  const q = (await searchParams) || {};
  const status = STATUSES.find((s) => s === q.status);
  const chargeType = TYPES.find((c) => c === q.chargeType);

  const result = await getPosChargesReq({
    page: Number(q.page) || 1,
    limit: Number(q.limit) || 10,
    status,
    chargeType,
  });

  return (
    <PosCharges
      charges={result?.success ? result.data || [] : []}
      meta={result?.success ? result.meta : undefined}
      loadError={result?.success ? undefined : result?.message}
      isFiltered={!!status || !!chargeType}
    />
  );
}
