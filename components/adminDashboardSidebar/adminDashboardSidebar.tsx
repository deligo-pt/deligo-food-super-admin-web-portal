"use client";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BadgeEuro,
  Bike,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Grid,
  LayoutDashboard,
  Menu,
  MessageCircleMore,
  NotepadText,
  Package,
  Settings,
  ShieldUser,
  ShoppingBag,
  Ticket,
  ToolCase,
  Users,
  Utensils,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import TopbarIcons from "@/components/adminTopbar/TopbarIcons";
import { Input } from "@/components/ui/input";
import { useSubmissionStats } from "@/hooks/use-submission-stats";
import { useTranslation } from "@/hooks/use-translation";
import { TAdmin } from "@/types/admin.type";
import Image from "next/image";

interface IProps {
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  admin: TAdmin;
}

type TMenuItem = {
  name: string;
  path: string;
  badge?: number;
};

type TMenu = {
  id: string;
  title: string;
  icon: React.ReactNode;
  path?: string;
  badge?: number;
  items?: TMenuItem[];
};

const PRIMARY = "#DC3173";

function Badge({ count, className = "" }: { count?: number; className?: string }) {
  if (!count || count <= 0) return null;
  return (
    <span
      className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-semibold text-white flex items-center justify-center shrink-0 ${className}`}
      style={{ background: PRIMARY }}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

const menuBadge = (menu: TMenu): number =>
  menu.badge ?? menu.items?.reduce((sum, i) => sum + (i.badge ?? 0), 0) ?? 0;

export default function Sidebar({ open, setOpen, admin }: IProps) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [searchTerm, setSearchTerm] = useState("");
  const { stats } = useSubmissionStats();

  const MENU: TMenu[] = [
    {
      id: "dashboard",
      title: t("dashboard"),
      icon: <LayoutDashboard size={18} />,
      path: "/admin/dashboard",
    },
    {
      id: "agreements",
      title: t("agreements"),
      icon: <LayoutDashboard size={18} />,
      items: [
        { name: t("create_draft_agreement"), path: "/admin/agreements/create-draft" },
        { name: t("all_agreements"), path: "/admin/agreements/all" },
      ],
    },
    {
      id: "vendors",
      title: t("vendors"),
      icon: <Utensils size={18} />,
      items: [
        { name: t("add_vendor"), path: "/admin/add-vendor" },
        { name: t("all_vendors"), path: "/admin/all-vendors" },
        { name: t("active_vendors"), path: "/admin/active-vendors" },
        {
          name: t("pending_approvals"),
          path: "/admin/pending-approvals",
          badge: stats.vendor,
        },
        { name: t("suspended_vendors"), path: "/admin/suspended-vendors" },
        {
          name: t("vendor_branches"),
          path: "/admin/vendor-branch/all",
          badge: stats.subVendor,
        },
        { name: t("vendor_payouts"), path: "/admin/vendor-payouts" },
        { name: t("pos_charges"), path: "/admin/pos-charges" },
        {
          name: t("vendor_performance_analytics"),
          path: "/admin/vendor-performance",
        },
        { name: t("vendor_agreements"), path: "/admin/vendor-agreements" },
        { name: t("vendor_ranks"), path: "/admin/vendor-ranks" },
        { name: t("vendor_wallets"), path: "/admin/vendor-wallets" },
        { name: t("vendor_zones"), path: "/admin/vendor-zones" },
      ],
    },
    {
      id: "fleets",
      title: t("fleet_managers"),
      icon: <Users size={18} />,
      // Fleet has no dedicated "pending" page in the menu, so the badge
      // sits on the parent. Move it to an item once such a page exists.
      badge: stats.fleetManager,
      items: [
        { name: t("add_fleet_manager"), path: "/admin/add-fleet-manager" },
        { name: t("all_fleet_managers"), path: "/admin/all-fleet-managers" },
        { name: t("active_fleet_managers"), path: "/admin/active-fleet-managers" },
        {
          name: t("fleet_manager_payouts"),
          path: "/admin/fleet-manager-payouts",
        },
        {
          name: t("fleet_manager_wallet"),
          path: "/admin/fleet-manager-wallets",
        },
        {
          name: t("fleet_performance_analytics"),
          path: "/admin/fleet-performance",
        },
        {
          name: t("suspended_blocked_fleet_managers"),
          path: "/admin/blocked-fleet-managers",
        },
        { name: t("zones_and_coverage_areas"), path: "/admin/fleet-zones" },
      ],
    },
    {
      id: "customers",
      title: t("customers"),
      icon: <Users size={18} />,
      items: [
        { name: t("all_customers"), path: "/admin/all-customers" },
        { name: t("active_customers"), path: "/admin/active-customers" },
        { name: t("blocked_customers"), path: "/admin/blocked-customers" },
        { name: t("unverified_customers"), path: "/admin/unverified-customers" },
        { name: t("customer_spends"), path: "/admin/customer-spends" },
        { name: t("customer_feedback"), path: "/admin/customer-feedback" },
      ],
    },
    {
      id: "drivers",
      title: t("riders"),
      icon: <Bike size={18} />,
      items: [
        {
          name: t("add_rider"),
          path: "/admin/add-delivery-partner",
        },
        {
          name: t("all_riders"),
          path: "/admin/all-delivery-partners",
        },
        {
          name: t("active_riders"),
          path: "/admin/active-delivery-partners",
        },
        {
          name: t("pending_approvals"),
          path: "/admin/delivery-partner-onboarding-requests",
          badge: stats.deliveryPartner,
        },
        {
          name: t("suspended_riders"),
          path: "/admin/suspended-delivery-partners",
        },
        {
          name: t("rider_analytics"),
          path: "/admin/delivery-partner-analytics",
        },
        {
          name: t("rider_payouts"),
          path: "/admin/delivery-partner-payouts",
        },
        {
          name: t("rider_performance"),
          path: "/admin/delivery-partner-performance",
        },
        {
          name: t("rider_wallets"),
          path: "/admin/delivery-partner-wallets",
        },
        {
          name: t("live_rider_tracking"),
          path: "/admin/delivery-partner-live-tracking",
        },
      ],
    },
    {
      id: "business-categories",
      title: t("business_categories"),
      icon: <Grid size={18} />,
      items: [
        {
          name: t("add_business_categories"),
          path: "/admin/business-categories/add",
        },
        {
          name: t("all_business_categories"),
          path: "/admin/business-categories",
        },
      ],
    },
    {
      id: "sdr",
      title: t("sdr_management"),
      icon: <Grid size={18} />,
      items: [
        {
          name: t("create_sdr_deposit"),
          path: "/admin/sdr/create",
        },
        {
          name: t("all_sdr_deposits"),
          path: "/admin/sdr/all",
        },
        {
          name: t("effective_sdr"),
          path: "/admin/sdr/effective",
        },
      ],
    },
    {
      id: "cuisine",
      title: t("cuisine"),
      icon: <Grid size={18} />,
      items: [
        {
          name: t("create_cuisine"),
          path: "/admin/cuisine/create",
        },
        {
          name: t("all_cuisines"),
          path: "/admin/cuisine/all",
        },
      ],
    },
    {
      id: "orders",
      title: t("orders_management"),
      icon: <ShoppingBag size={18} />,
      items: [
        { name: t("all_orders"), path: "/admin/all-orders" },
        { name: t("scheduled_orders"), path: "/admin/scheduled-orders" },
        { name: t("cancelled_orders"), path: "/admin/cancelled-orders" },
        { name: t("rejected_orders"), path: "/admin/rejected-orders" },
        { name: t("refunded_orders"), path: "/admin/refunded-orders" },
        { name: t("delivered_orders"), path: "/admin/delivered-orders" },
        { name: t("pending_orders"), path: "/admin/pending-orders" },
        { name: t("preparing_orders"), path: "/admin/preparing-orders" },
        { name: t("on_the_way_orders"), path: "/admin/on-the-way-orders" },
        { name: t("delivery_exceptions"), path: "/admin/delivery-exceptions" },
        // The invoice APIs refuse a normal admin
        ...(admin?.role === "SUPER_ADMIN"
          ? [{ name: t("mi_title"), path: "/admin/missing-invoices" }]
          : []),
      ],
    },
    {
      id: "payments-earnings",
      title: t("payments_and_earnings"),
      icon: <BadgeEuro size={18} />,
      items: [
        { name: t("platform_earnings"), path: "/admin/platform-earnings" },
        { name: t("transaction_history"), path: "/admin/transaction-history" },
        {
          name: t("all_taxes"),
          path: "/admin/all-taxes",
        },
        { name: t("create_tax"), path: "/admin/create-tax" },
        { name: t("loyalty_points"), path: "/admin/loyalty-points" },
      ],
    },
    {
      id: "inventory-control",
      title: t("inventory_and_menu_control"),
      icon: <Package size={18} />,
      items: [
        { name: t("all_items"), path: "/admin/all-products" },
        { name: t("out_of_stock_alerts"), path: "/admin/out-of-stock-alerts" },
        { name: t("restricted_items"), path: "/admin/restricted-items" },
        { name: t("all_ingredients"), path: "/admin/all-ingredients" },
        { name: t("add_ingredient"), path: "/admin/add-ingredient" },
        { name: t("ingredient_orders"), path: "/admin/ingredient-orders" },
        { name: t("create_reward_product"), path: "/admin/reward/product/create" },
        { name: t("all_reward_products"), path: "/admin/reward/product/all" },
        { name: t("reward_claims"), path: "/admin/reward/claim" },
      ],
    },
    {
      id: "promotions-and-offers",
      title: t("promotions_and_coupons"),
      icon: <Ticket size={18} />,
      items: [
        { name: t("create_new_offer"), path: "/admin/create-new-offer" },
        { name: t("all_offers"), path: "/admin/all-offers" },
        { name: t("active_campaigns"), path: "/admin/active-campaigns" },
        { name: t("expired_offers"), path: "/admin/expired-offers" },
        {
          name: t("sponsorships"),
          path: "/admin/sponsorships",
        },
        { name: t("add_sponsorship"), path: "/admin/add-sponsorship" },
        { name: t("create_zone"), path: "/admin/zones/create" },
        { name: t("all_zones"), path: "/admin/zones" },
      ],
    },
    {
      id: "analytics-and-insights",
      title: t("analytics_and_insights"),
      icon: <ChartNoAxesCombined size={18} />,
      items: [
        { name: t("customer_insights"), path: "/admin/customer-insights" },
        { name: t("delivery_insights"), path: "/admin/delivery-insights" },
        { name: t("sales_analytics"), path: "/admin/sales-analytics" },
        { name: t("peak_hours_analytics"), path: "/admin/peak-hours-analysis" },
        { name: t("top_vendors"), path: "/admin/top-vendors" },
      ],
    },
    {
      id: "system-management",
      title: t("system_management"),
      icon: <ToolCase size={18} />,
      items: [
        {
          name: t("email_and_notification_settings"),
          path: "/admin/email-notification-settings",
        },
      ],
    },
    {
      id: "admin-management",
      title: t("admin_management"),
      icon: <ShieldUser size={18} />,
      // stats.admin: admin submissions. No pending-admin page in this menu yet,
      // so it is shown on the parent only.
      badge: stats.admin,
      items: [
        { name: t("all_admins"), path: "/admin/all-admins" },
        { name: t("activity_logs"), path: "/admin/activity-logs" },
        { name: t("login_history"), path: "/admin/login-history" },
        { name: t("create_permission"), path: "/admin/create-permission" },
        { name: t("all_permissions"), path: "/admin/permissions" },
        { name: t("assign_permissions"), path: "/admin/permissions/assign" },
        { name: t("revoke_permission"), path: "/admin/permissions/revoke" },
      ],
    },
    {
      id: "support-communication",
      title: t("support_communication"),
      icon: <MessageCircleMore size={18} />,
      items: [{ name: t("support_tickets"), path: "/admin/support-tickets" }],
    },
    {
      id: "reports",
      title: t("reports"),
      icon: <NotepadText size={18} />,
      items: [
        { name: t("customer_report"), path: "/admin/customer-report" },
        {
          name: t("delivery_partner_report"),
          path: "/admin/delivery-partner-report",
        },
        { name: t("fleet_manager_report"), path: "/admin/fleet-manager-report" },
        { name: t("order_report"), path: "/admin/order-report" },
        { name: t("sales_report"), path: "/admin/sales-report" },
        { name: t("vendor_report"), path: "/admin/vendor-report" },
      ],
    },
    {
      id: "settings",
      title: t("settings"),
      icon: <Settings size={18} />,
      items: [
        { name: t("global_settings"), path: "/admin/global-settings" },
        { name: t("rewards_settings"), path: "/admin/rewards-settings" },
        { name: t("payouts_settings"), path: "/admin/payout-settings" },
        { name: t("wa_title"), path: "/admin/whatsapp-alerts" },
      ],
    },
    {
      id: "sos",
      title: t("sos_emergency"),
      icon: <AlertCircle size={18} />,
      items: [{ name: t("all_sos"), path: "/admin/sos" }],
    },
  ];

  const filteredMenu =
    searchTerm.length > 0
      ? MENU.filter(
        (menu) =>
          menu.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          menu.items?.some((item) =>
            item.name.toLowerCase().includes(searchTerm.toLowerCase()),
          ),
      )
      : MENU;

  const currentMenuId = MENU.find((menu) =>
    menu.items?.some((item) => pathname.includes(item.path)),
  )?.id;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    ...(currentMenuId ? { [currentMenuId]: true } : {}),
  });

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "auto";
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile Top Bar. Fits from 320px, like the vendor panel's: the icons are
          compact and the word "DeliGo" is hidden below 400px, so the menu
          button is never pushed off the screen. */}
      <div className="md:hidden flex items-center justify-between gap-2 px-3 min-[400px]:px-4 py-3 bg-white shadow-md fixed top-0 left-0 w-full z-50">
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg bg-[#DC3173] overflow-hidden shadow-md">
            <Image
              src="/deligoLogo.png"
              alt="DeliGo Logo"
              width={36}
              height={36}
              className="object-cover"
              unoptimized
            />
          </div>
          <h1 className="hidden min-[400px]:block truncate font-bold text-xl text-[#DC3173]">DeliGo</h1>
        </div>
        <div className="flex items-center gap-1.5 min-[400px]:gap-2 sm:gap-3 shrink-0 relative z-1001">
          <TopbarIcons admin={admin} compact />
          <button aria-label="Menu" onClick={() => setMobileOpen(true)} className="relative shrink-0">
            <Menu size={24} className="text-gray-700" />
            {stats.total > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-semibold text-white flex items-center justify-center ring-2 ring-white"
                style={{ background: PRIMARY }}
              >
                {stats.total > 99 ? "99+" : stats.total}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: open ? "100%" : 80 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="h-screen bg-linear-to-b from-pink-50 via-white to-pink-100 shadow-xl hidden md:flex flex-col border-r border-pink-200 overflow-hidden relative w-full"
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-pink-200">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ rotate: open ? 0 : 360 }}
              transition={{ duration: 0.5 }}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-white font-bold shadow-lg overflow-hidden"
              style={{ background: PRIMARY }}
            >
              <Image
                src="/deligoLogo.png"
                alt="DeliGo Logo"
                width={40}
                height={40}
                className="object-cover"
                unoptimized
              />
            </motion.div>
            {open && (
              <motion.h1
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="font-bold text-xl text-[#DC3173] transition-opacity duration-300"
              >
                DeliGo Admin
              </motion.h1>
            )}
          </div>

          <button
            onClick={() => setOpen && setOpen(!open)}
            className="p-2 rounded-lg hover:bg-pink-100 transition-colors"
          >
            {open ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-2 overflow-y-auto no-scrollbar">
          <div className="mb-2">
            <Input
              placeholder="Search Menu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {filteredMenu.map((menu) => {
            const count = menuBadge(menu);
            return (
              <div key={menu.id} className="mb-1">
                {menu.path ? (
                  <Link
                    href={menu.path}
                    className={`flex items-center w-full justify-between p-2 rounded-lg transition-colors ${pathname === menu.path
                      ? "bg-linear-to-r from-pink-200 to-pink-100 text-pink-700 font-semibold"
                      : "hover:bg-pink-100"
                      } ${!open ? "justify-center" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-pink-600">{menu.icon}</div>
                      {open && (
                        <span className="font-medium text-gray-700">
                          {menu.title}
                        </span>
                      )}
                    </div>
                  </Link>
                ) : (
                  <>
                    <button
                      onClick={() => toggleExpand(menu.id)}
                      className={`flex items-center w-full justify-between p-2 rounded-lg hover:bg-pink-100 transition-colors  ${!open ? "justify-center" : ""}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-pink-600 relative">
                          {menu.icon}
                          {!open && count > 0 && (
                            <span
                              className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ring-2 ring-white"
                              style={{ background: PRIMARY }}
                            />
                          )}
                        </div>
                        {open && (
                          <span className="font-medium text-gray-700 text-left">
                            {menu.title}
                          </span>
                        )}
                      </div>
                      {menu.items && open && (
                        <div className="flex items-center gap-2">
                          <Badge count={count} />
                          <motion.div
                            animate={{ rotate: expanded[menu.id] ? 180 : 0 }}
                          >
                            <ChevronDown size={16} />
                          </motion.div>
                        </div>
                      )}
                    </button>

                    <AnimatePresence>
                      {expanded[menu.id] && open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="pl-9 mt-1 flex flex-col gap-1"
                        >
                          {menu.items?.map((sub) => (
                            <Link
                              key={sub.name + sub.path}
                              href={sub.path}
                              className={`flex items-center justify-between gap-2 text-sm px-2 py-1 rounded-md transition-all duration-300 ${pathname === sub.path
                                ? "bg-linear-to-r from-pink-200 to-pink-100 text-pink-700 font-semibold"
                                : "text-gray-600 hover:text-pink-600 hover:bg-pink-50"
                                }`}
                            >
                              <span>{sub.name}</span>
                              <Badge count={sub.badge} className="scale-90" />
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            );
          })}
        </nav>

        {open && (
          <div className="border-t border-pink-200 py-3 px-3 text-center text-xs text-gray-500">
            © 2026 <span style={{ color: PRIMARY }}>Admin</span> Dashboard
          </div>
        )}
      </motion.aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 md:hidden flex"
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-72 h-full p-4 shadow-xl overflow-y-auto no-scrollbar"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold" style={{ color: PRIMARY }}>
                  DeliGo Menu
                </h2>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="text-gray-600"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="mb-2">
                <Input
                  placeholder="Search Menu..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {filteredMenu.map((menu) => (
                <div key={menu.id} className="mb-2">
                  {menu.path ? (
                    <Link
                      href={menu.path}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 py-2 ${pathname === menu.path
                        ? "text-pink-700 font-semibold"
                        : "text-gray-800 hover:text-pink-600"
                        }`}
                    >
                      <div className="text-pink-600">{menu.icon}</div>
                      <span>{menu.title}</span>
                    </Link>
                  ) : (
                    <>
                      <button
                        onClick={() => toggleExpand(menu.id)}
                        className="flex items-center justify-between w-full py-2 text-gray-800 font-medium"
                      >
                        <div className="flex items-center gap-2">
                          <div className="text-pink-600">{menu.icon}</div>
                          <span>{menu.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge count={menuBadge(menu)} />
                          <ChevronDown
                            size={16}
                            className={`transition-transform ${expanded[menu.id] ? "rotate-180" : ""
                              }`}
                          />
                        </div>
                      </button>

                      <AnimatePresence>
                        {expanded[menu.id] && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="pl-8 mt-1 flex flex-col gap-1"
                          >
                            {menu.items?.map((sub) => (
                              <Link
                                key={sub.name + sub.path}
                                href={sub.path}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center justify-between gap-2 text-sm py-1 transition-all ${pathname === sub.path
                                  ? "text-pink-700 font-semibold"
                                  : "text-gray-600 hover:text-pink-600"
                                  }`}
                              >
                                <span>{sub.name}</span>
                                <Badge count={sub.badge} className="scale-90" />
                              </Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
