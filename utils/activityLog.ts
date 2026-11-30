import {
  ACTIVITY_ENTITIES, ACTIVITY_FIELDS, ACTIVITY_IDS, ACTIVITY_ROLES, ACTIVITY_TYPES, ACTIVITY_VALUES, activityLabel, type Lang,
} from "@/consts/activity-logs.const";
import type { IActivityLog, IActivityPerson } from "@/types/activity-logs.type";

type TFn = (key: string) => string;
type Obj = Record<string, unknown>;

const isObj = (value: unknown): value is Obj =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Every admin sees the same time, Portugal's, wherever they are. */
export const formatLogTime = (iso: string | undefined, lang: Lang) => {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return { date: "—", time: "", full: "—" };
  const locale = lang === "pt" ? "pt-PT" : "en-GB";
  const timeZone = "Europe/Lisbon";
  const day = date.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric", timeZone });
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone });
  return { date: day, time, full: `${day}, ${time}` };
};

export const formatEuro = (value: number, lang: Lang) =>
  `${value.toLocaleString(lang === "pt" ? "pt-PT" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export const personName = (person: unknown): string => {
  if (!isObj(person)) return "";
  const { name, userId } = person as IActivityPerson;
  return [name?.firstName, name?.lastName].map(text).filter(Boolean).join(" ") || text(userId);
};

/** "D-JV2X90P7" → "Delivery partner ID" */
export const idLabel = (id: string | undefined, lang: Lang): string => {
  const prefix = id?.match(/^([A-Z]+)-/)?.[1] ?? "";
  return Object.hasOwn(ACTIVITY_IDS, prefix) ? ACTIVITY_IDS[prefix][lang] : "ID";
};

/** "Order ID: ORD-…" for a code, anything else as it is. */
export const withIdLabel = (value: string, lang: Lang) =>
  /^[A-Z]+-[A-Z0-9-]{5,}$/.test(value) && idLabel(value, lang) !== "ID" ? `${idLabel(value, lang)}: ${value}` : value;

/** "Test Driver (Delivery partner ID: D-JV2X90P7)" */
export const personLabel = (person: unknown, lang: Lang, ids = true): string => {
  const name = personName(person);
  if (!ids) return name;
  const id = isObj(person) ? text(person.userId) : "";
  return id && id !== name ? `${name} (${idLabel(id, lang)}: ${id})` : withIdLabel(name, lang);
};

/** The admin page of a person, by the start of their ID. */
export const personHref = (userId?: string): string | undefined => {
  const prefix = userId?.split("-")[0] ?? "";
  const base = { D: "all-delivery-partners", FM: "agent", V: "vendor", C: "all-customers" }[prefix];
  return base ? `/admin/${base}/${userId}` : undefined;
};

const localized = (value: unknown, lang: Lang): string =>
  isObj(value) ? text(value[lang]) || text(value.en) || text(value.pt) : text(value);

/** What the log is about, by name where the API has one, never a database ID. */
/** `ids`: false for the list, where a name is enough. */
export const activitySubject = (log: IActivityLog, lang: Lang, ids = true): string => {
  const doc = log.entity?.document;
  if (doc) {
    if (isObj(doc.name) && ("firstName" in doc.name || "lastName" in doc.name)) return personLabel(doc, lang, ids);
    const name = text(doc.orderId) && log.entityType === "ORDER" ? text(doc.orderId)
      : text(doc.payoutId) || text(doc.ticketId) || text(doc.zoneName) || localized(doc.taxName, lang)
        || localized(doc.title, lang) || localized(doc.name, lang);
    if (name) return name;
    if (doc.last4) return `•••• ${doc.last4}`;
    if (doc.agreementType) {
      const party = log.target.match(/#([A-Z]+-\w+)/)?.[1];
      return `${activityLabel(ACTIVITY_VALUES, text(doc.agreementType), lang)} v${doc.versionNumber ?? "?"}${party ? ` · ${party}` : ""}`;
    }
  }
  const meta = log.metadata ?? {};
  if (meta.fileName) return text(meta.fileName);
  if (log.action === "COMMISSION_RATE_CREATED" && meta.platformPercent !== undefined) return `${meta.platformPercent}%`;
  if (typeof meta.depositAmount === "number") return formatEuro(meta.depositAmount, lang);
  if (log.entityType === "GLOBAL_SETTING") return activityLabel(ACTIVITY_ENTITIES, log.entityType, lang);
  if (Array.isArray(meta.productIds)) {
    const count = Number(meta.created ?? meta.deleted ?? meta.total ?? meta.productIds.length);
    return `${count} ${lang === "pt" ? (count === 1 ? "produto" : "produtos") : count === 1 ? "product" : "products"}`;
  }

  const target = log.target ?? "";
  const entity = activityLabel(ACTIVITY_ENTITIES, log.entityType, lang);
  // Nothing but a kind of record and its database ID.
  if (/^[A-Za-z ]*#?[0-9a-f]{24}$/.test(target)) return entity;
  if (log.entityType === "SDR_DEPOSIT") {
    const deposit = target.match(/([\d.]+) EUR/)?.[1];
    return deposit ? formatEuro(Number(deposit), lang) : entity;
  }
  if (log.entityType === "COMMISSION_RATE") return target.match(/[\d.]+%/)?.[0] ?? entity;

  const clean = target
    .replace(/\s*\([^()]*\b[0-9a-f]{24}\b[^()]*\)/g, "")
    .replace(/\s*#?\b[0-9a-f]{24}\b/g, "")
    .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, (iso) => formatLogTime(iso, lang).full)
    .replace(/\b(?:[A-Z]+(?:_[A-Z]+)+|DRAFT)\b/g, (code) => activityLabel(ACTIVITY_VALUES, code, lang))
    .replace(/^(User|Delivery Partner|Vendor|Fleet Manager|Order|Payout|Product|Admin|Zone|Support Ticket) #/, "")
    .trim();
  return clean || entity;
};

/** Who or what something moved from and to, for the actions that move it. */
export const activityFlow = (log: IActivityLog) => {
  const meta = log.metadata ?? {};
  switch (log.action) {
    case "DELIVERY_PARTNER_ASSIGNED_TO_FLEET_MANAGER":
      return { subject: "alog_rider", toLabel: "alog_assigned_manager", to: meta.fleetManager };
    case "DELIVERY_PARTNER_TRANSFERRED_TO_FLEET_MANAGER":
      return { subject: "alog_rider", fromLabel: "alog_previous_manager", from: meta.fromFleetManager, toLabel: "alog_new_manager", to: meta.toFleetManager };
    case "ORDER_MANUALLY_ASSIGNED":
      return { subject: "alog_order", toLabel: "alog_rider", to: meta.deliveryPartner };
    case "ORDER_PARTNER_REPLACED":
      return { subject: "alog_order", fromLabel: "alog_previous_rider", from: meta.previousDeliveryPartner, toLabel: "alog_new_rider", to: meta.newDeliveryPartner };
    case "ORDER_REASSIGNMENT_NEEDED":
      return { subject: "alog_order", fromLabel: "alog_previous_rider", from: meta.previousDeliveryPartner };
  }
};

export const activityReason = (log: IActivityLog) => {
  const meta = log.metadata ?? {};
  return text(meta.reason) || text(meta.remarks) || text(meta.note);
};

/** The short line under the subject: where it went, how much, or the status. */
export const activityDetail = (log: IActivityLog, t: TFn, lang: Lang, ids = true): string => {
  const meta = log.metadata ?? {};
  const flow = activityFlow(log);
  if (flow) {
    const unknown = t("alog_not_recorded");
    if (!flow.toLabel) return `${t(flow.fromLabel!)}: ${personLabel(flow.from, lang, ids) || unknown}`;
    if (!flow.fromLabel) return `→ ${personLabel(flow.to, lang, ids) || unknown}`;
    return `${personLabel(flow.from, lang, ids) || unknown} → ${personLabel(flow.to, lang, ids) || unknown}`;
  }
  const value = (code: unknown) => activityLabel(ACTIVITY_VALUES, text(code) || undefined, lang);
  // "myPhoto — Vendor #V-IN0AMES9": which document was deleted.
  if (log.action?.endsWith("_DOCUMENT_DELETED")) {
    const name = log.target?.split(" — ")[0]?.trim();
    if (name) return `${t("alog_document")}: ${activityLabel(ACTIVITY_FIELDS, name, lang)}`;
  }
  const amount = meta.amount ?? meta.totalAmount;
  if (typeof amount === "number") {
    return [formatEuro(amount, lang), personLabel(meta.deliveryPartner, lang, ids)].filter(Boolean).join(" · ");
  }
  if (meta.newStatus) return meta.previousStatus ? `${value(meta.previousStatus)} → ${value(meta.newStatus)}` : value(meta.newStatus);
  if (typeof meta.created === "number" || typeof meta.deleted === "number") {
    return ["created", "deleted", "failed", "skipped"]
      .filter((key) => typeof meta[key] === "number")
      .map((key) => `${activityLabel(ACTIVITY_FIELDS, key, lang)}: ${meta[key]}`)
      .concat(personLabel(meta.vendor ?? meta.targetVendor, lang, ids) || [])
      .join(" · ");
  }
  for (const key of ["isOperational", "isActive", "applicable"]) {
    if (typeof meta[key] === "boolean") return `${activityLabel(ACTIVITY_FIELDS, key, lang)}: ${t(meta[key] ? "yes" : "no")}`;
  }
  return personLabel(meta.vendor ?? meta.targetVendor ?? meta.deliveryPartner, lang, ids);
};

const FREE_TEXT = new Set(["reason", "remarks", "note", "title", "fileName", "code", "last4", "issueTags", "productIds"]);
const MONEY = new Set(["amount", "totalAmount", "depositAmount", "maxDiscountAmount"]);

const formatValue = (key: string, value: unknown, t: TFn, lang: Lang): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return t(value ? "yes" : "no");
  if (typeof value === "number") {
    return MONEY.has(key) ? formatEuro(value, lang)
      : value.toLocaleString(lang === "pt" ? "pt-PT" : "en-GB", { maximumFractionDigits: 2 });
  }
  if (typeof value === "string") {
    if (FREE_TEXT.has(key)) return value;
    if (/^\d{4}-\d\d-\d\dT/.test(value)) return formatLogTime(value, lang).full;
    if (key === "actorRole") return activityLabel(ACTIVITY_ROLES, value, lang);
    if (key === "fields" || key === "changedFields" || key === "docTitles") return activityLabel(ACTIVITY_FIELDS, value, lang);
    return /^[A-Z][A-Z\d]*(_[A-Z\d]+)*$/.test(value) && value !== "EUR" ? activityLabel(ACTIVITY_VALUES, value, lang) : value;
  }
  if (Array.isArray(value)) {
    return value.filter((item) => item !== null).map((item) => formatValue(key, item, t, lang)).join(", ") || "—";
  }
  if (isObj(value)) {
    if (value.agreementType) return `${formatValue("agreementType", value.agreementType, t, lang)} v${value.versionNumber ?? "?"}`;
    if (value.userId) return personLabel(value, lang);
    if ("from" in value || "to" in value) return `${formatValue(key, value.from, t, lang)} → ${formatValue(key, value.to, t, lang)}`;
    if (value.name || value.title) return localized(value.name ?? value.title, lang) || "—";
    return Object.entries(value)
      .filter(([k, v]) => !k.startsWith("_") && !/^[0-9a-f]{24}$/.test(String(v)))
      .map(([k, v]) => `${activityLabel(ACTIVITY_FIELDS, k, lang)}: ${formatValue(k, v, t, lang)}`)
      .join(" · ") || "—";
  }
  return String(value);
};

/** The metadata as label and text, without what the page already shows. */
export const activityRows = (log: IActivityLog, t: TFn, lang: Lang) => {
  const meta = log.metadata ?? {};
  const flow = activityFlow(log);
  return Object.entries(meta)
    .filter(([key, value]) => {
      // "fleetManagerId" next to "fleetManager": the second has the name.
      if (key.endsWith("Id") && isObj(meta[key.slice(0, -2)])) return false;
      if (flow && (value === flow.from || value === flow.to)) return false;
      if (key === "reason" || key === "remarks" || key === "note") return text(value) !== activityReason(log);
      if (Array.isArray(value) && !value.some((item) => item !== null)) return false;
      // Database IDs of products that are listed by name.
      if (key === "productIds" && Array.isArray(meta.products) && meta.products.some((item) => item !== null)) return false;
      return true;
    })
    .map(([key, value]) => ({
      key,
      label: activityLabel(ACTIVITY_FIELDS, key, lang),
      value: formatValue(key, value, t, lang),
      href: isObj(value) && !value.isDeleted ? personHref(text(value.userId)) : undefined,
    }));
};

/** The record as it is today: it may have changed since the log was written. */
export const activityRecordRows = (log: IActivityLog, t: TFn, lang: Lang) =>
  Object.entries(log.entity?.document ?? {})
    .filter(([key]) => key !== "_id")
    .map(([key, value]) => ({
      key,
      label: activityLabel(ACTIVITY_FIELDS, key, lang),
      value: key === "name" && isObj(value) && "firstName" in value ? personName({ name: value }) || "—" : formatValue(key, value, t, lang),
    }));

const DATABASE_ID = /^[0-9a-f]{24}$/;

/** Whose each database ID is, from the names found anywhere in the log. */
const idOwners = (log: IActivityLog, lang: Lang) => {
  const owners = new Map<string, string>();
  const visit = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!isObj(value)) return;
    const name = isObj(value.name) && "firstName" in value.name ? personName(value)
      : localized(value.name ?? value.title ?? value.zoneName ?? value.taxName, lang)
        || text(value.payoutId) || text(value.ticketId) || (DATABASE_ID.test(text(value.orderId)) ? "" : text(value.orderId));
    if (text(value._id) && name) owners.set(text(value._id), name);
    Object.values(value).forEach(visit);
  };
  visit(log.metadata);
  visit(log.entity);
  if (log.entityId && !owners.has(log.entityId)) owners.set(log.entityId, activitySubject(log, lang));
  owners.set(log.authUserId, log.userName);
  if (log.actor?.profileId) owners.set(log.actor.profileId, log.userName);
  return owners;
};

export interface IActivityField {
  path: string;
  label: string;
  value: string;
  owner?: string;
  isId: boolean;
}

/** Every field the API sent, so one the backend adds later is shown as well. */
export const activityFields = (log: IActivityLog, t: TFn, lang: Lang) => {
  const owners = idOwners(log, lang);
  const groups: Record<"log" | "actor" | "entity" | "metadata", IActivityField[]> = { log: [], actor: [], entity: [], metadata: [] };

  const show = (key: string, value: unknown): string => {
    if (value === null || value === undefined || value === "") return t("alog_not_recorded");
    if (typeof value !== "string") return formatValue(key, value, t, lang);
    if (/^\d{4}-\d\d-\d\dT/.test(value)) {
      const ms = value.match(/\.(\d{3})Z$/)?.[1];
      return `${formatLogTime(value, lang).full}${ms ? `.${ms}` : ""}`;
    }
    if (key === "role" || key === "actorRole") return activityLabel(ACTIVITY_ROLES, value, lang);
    if (key === "entityType") return activityLabel(ACTIVITY_ENTITIES, value, lang);
    if (key === "type") return activityLabel(Object.hasOwn(ACTIVITY_TYPES, value) ? ACTIVITY_TYPES : ACTIVITY_ENTITIES, value, lang);
    if (key === "profileModel" || key === "partyModel") return activityLabel(ACTIVITY_VALUES, value, lang);
    // Codes and names as they are.
    if (["action", "sku", "firstName", "lastName", "en", "pt", "name", "userName", "target", "taxName", "zoneName", "cardHolderName"].includes(key)) return value;
    return formatValue(key, value, t, lang);
  };

  const add = (group: keyof typeof groups, key: string, value: unknown, trail: string[], path: string) => {
    if (Array.isArray(value)) {
      if (value.length === 0) {
        groups[group].push({ path, label: [...trail, activityLabel(ACTIVITY_FIELDS, key, lang)].join(" › "), value: t("alog_none"), isId: false });
      }
      value.forEach((item, index) => {
        const label = `${activityLabel(ACTIVITY_FIELDS, key, lang)}${value.length > 1 ? ` ${index + 1}` : ""}`;
        if (isObj(item)) Object.entries(item).forEach(([k, v]) => add(group, k, v, [...trail, label], `${path}.${index}.${k}`));
        else {
          const plain = show(key, item);
          groups[group].push({ path: `${path}.${index}`, label: [...trail, label].join(" › "), value: plain, owner: owners.get(plain), isId: DATABASE_ID.test(plain) });
        }
      });
      return;
    }
    const label = activityLabel(ACTIVITY_FIELDS, key, lang);
    if (isObj(value)) {
      if (Object.keys(value).length === 0) groups[group].push({ path, label: [...trail, label].join(" › "), value: t("alog_none"), isId: false });
      Object.entries(value).forEach(([k, v]) => add(group, k, v, [...trail, label], `${path}.${k}`));
      return;
    }
    const shown = show(key, value);
    const isId = DATABASE_ID.test(shown) || (typeof value === "string" && idLabel(value, lang) !== "ID" && /^[A-Z]+-[A-Z0-9-]{5,}$/.test(value));
    const named = isId && !DATABASE_ID.test(shown) && key === "userId" ? idLabel(shown, lang) : label;
    groups[group].push({ path, label: [...trail, named].join(" › "), value: shown, owner: owners.get(shown), isId });
  };

  Object.entries(log).forEach(([key, value]) => {
    const group = key === "actor" || key === "entity" || key === "metadata" ? key : "log";
    if (group === "log") {
      // The log's own ID, so it can't be taken for another one.
      add("log", key, value, [], key);
      if (key === "_id") groups.log[groups.log.length - 1].label = t("alog_log_id");
    } else if (isObj(value)) {
      Object.entries(value).forEach(([k, v]) => add(group, k, v, [], `${key}.${k}`));
    } else {
      groups[group].push({ path: key, label: activityLabel(ACTIVITY_FIELDS, key, lang), value: show(key, value), isId: false });
    }
  });
  return groups;
};
