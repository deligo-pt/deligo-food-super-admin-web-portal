import UnverifiedCustomers from "@/components/Dashboard/Customers/UnverifiedCustomers/UnverifiedCustomers";
import { getUnverifiedCustomersReq } from "@/services/dashboard/customer/unverified-customer.service";

type IProps = {
  searchParams?: Promise<Record<string, string | undefined>>;
};

/** Temporary bot cleanup: customers who never verified their OTP. */
export default async function UnverifiedCustomersPage({ searchParams }: IProps) {
  const queries = (await searchParams) || {};
  const result = await getUnverifiedCustomersReq(queries);

  return <UnverifiedCustomers result={result} />;
}
