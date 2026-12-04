// GST invoice maths. Shop prices are GST-inclusive; the invoice shows the tax contained in the total.
// Single rate for the whole invoice (configurable in Admin → Site content → Invoice). Confirm the correct rate
// and HSN code with your accountant: apparel rates depend on the sale price per piece.
const r2 = (n: number) => Math.round(n * 100) / 100;
export interface GstBreakup { rate: number; taxable: number; tax: number; cgst: number; sgst: number; igst: number; intraState: boolean }

export function gstBreakup(totalInclusive: number, ratePercent: number, buyerState: string, sellerState: string): GstBreakup {
  const rate = Math.max(0, Number(ratePercent) || 0);
  const taxable = r2(totalInclusive / (1 + rate / 100));
  const tax = r2(totalInclusive - taxable);
  const intraState = buyerState.trim().toLowerCase() === sellerState.trim().toLowerCase();
  const cgst = intraState ? r2(tax / 2) : 0;
  const sgst = intraState ? r2(tax - cgst) : 0;
  return { rate, taxable, tax, cgst, sgst, igst: intraState ? 0 : tax, intraState };
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const below100 = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const below1000 = (n: number) => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + below100(n % 100) : '') : below100(n));
/** Indian numbering (lakh, crore) amount in words, e.g. 1234.5 -> "Rupees One Thousand Two Hundred Thirty Four and Fifty Paise Only". */
export function amountInWords(amount: number): string {
  const rupees = Math.floor(Math.abs(amount)); const paise = Math.round((Math.abs(amount) - rupees) * 100);
  if (rupees === 0 && paise === 0) return 'Rupees Zero Only';
  const parts: string[] = []; let n = rupees;
  const crore = Math.floor(n / 10000000); n %= 10000000; const lakh = Math.floor(n / 100000); n %= 100000; const th = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(below1000(crore) + ' Crore'); if (lakh) parts.push(below100(lakh) + ' Lakh'); if (th) parts.push(below100(th) + ' Thousand'); if (n) parts.push(below1000(n));
  return 'Rupees ' + (parts.join(' ') || 'Zero') + (paise ? ' and ' + below100(paise) + ' Paise' : '') + ' Only';
}
