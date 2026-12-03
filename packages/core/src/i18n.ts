export type LocaleCode =
  | "en-US"
  | "en-GB"
  | "fr-FR"
  | "de-DE"
  | "ja-JP"
  | "en-IN"
  | "ar-AE";

export type CurrencyCode = "USD" | "GBP" | "EUR" | "JPY" | "INR" | "AED";

export interface RegionConfig {
  locale: LocaleCode;
  label: string;
  country: string;
  currency: CurrencyCode;
  fxFromUsd: number;
  taxRate: number;
  dutyRate: number;
  taxLabel: string;
  defaultHub: string;
  dir: "ltr" | "rtl";
  recommendedPayment: "stripe_card" | "paypal" | "razorpay_upi" | "klarna";
}

export const REGIONS: Record<LocaleCode, RegionConfig> = {
  "en-US": {
    locale: "en-US",
    label: "English (US)",
    country: "United States",
    currency: "USD",
    fxFromUsd: 1,
    taxRate: 0.0825,
    dutyRate: 0,
    taxLabel: "Est. State Tax",
    defaultHub: "US-East",
    dir: "ltr",
    recommendedPayment: "stripe_card",
  },
  "en-GB": {
    locale: "en-GB",
    label: "English (UK)",
    country: "United Kingdom",
    currency: "GBP",
    fxFromUsd: 0.79,
    taxRate: 0.2,
    dutyRate: 0.04,
    taxLabel: "UK VAT (20%)",
    defaultHub: "EU-Central",
    dir: "ltr",
    recommendedPayment: "stripe_card",
  },
  "fr-FR": {
    locale: "fr-FR",
    label: "Français (FR)",
    country: "France",
    currency: "EUR",
    fxFromUsd: 0.92,
    taxRate: 0.2,
    dutyRate: 0.035,
    taxLabel: "TVA (20%)",
    defaultHub: "EU-Central",
    dir: "ltr",
    recommendedPayment: "klarna",
  },
  "de-DE": {
    locale: "de-DE",
    label: "Deutsch (DE)",
    country: "Germany",
    currency: "EUR",
    fxFromUsd: 0.92,
    taxRate: 0.19,
    dutyRate: 0.035,
    taxLabel: "MwSt (19%)",
    defaultHub: "EU-Central",
    dir: "ltr",
    recommendedPayment: "klarna",
  },
  "ja-JP": {
    locale: "ja-JP",
    label: "日本語 (JP)",
    country: "Japan",
    currency: "JPY",
    fxFromUsd: 152,
    taxRate: 0.1,
    dutyRate: 0.02,
    taxLabel: "Consumption Tax (10%)",
    defaultHub: "APAC-SG",
    dir: "ltr",
    recommendedPayment: "stripe_card",
  },
  "en-IN": {
    locale: "en-IN",
    label: "English (IN)",
    country: "India",
    currency: "INR",
    fxFromUsd: 84.5,
    taxRate: 0.18,
    dutyRate: 0.12,
    taxLabel: "GST (18%)",
    defaultHub: "IN-MUM",
    dir: "ltr",
    recommendedPayment: "razorpay_upi",
  },
  "ar-AE": {
    locale: "ar-AE",
    label: "العربية (AE)",
    country: "United Arab Emirates",
    currency: "AED",
    fxFromUsd: 3.67,
    taxRate: 0.05,
    dutyRate: 0.05,
    taxLabel: "UAE VAT (5%)",
    defaultHub: "EU-Central",
    dir: "rtl",
    recommendedPayment: "stripe_card",
  },
};

export interface LocalizedStrings {
  navCatalog: string;
  navAccount: string;
  navAdmin: string;
  navBag: string;
  heroHeading: string;
  heroLead: string;
  exploreCatalog: string;
  addToBag: string;
  configureIn3d: string;
  dutiesIncluded: string;
}

const DICTIONARY: Record<LocaleCode, LocalizedStrings> = {
  "en-US": {
    navCatalog: "Catalog",
    navAccount: "Customer Portal",
    navAdmin: "Admin Console",
    navBag: "Bag",
    heroHeading: "Precision objects inspected in live 3D before they cross a border.",
    heroLead:
      "Rotate every surface, swap anodized and mineral finishes in real time, and ship worldwide with calculated duties, taxes, and carrier tracking.",
    exploreCatalog: "Browse catalog",
    addToBag: "Add to bag",
    configureIn3d: "Inspect 3D model",
    dutiesIncluded: "Calculated duties and local taxes at checkout",
  },
  "en-GB": {
    navCatalog: "Catalog",
    navAccount: "Customer Portal",
    navAdmin: "Admin Console",
    navBag: "Bag",
    heroHeading: "Precision objects inspected in live 3D before they cross a border.",
    heroLead:
      "Rotate every surface, swap finishes in real time, and deliver across the UK and worldwide with UK VAT and customs cleared upfront.",
    exploreCatalog: "Browse catalog",
    addToBag: "Add to bag",
    configureIn3d: "Inspect 3D model",
    dutiesIncluded: "UK VAT and import duty calculated at checkout",
  },
  "fr-FR": {
    navCatalog: "Catalogue",
    navAccount: "Portail client",
    navAdmin: "Console admin",
    navBag: "Panier",
    heroHeading: "Des objets de précision inspectés en 3D temps réel avant expédition.",
    heroLead:
      "Faites pivoter chaque matériau, changez les finitions en direct et commandez dans le monde entier avec TVA et droits calculés.",
    exploreCatalog: "Parcourir le catalogue",
    addToBag: "Ajouter au panier",
    configureIn3d: "Inspecter en 3D",
    dutiesIncluded: "TVA et droits estimés au paiement",
  },
  "de-DE": {
    navCatalog: "Katalog",
    navAccount: "Kundenportal",
    navAdmin: "Admin-Konsole",
    navBag: "Warenkorb",
    heroHeading: "Präzisionsobjekte vor dem weltweiten Versand live in 3D prüfen.",
    heroLead:
      "Drehen Sie jedes Detail, wechseln Sie Materialien in Echtzeit und bestellen Sie weltweit mit berechneter MwSt. und Zollabgaben.",
    exploreCatalog: "Katalog ansehen",
    addToBag: "In den Warenkorb",
    configureIn3d: "3D-Modell prüfen",
    dutiesIncluded: "MwSt. und Zollabgaben an der Kasse berechnet",
  },
  "ja-JP": {
    navCatalog: "カタログ",
    navAccount: "顧客ポータル",
    navAdmin: "管理コンソール",
    navBag: "バッグ",
    heroHeading: "国境を越える前に、精密プロダクトをライブ3Dで隅々まで確認。",
    heroLead:
      "表面の質感をリアルタイムに切り替え、関税・消費税・国際配送費を明示したまま世界中へお届けします。",
    exploreCatalog: "カタログを見る",
    addToBag: "バッグに追加",
    configureIn3d: "3Dモデルを見る",
    dutiesIncluded: "チェックアウト時に関税と消費税を計算",
  },
  "en-IN": {
    navCatalog: "Catalog",
    navAccount: "Customer Portal",
    navAdmin: "Admin Console",
    navBag: "Bag",
    heroHeading: "Precision objects inspected in live 3D before they cross a border.",
    heroLead:
      "Rotate every surface, switch finishes in real time, and pay seamlessly with UPI, RuPay, cards, and transparent GST and customs calculation.",
    exploreCatalog: "Browse catalog",
    addToBag: "Add to bag",
    configureIn3d: "Inspect 3D model",
    dutiesIncluded: "GST and import duties calculated at checkout",
  },
  "ar-AE": {
    navCatalog: "الكتالوج",
    navAccount: "بوابة العملاء",
    navAdmin: "لوحة الإدارة",
    navBag: "الحقيبة",
    heroHeading: "استكشف المنتجات بدقة ثلاثية الأبعاد مباشرة قبل الشحن العالمي.",
    heroLead:
      "قم بتدوير الخامات وتبديل التشطيبات فورياً مع احتساب الضرائب والرسوم الجمركية والشحن الدولي بشفافية.",
    exploreCatalog: "تصفح الكتالوج",
    addToBag: "أضف إلى الحقيبة",
    configureIn3d: "معاينة ثلاثية الأبعاد",
    dutiesIncluded: "يتم احتساب الضريبة والرسوم عند الدفع",
  },
};

export function getRegion(locale?: string | null): RegionConfig {
  if (locale && locale in REGIONS) {
    return REGIONS[locale as LocaleCode];
  }
  return REGIONS["en-US"];
}

export function getStrings(locale: LocaleCode): LocalizedStrings {
  return DICTIONARY[locale] ?? DICTIONARY["en-US"];
}

export function convertUsdCentsToMajor(usdCents: number, region: RegionConfig): number {
  const raw = (usdCents / 100) * region.fxFromUsd;
  if (region.currency === "JPY") {
    return Math.round(raw / 10) * 10;
  }
  if (region.currency === "INR") {
    return Math.round(raw);
  }
  return Math.round(raw * 100) / 100;
}

export function formatMoney(amountMajor: number, region: RegionConfig): string {
  const maximumFractionDigits = region.currency === "JPY" || region.currency === "INR" ? 0 : 2;
  return new Intl.NumberFormat(region.locale, {
    style: "currency",
    currency: region.currency,
    maximumFractionDigits,
  }).format(amountMajor);
}

export function formatFromUsdCents(usdCents: number, region: RegionConfig): string {
  return formatMoney(convertUsdCentsToMajor(usdCents, region), region);
}
