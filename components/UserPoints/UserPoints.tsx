"use client";

import { CopyId, Field, Person } from "@/components/Dashboard/ActivityLogs/ActivityBits";
import { Button } from "@/components/ui/button";
import { ACTIVITY_VALUES, activityLabel } from "@/consts/activity-logs.const";
import { useTranslation } from "@/hooks/use-translation";
import { getUserPoints } from "@/services/dashboard/user-points/user-points.service";
import type { IUserPointsResult, TPointsRole } from "@/types/user-points.type";
import { formatEuro, formatLogTime } from "@/utils/activityLog";
import { useInView } from "framer-motion";
import { Coins, Loader2, RotateCw, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SHOWN = 5;
const FAILED: IUserPointsResult = { balance: null, referrer: null, referrals: null, claims: null };

interface IProps {
  user: { _id?: string; referralCode?: string; referredBy?: string | { _id?: string } | null };
  role: TPointsRole;
}

/** Points, referral and reward claims on a customer's, vendor's or rider's profile. */
export default function UserPoints({ user, role }: IProps) {
  const { t, lang } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  // Loaded only when the card is reached: the API allows 100 requests a minute.
  const inView = useInView(ref, { once: true, margin: "200px" });

  const profileId = user._id ?? "";
  const referredBy = (typeof user.referredBy === "string" ? user.referredBy : user.referredBy?._id) || null;
  const [tries, setTries] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; result: IUserPointsResult } | null>(null);
  const [allReferrals, setAllReferrals] = useState(false);
  const [allClaims, setAllClaims] = useState(false);
  const key = `${profileId}-${tries}`;

  useEffect(() => {
    if (!inView) return;
    let current = true;
    getUserPoints({ profileId, role, referredBy })
      .catch(() => FAILED)
      .then((result) => current && setLoaded({ key, result }));
    return () => { current = false; };
  }, [inView, profileId, role, referredBy, key]);

  const loading = loaded?.key !== key;
  const { balance, referrer, referrals, claims } = loading ? FAILED : loaded.result;
  const failed = !loading && (!balance || !referrer || !referrals || !claims);
  const spinner = <Loader2 className="h-4 w-4 animate-spin text-gray-400" />;
  const notLoaded = <span className="text-sm font-normal text-amber-700">{t("upts_not_loaded")}</span>;
  const points = (value: number) => value.toLocaleString(lang === "pt" ? "pt-PT" : "en-GB");
  const date = (iso?: string) => formatLogTime(iso, lang).date;
  const status = (value?: string) => (value ? activityLabel(ACTIVITY_VALUES, value, lang) : "");

  const totals = [
    { label: "current_points", value: balance?.row?.currentPoints ?? 0, icon: Coins, main: true },
    { label: "total_earned", value: balance?.row?.totalEarned ?? 0, icon: TrendingUp },
    { label: "total_spent", value: balance?.row?.totalSpent ?? 0, icon: TrendingDown },
  ];

  return (
    <div ref={ref} className="space-y-5" data-testid="user-points">
      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t("upts_failed")}
          <Button type="button" variant="outline" size="sm" onClick={() => setTries((n) => n + 1)}>
            <RotateCw className="h-4 w-4" /> {t("retry")}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {totals.map(({ label, value, icon: Icon, main }) => (
          <div key={label} className={main ? "rounded-xl border border-[#DC3173]/20 bg-[#DC3173]/5 p-4" : "rounded-xl border border-gray-200 p-4"}>
            <p className="flex items-center gap-2 text-xs text-gray-600">
              <Icon className="h-4 w-4 shrink-0 text-[#DC3173]" aria-hidden /> {t(label)}
            </p>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-gray-900">
              {loading ? spinner : balance ? points(value) : notLoaded}
            </div>
          </div>
        ))}
      </div>
      {balance && !balance.row && <p className="text-sm text-gray-500">{t("upts_no_balance")}</p>}

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t("expiry_date")}>
          {loading ? spinner : !balance ? notLoaded : balance.row ? date(balance.row.expiryDate) : "—"}
        </Field>
        <Field label={t("upts_last_change")}>
          {loading ? spinner : !balance ? notLoaded : balance.row ? date(balance.row.updatedAt) : "—"}
        </Field>
        <Field label={t("upts_referral_code")}>
          {user.referralCode ? (
            <span className="inline-flex items-center gap-1 font-mono">{user.referralCode} <CopyId id={user.referralCode} /></span>
          ) : (
            <span className="font-normal text-gray-500">{t("upts_no_code")}</span>
          )}
        </Field>
        <Field label={t("upts_referred_by")}>
          {!referredBy ? (
            <span className="font-normal text-gray-500">{t("upts_nobody")}</span>
          ) : loading ? spinner : !referrer ? notLoaded : referrer.person ? (
            <Person name={referrer.person.name || t("no_name_provided")} userId={referrer.person.userId} />
          ) : (
            <span className="font-normal text-gray-500">{t("upts_account_gone")}</span>
          )}
        </Field>
      </dl>

      <section className="border-t border-gray-100 pt-4">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
          {t("upts_referrals")} {referrals && <span className="font-normal text-gray-500">({points(referrals.total)})</span>}
        </h4>
        {loading ? spinner : !referrals ? notLoaded : referrals.people.length === 0 ? (
          <p className="text-sm text-gray-500">{t("upts_no_referrals")}</p>
        ) : (
          <>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
              {referrals.people.slice(0, allReferrals ? undefined : SHOWN).map((person) => (
                <li key={person._id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <Person name={person.name || t("no_name_provided")} userId={person.userId} />
                  <span className="shrink-0 text-xs text-gray-500">
                    {[status(person.status), `${t("upts_joined")} ${date(person.createdAt)}`].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
            {referrals.people.length > SHOWN && (
              <Button type="button" variant="ghost" size="sm" className="mt-2 text-[#DC3173]" aria-expanded={allReferrals} onClick={() => setAllReferrals((open) => !open)}>
                {t(allReferrals ? "upts_show_less" : "upts_show_more")}
              </Button>
            )}
            {allReferrals && referrals.total > referrals.people.length && (
              <p className="mt-2 text-xs text-gray-500">
                {t("upts_first_of").replace("{shown}", points(referrals.people.length)).replace("{total}", points(referrals.total))}
              </p>
            )}
          </>
        )}
      </section>

      <section className="border-t border-gray-100 pt-4">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
          {t("upts_claims")} {claims && <span className="font-normal text-gray-500">({points(claims.total)})</span>}
        </h4>
        {loading ? spinner : !claims ? notLoaded : claims.items.length === 0 ? (
          <p className="text-sm text-gray-500">{t("upts_no_claims")}</p>
        ) : (
          <>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
              {claims.items.slice(0, allClaims ? undefined : SHOWN).map((claim) => (
                <li key={claim._id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span className="min-w-0 break-words">
                    <span className="block font-medium text-gray-900">{claim.product || t("upts_product_gone")}</span>
                    <span className="text-xs text-gray-500">{date(claim.createdAt)} · {t(`upts_claim_${claim.status.toLowerCase()}`)}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {points(claim.pointsSpent)} {t("upts_points")}
                    {claim.cashAmount > 0 && ` + ${formatEuro(claim.cashAmount, lang)}`}
                  </span>
                </li>
              ))}
            </ul>
            {claims.items.length > SHOWN && (
              <Button type="button" variant="ghost" size="sm" className="mt-2 text-[#DC3173]" aria-expanded={allClaims} onClick={() => setAllClaims((open) => !open)}>
                {t(allClaims ? "upts_show_less" : "upts_show_more")}
              </Button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
