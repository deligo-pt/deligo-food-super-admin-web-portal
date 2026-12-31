"use client";

import ReusableTable from "@/components/common/ReusableTable";
import { useTranslation } from "@/hooks/use-translation";
import { TDeliveryPartner } from "@/types/delivery-partner.type";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { getFleetRidersColumns } from "./FleetRidersColumns";
import { TMeta } from "@/types";

interface IProps {
    riders: Partial<TDeliveryPartner>[];
    meta: TMeta;
    isLoading?: boolean;
    startDates?: Record<string, string>;
}

export default function FleetRidersTable({ riders, meta, isLoading = false, startDates = {} }: IProps) {
    const { t, lang } = useTranslation();
    const router = useRouter();

    const columns = getFleetRidersColumns({
        t,
        router,
        lang: lang === "pt" ? "pt" : "en",
        startDates,
    });

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-2 overflow-x-auto"
        >
            <ReusableTable
                data={riders}
                meta={meta}
                isRefreshing={isLoading}
                columns={columns}
                getRowKey={(row) => row.userId as string}
                emptyMessage={t("no_riders_registered_yet")}
            />
        </motion.div>
    );
}