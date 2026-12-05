import crypto from "node:crypto";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import type { PrismaClient } from "../../../generated/client";

function parseServiceAccount() {
  const jsonRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (jsonRaw) {
    return JSON.parse(jsonRaw) as {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
  }
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }
  return null;
}

export function isFirebaseConfigured(): boolean {
  return Boolean(
    parseServiceAccount() || process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim(),
  );
}

const globalForFirestore = globalThis as unknown as {
  zkartFirestore: Firestore | undefined;
};

function getFirestoreDb(): Firestore {
  if (globalForFirestore.zkartFirestore) {
    return globalForFirestore.zkartFirestore;
  }

  const sa = parseServiceAccount();
  const app =
    getApps()[0] ??
    initializeApp(
      sa
        ? {
            credential: cert({
              projectId: sa.project_id,
              clientEmail: sa.client_email,
              privateKey: sa.private_key,
            }),
          }
        : {
            credential: applicationDefault(),
            projectId:
              process.env.FIREBASE_PROJECT_ID?.trim() || "zkarts-in-store",
          },
    );

  const db = getFirestore(app);
  globalForFirestore.zkartFirestore = db;
  return db;
}

type DocRecord = Record<string, unknown>;
type WhereClause = Record<string, unknown>;
type OrderSpec =
  | Record<string, "asc" | "desc">
  | Array<Record<string, "asc" | "desc">>;

function normalizeFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  if (Array.isArray(value)) {
    return value.map(normalizeFirestoreValue);
  }
  if (typeof value === "object" && !(value instanceof Date)) {
    const out: DocRecord = {};
    for (const [k, v] of Object.entries(value as DocRecord)) {
      out[k] = normalizeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

function hydrateDoc<T extends DocRecord>(id: string, data: DocRecord): T {
  const normalized = normalizeFirestoreValue(data) as DocRecord;
  return { ...normalized, id } as unknown as T;
}

function applySelect<T extends DocRecord>(
  doc: T,
  select?: Record<string, boolean>,
): T {
  if (!select) return doc;
  const picked: DocRecord = {};
  for (const [k, enabled] of Object.entries(select)) {
    if (enabled) picked[k] = doc[k];
  }
  return picked as unknown as T;
}

function matchesFieldCondition(docVal: unknown, cond: unknown): boolean {
  if (cond === undefined) return true;
  if (
    cond !== null &&
    typeof cond === "object" &&
    !(cond instanceof Date) &&
    !Array.isArray(cond)
  ) {
    const op = cond as Record<string, unknown>;
    if ("in" in op && Array.isArray(op.in)) {
      return op.in.includes(docVal);
    }
    if ("not" in op) {
      return docVal !== op.not;
    }
  }
  return docVal === cond;
}

function matchesWhere(doc: DocRecord, where?: WhereClause): boolean {
  if (!where) return true;
  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;
    if (key === "OR" && Array.isArray(val)) {
      if (!val.some((branch) => matchesWhere(doc, branch as WhereClause))) {
        return false;
      }
      continue;
    }
    if (key === "AND" && Array.isArray(val)) {
      if (!val.every((branch) => matchesWhere(doc, branch as WhereClause))) {
        return false;
      }
      continue;
    }
    if (!matchesFieldCondition(doc[key], val)) {
      return false;
    }
  }
  return true;
}

function compareValues(a: unknown, b: unknown, dir: "asc" | "desc"): number {
  const norm = (v: unknown): number | string => {
    if (v instanceof Date) return v.getTime();
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "number") return v;
    if (typeof v === "string") return v;
    return "";
  };
  const va = norm(a);
  const vb = norm(b);
  if (va === vb) return 0;
  const cmp = va < vb ? -1 : 1;
  return dir === "desc" ? -cmp : cmp;
}

function sortDocs<T extends DocRecord>(docs: T[], orderBy?: OrderSpec): T[] {
  if (!orderBy) return docs;
  const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...docs].sort((left, right) => {
    for (const spec of specs) {
      for (const [field, dir] of Object.entries(spec)) {
        const res = compareValues(left[field], right[field], dir);
        if (res !== 0) return res;
      }
    }
    return 0;
  });
}

function createCollectionModel(
  collectionName: string,
  defaultsFn: (data: DocRecord) => DocRecord,
) {
  const col = () => getFirestoreDb().collection(collectionName);

  const fetchAll = async (): Promise<DocRecord[]> => {
    const snap = await col().get();
    return snap.docs.map((d) => hydrateDoc(d.id, d.data()));
  };

  return {
    async findUnique(args: {
      where: WhereClause;
      select?: Record<string, boolean>;
    }) {
      if (
        typeof args.where.id === "string" &&
        Object.keys(args.where).length === 1
      ) {
        const snap = await col().doc(args.where.id).get();
        if (!snap.exists) return null;
        return applySelect(hydrateDoc(snap.id, snap.data() ?? {}), args.select);
      }
      const all = await fetchAll();
      const found = all.find((doc) => matchesWhere(doc, args.where)) ?? null;
      return found ? applySelect(found, args.select) : null;
    },

    async findMany(args?: {
      where?: WhereClause;
      orderBy?: OrderSpec;
      take?: number;
      select?: Record<string, boolean>;
    }) {
      const all = await fetchAll();
      const filtered = args?.where
        ? all.filter((doc) => matchesWhere(doc, args.where))
        : all;
      const sorted = sortDocs(filtered, args?.orderBy);
      const sliced =
        typeof args?.take === "number" ? sorted.slice(0, args.take) : sorted;
      return args?.select
        ? sliced.map((doc) => applySelect(doc, args.select))
        : sliced;
    },

    async count(args?: { where?: WhereClause }) {
      const all = await fetchAll();
      if (!args?.where) return all.length;
      return all.filter((doc) => matchesWhere(doc, args.where)).length;
    },

    async create(args: { data: DocRecord }) {
      const record = defaultsFn(args.data);
      const id =
        typeof record.id === "string" && record.id
          ? record.id
          : crypto.randomUUID();
      record.id = id;
      await col().doc(id).set(record);
      return record;
    },

    async createMany(args: { data: DocRecord[] }) {
      if (args.data.length === 0) return { count: 0 };
      const db = getFirestoreDb();
      const batch = db.batch();
      for (const item of args.data) {
        const record = defaultsFn(item);
        const id =
          typeof record.id === "string" && record.id
            ? record.id
            : crypto.randomUUID();
        record.id = id;
        batch.set(col().doc(id), record);
      }
      await batch.commit();
      return { count: args.data.length };
    },

    async update(args: { where: WhereClause; data: DocRecord }) {
      const target = await this.findUnique({ where: args.where });
      if (!target) {
        throw new Error(`Document not found in ${collectionName}`);
      }
      const next: DocRecord = {
        ...target,
        ...args.data,
        id: target.id as string,
        updatedAt: new Date(),
      };
      await col().doc(target.id as string).set(next, { merge: true });
      return next;
    },

    async updateMany(args: { where?: WhereClause; data: DocRecord }) {
      const all = await fetchAll();
      const matches = args.where
        ? all.filter((doc) => matchesWhere(doc, args.where))
        : all;
      if (matches.length === 0) return { count: 0 };
      const db = getFirestoreDb();
      const batch = db.batch();
      for (const doc of matches) {
        batch.set(
          col().doc(doc.id as string),
          { ...args.data, updatedAt: new Date() },
          { merge: true },
        );
      }
      await batch.commit();
      return { count: matches.length };
    },

    async upsert(args: {
      where: WhereClause;
      update: DocRecord;
      create: DocRecord;
    }) {
      const existing = await this.findUnique({ where: args.where });
      if (existing) {
        return this.update({
          where: { id: existing.id },
          data: args.update,
        });
      }
      return this.create({ data: args.create });
    },

    async delete(args: { where: WhereClause }) {
      const existing = await this.findUnique({ where: args.where });
      if (!existing) {
        throw new Error(`Document not found in ${collectionName}`);
      }
      await col().doc(existing.id as string).delete();
      return existing;
    },

    async deleteMany(args?: { where?: WhereClause }) {
      const all = await fetchAll();
      const matches = args?.where
        ? all.filter((doc) => matchesWhere(doc, args.where))
        : all;
      if (matches.length === 0) return { count: 0 };
      const db = getFirestoreDb();
      const batch = db.batch();
      for (const doc of matches) {
        batch.delete(col().doc(doc.id as string));
      }
      await batch.commit();
      return { count: matches.length };
    },
  };
}

export function createFirestorePrismaClient(): PrismaClient {
  const now = () => new Date();

  const client = {
    user: createCollectionModel("users", (d) => ({
      clerkUserId: null,
      avatarUrl: null,
      passwordHash: null,
      role: "customer",
      preferredLocale: "en-US",
      preferredCurrency: "USD",
      loyaltyPoints: 0,
      phone: "",
      company: "",
      crmStage: "active",
      crmOwner: "Elena Vance",
      crmTags: "",
      crmNotes: "",
      lastContactAt: null,
      addressesJson: "[]",
      paymentMethodsJson: "[]",
      createdAt: now(),
      updatedAt: now(),
      ...d,
    })),
    product: createCollectionModel("products", (d) => ({
      audience: "unisex",
      collectionTag: "studio-core",
      isNewArrival: false,
      compareAtUsdCents: null,
      imagesJson: "[]",
      tagsJson: "[]",
      rating: 4.8,
      reviewCount: 0,
      isFeatured: false,
      has3D: true,
      hasAR: true,
      isArchived: false,
      createdAt: now(),
      updatedAt: now(),
      ...d,
    })),
    category: createCollectionModel("categories", (d) => ({
      description: "",
      imageUrl: "",
      sortOrder: 0,
      isActive: true,
      createdAt: now(),
      updatedAt: now(),
      ...d,
    })),
    storeMenuItem: createCollectionModel("storeMenuItems", (d) => ({
      sortOrder: 0,
      isVisible: true,
      openInNewTab: false,
      createdAt: now(),
      updatedAt: now(),
      ...d,
    })),
    paymentGatewayConfig: createCollectionModel("paymentGatewayConfigs", (d) => ({
      id: "razorpay",
      enabled: true,
      mode: "test",
      keyId: "",
      keySecret: "",
      webhookSecret: "",
      merchantName: "Zkart",
      themeColor: "#2563eb",
      enableCard: true,
      enableUpi: true,
      enableCod: true,
      updatedAt: now(),
      ...d,
    })),
    order: createCollectionModel("orders", (d) => ({
      status: "paid",
      createdAt: now(),
      updatedAt: now(),
      ...d,
    })),
    ledgerEntry: createCollectionModel("ledgerEntries", (d) => ({
      createdAt: now(),
      ...d,
    })),
    returnRequest: createCollectionModel("returnRequests", (d) => ({
      status: "approved",
      createdAt: now(),
      updatedAt: now(),
      ...d,
    })),
    webhookEvent: createCollectionModel("webhookEvents", (d) => ({
      status: "processed",
      createdAt: now(),
      ...d,
    })),
    auditLog: createCollectionModel("auditLogs", (d) => ({
      createdAt: now(),
      ...d,
    })),
    customerTelemetry: createCollectionModel("customerTelemetry", (d) => ({
      scrollDepth: 0,
      dwellSeconds: 0,
      locale: "en-US",
      currency: "USD",
      deviceType: "desktop",
      metadataJson: "{}",
      createdAt: now(),
      ...d,
    })),
  };

  return client as unknown as PrismaClient;
}
