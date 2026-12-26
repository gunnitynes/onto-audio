// What a buyer pays and how much of it is VAT. Prices are whole euro cents and include VAT where VAT applies.
// These are standard rates checked on 26 December 2026. In the live store the payment provider does the final
// calculation, so this file only has to show the buyer the right figures before payment.
export const VAT = {
  AT: 20, BE: 21, BG: 20, HR: 25, CY: 19, CZ: 21, DK: 25, EE: 24, FI: 25.5, FR: 20, DE: 19, GR: 24, HU: 27, IE: 23,
  IT: 22, LV: 21, LT: 21, LU: 17, MT: 18, NL: 21, PL: 23, PT: 23, RO: 21, SK: 23, SI: 22, ES: 21, SE: 25,
  GB: 20, NO: 25, CH: 8.1, IS: 24,
};
const OUTSIDE = ["GB", "NO", "CH", "IS"];
export const inEU = c => c in VAT && !OUTSIDE.includes(c);
export const COUNTRIES = ("AD AE AG AL AM AR AT AU AZ BA BB BD BE BG BH BM BN BO BR BS BW BZ CA CH CL CM CO CR CV CY CZ DE DK DO DZ EC EE EG ES FI FJ FO FR GB GE GH GI GL GR GT HK HN HR HU ID IE IL IN IS IT JM JO JP KE KH KR KW KZ LA LB LI LK LT LU LV MA MC MD ME MG MK MN MO MT MU MV MX MY MZ NA NG NL NO NP NZ OM PA PE PG PH PK PL PR PT PY QA RO RS RW SA SE SG SI SK SM SN SV TH TN TR TT TW TZ UA UG US UY UZ VN XK ZA ZM").split(" ");

// The shape of each EU VAT number. Whether it is a real, active one is checked by the payment provider.
const SHAPE = {
  AT: /^U\d{8}$/, BE: /^[01]\d{9}$/, BG: /^\d{9,10}$/, CY: /^\d{8}[A-Z]$/, CZ: /^\d{8,10}$/, DE: /^\d{9}$/, DK: /^\d{8}$/, EE: /^\d{9}$/,
  GR: /^\d{9}$/, ES: /^[A-Z0-9]\d{7}[A-Z0-9]$/, FI: /^\d{8}$/, FR: /^[A-Z0-9]{2}\d{9}$/, HR: /^\d{11}$/, HU: /^\d{8}$/, IE: /^(\d{7}[A-Z]{1,2}|\d[A-Z+*]\d{5}[A-Z])$/,
  IT: /^\d{11}$/, LT: /^(\d{9}|\d{12})$/, LU: /^\d{8}$/, LV: /^\d{11}$/, MT: /^\d{8}$/, NL: /^\d{9}B\d{2}$/, PL: /^\d{10}$/, PT: /^\d{9}$/,
  RO: /^\d{2,10}$/, SE: /^\d{12}$/, SI: /^\d{8}$/, SK: /^\d{10}$/,
};
export const vatPrefix = c => (c === "GR" ? "EL" : c);
export function cleanVatId(country, raw) {
  const s = (raw || "").toUpperCase().replace(/[\s.\-]/g, ""), p = vatPrefix(country);
  return s.startsWith(p) ? s.slice(p.length) : s;
}
export const vatIdFits = (country, raw) => !!SHAPE[country] && SHAPE[country].test(cleanVatId(country, raw));

/** gross: the listed price in cents. Returns { total, net, tax, rate, kind } */
export function quote(gross, country, vatId = "") {
  const rate = VAT[country];
  if (rate === undefined) return { total: gross, net: gross, tax: 0, rate: 0, kind: "elsewhere" };
  const net = Math.round(gross / (1 + rate / 100));
  if (inEU(country) && vatIdFits(country, vatId)) return { total: net, net, tax: 0, rate: 0, kind: "reverse" };
  return { total: gross, net, tax: gross - net, rate, kind: "included" };
}

const ZONES = { Vienna: "AT", Brussels: "BE", Sofia: "BG", Zagreb: "HR", Nicosia: "CY", Prague: "CZ", Copenhagen: "DK", Tallinn: "EE", Helsinki: "FI", Paris: "FR", Berlin: "DE", Busingen: "DE", Athens: "GR", Budapest: "HU", Dublin: "IE", Rome: "IT", Riga: "LV", Vilnius: "LT", Luxembourg: "LU", Malta: "MT", Amsterdam: "NL", Warsaw: "PL", Lisbon: "PT", Bucharest: "RO", Bratislava: "SK", Ljubljana: "SI", Madrid: "ES", Stockholm: "SE", London: "GB", Oslo: "NO", Zurich: "CH", Reykjavik: "IS" };
/** A first guess from the computer's own clock and language. Nothing is looked up online. */
export function guessCountry(zone, langs) {
  const city = (zone || "").split("/").pop(); if (ZONES[city]) return ZONES[city];
  for (const l of langs || []) { const r = (l.split("-")[1] || "").toUpperCase(); if (COUNTRIES.includes(r)) return r; }
  return /^America\//.test(zone || "") ? "US" : "DE";
}
