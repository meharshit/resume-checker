/** Country + currency packs for salary positioning.
 * Bands are researched guidance (not live API scrapes). UI links out to
 * Glassdoor, Levels.fyi, AmbitionBox, and Write the Docs for verification.
 */

export type CurrencyCode = "USD" | "EUR" | "GBP" | "INR" | "CAD" | "AUD" | "SGD";

export type CountryCode =
  | "US"
  | "IN"
  | "GB"
  | "DE"
  | "NL"
  | "IE"
  | "CA"
  | "AU"
  | "SG"
  | "REMOTE";

export type CurrencyOption = {
  code: CurrencyCode;
  label: string;
  symbol: string;
};

export type MarketSource = {
  label: string;
  url: string;
};

export type CountryOption = {
  code: CountryCode;
  label: string;
  defaultCurrency: CurrencyCode;
  /** Senior TW cash bands in local currency (annual). Guidance only. */
  seniorCashHint: { low: number; mid: number; high: number };
  marketNote: string;
  equityNorm: string;
  /** Short provenance shown near the chart. */
  bandBasis: string;
  sources: MarketSource[];
};

export const CURRENCIES: CurrencyOption[] = [
  { code: "USD", label: "US dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British pound", symbol: "£" },
  { code: "INR", label: "Indian rupee", symbol: "₹" },
  { code: "CAD", label: "Canadian dollar", symbol: "C$" },
  { code: "AUD", label: "Australian dollar", symbol: "A$" },
  { code: "SGD", label: "Singapore dollar", symbol: "S$" },
];

const WTD_2024 = {
  label: "Write the Docs Salary Survey 2024",
  url: "https://www.writethedocs.org/surveys/salary-survey/2024/",
};

export const COUNTRIES: CountryOption[] = [
  {
    code: "US",
    label: "United States",
    defaultCurrency: "USD",
    seniorCashHint: { low: 110000, mid: 140000, high: 185000 },
    marketNote:
      "US tech writing offers often split base + RSUs/bonus. Compare total compensation, not base alone.",
    equityNorm: "RSUs or bonus are common at mid-size and big tech.",
    bandBasis:
      "Senior cash guide from Levels.fyi / Glassdoor senior ranges, cross-checked with Write the Docs 2024 US medians.",
    sources: [
      {
        label: "Levels.fyi · Technical Writer",
        url: "https://www.levels.fyi/t/technical-writer/locations/united-states",
      },
      {
        label: "Glassdoor · Senior Technical Writer",
        url: "https://www.glassdoor.com/Salaries/senior-technical-writer-salary-SRCH_KO0,23.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "IN",
    label: "India",
    defaultCurrency: "INR",
    seniorCashHint: { low: 1200000, mid: 2200000, high: 4000000 },
    marketNote:
      "India CTC varies hard by city and product vs services. Product companies and MNCs sit higher than services shops.",
    equityNorm: "Ask about variable pay and ESOP clarity, not only CTC.",
    bandBasis:
      "Senior CTC guide from AmbitionBox / Glassdoor India reports and Write the Docs 2024 India USD medians converted to INR.",
    sources: [
      {
        label: "AmbitionBox · Technical Writer",
        url: "https://www.ambitionbox.com/profile/technical-writer-salary",
      },
      {
        label: "Glassdoor India · Technical Writer",
        url: "https://www.glassdoor.co.in/Salaries/india-technical-writer-salary-SRCH_IL.0,5_IN115_KO6,23.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "GB",
    label: "United Kingdom",
    defaultCurrency: "GBP",
    seniorCashHint: { low: 50000, mid: 65000, high: 90000 },
    marketNote:
      "UK offers are usually base-heavy. London premiums exist; equity is less standard outside US-style tech.",
    equityNorm: "Stock is uneven; push on base, bonus, and remote allowance.",
    bandBasis:
      "UK cash guide from IT Jobs Watch / PayScale listings and Write the Docs 2024 UK medians.",
    sources: [
      {
        label: "IT Jobs Watch · Technical Writer",
        url: "https://www.itjobswatch.co.uk/jobs/uk/technical%20writer.do",
      },
      {
        label: "Glassdoor · Technical Writer UK",
        url: "https://www.glassdoor.co.uk/Salaries/technical-writer-salary-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "DE",
    label: "Germany",
    defaultCurrency: "EUR",
    seniorCashHint: { low: 60000, mid: 75000, high: 95000 },
    marketNote:
      "German roles often quote Jahresgehalt with strong benefits. Works councils and notice periods shape negotiation tone.",
    equityNorm: "Equity is rarer; vacation and pension contributions count.",
    bandBasis: "Write the Docs 2024 Germany medians plus Glassdoor DE senior ranges.",
    sources: [
      {
        label: "Glassdoor · Technical Writer Germany",
        url: "https://www.glassdoor.de/Geh%C3%A4lter/technical-writer-gehalt-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "NL",
    label: "Netherlands",
    defaultCurrency: "EUR",
    seniorCashHint: { low: 55000, mid: 70000, high: 90000 },
    marketNote:
      "Dutch packages weigh holiday allowance (vakantiegeld) and 30+ vacation days. State the gross annual figure clearly.",
    equityNorm: "Equity exists at scale-ups; otherwise optimize base + vacation.",
    bandBasis: "Glassdoor NL averages for technical writer / senior technical writer.",
    sources: [
      {
        label: "Glassdoor · Technical Writer Netherlands",
        url: "https://www.glassdoor.nl/Salarissen/technical-writer-salarissen-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "IE",
    label: "Ireland",
    defaultCurrency: "EUR",
    seniorCashHint: { low: 55000, mid: 75000, high: 100000 },
    marketNote:
      "Ireland hosts many US tech EMEA hubs. Comp can track US bands more than continental Europe.",
    equityNorm: "RSUs show up often at US employers with Irish entities.",
    bandBasis: "Glassdoor IE ranges for technical writers at multinational hubs.",
    sources: [
      {
        label: "Glassdoor · Technical Writer Ireland",
        url: "https://www.glassdoor.ie/Salaries/technical-writer-salary-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "CA",
    label: "Canada",
    defaultCurrency: "CAD",
    seniorCashHint: { low: 85000, mid: 105000, high: 135000 },
    marketNote:
      "Canadian TW markets cluster in Toronto, Vancouver, and remote-for-US. Currency vs USD matters in cross-border roles.",
    equityNorm: "Equity depends on employer HQ; clarify CAD vs USD pay.",
    bandBasis: "Write the Docs 2024 Canada medians converted to CAD cash guide.",
    sources: [
      {
        label: "Glassdoor · Technical Writer Canada",
        url: "https://www.glassdoor.ca/Salaries/technical-writer-salary-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "AU",
    label: "Australia",
    defaultCurrency: "AUD",
    seniorCashHint: { low: 100000, mid: 125000, high: 155000 },
    marketNote:
      "Australian offers usually include superannuation on top of base. Confirm if the number is inclusive of super.",
    equityNorm: "Ask whether quoted pay includes super.",
    bandBasis: "Write the Docs 2024 Australia medians converted to AUD cash guide.",
    sources: [
      {
        label: "Glassdoor · Technical Writer Australia",
        url: "https://www.glassdoor.com.au/Salaries/technical-writer-salary-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "SG",
    label: "Singapore",
    defaultCurrency: "SGD",
    seniorCashHint: { low: 70000, mid: 90000, high: 130000 },
    marketNote:
      "Singapore is a regional hub with competitive cash and lighter equity outside US firms.",
    equityNorm: "US employers may still grant RSUs; local firms lean cash.",
    bandBasis:
      "Singapore MOM occupational wage survey medians for technical writers (gross monthly × 12), plus Glassdoor SG.",
    sources: [
      {
        label: "MOM wage survey summary · Technical writer",
        url: "https://liddat.com/salary/technical-writer/",
      },
      {
        label: "Glassdoor · Technical Writer Singapore",
        url: "https://www.glassdoor.sg/Salaries/technical-writer-salary-SRCH_KO0,16.htm",
      },
      WTD_2024,
    ],
  },
  {
    code: "REMOTE",
    label: "Remote / multi-country",
    defaultCurrency: "USD",
    seniorCashHint: { low: 90000, mid: 130000, high: 170000 },
    marketNote:
      "Remote pay often follows employer HQ geo bands or a location factor. Confirm the geo policy before anchoring.",
    equityNorm: "Ask which country band and currency the offer uses.",
    bandBasis: "Broad remote USD guide. Always verify against the employer’s stated geo policy.",
    sources: [
      {
        label: "Levels.fyi · Technical Writer",
        url: "https://www.levels.fyi/t/technical-writer",
      },
      WTD_2024,
    ],
  },
];

export function getCurrency(code?: string): CurrencyOption {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

/** Returns undefined when the user has not picked a country. */
export function findCountry(code?: string): CountryOption | undefined {
  if (!code?.trim()) return undefined;
  return COUNTRIES.find((c) => c.code === code);
}

export function getCountry(code?: string): CountryOption {
  return findCountry(code) ?? COUNTRIES[0];
}

export function formatMoney(amount: number, currency: CurrencyOption): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency.code,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency.symbol}${Math.round(amount).toLocaleString("en")}`;
  }
}

export function positionAgainstBand(
  amount: number,
  band: { low: number; mid: number; high: number },
): "below" | "around-mid" | "stretch" | "top" {
  if (amount < band.low) return "below";
  if (amount <= band.mid * 1.08) return "around-mid";
  if (amount <= band.high) return "stretch";
  return "top";
}

export function positionLabel(
  position: ReturnType<typeof positionAgainstBand>,
): string {
  if (position === "below") return "Below market";
  if (position === "around-mid") return "Around market";
  if (position === "stretch") return "Above mid-market";
  return "Top of market";
}
