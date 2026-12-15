export interface FeePreset {
  id: string;
  label: string;
  percent: number;
  flat: number;
  note: string;
}

export const PLATFORM_PRESETS: FeePreset[] = [
  {
    id: "airbnb-host-only",
    label: "Airbnb, host-only fee",
    percent: 15.5,
    flat: 0,
    note: "Host pays one fee on the booking subtotal.",
  },
  {
    id: "vrbo-commission",
    label: "Vrbo, per-booking",
    percent: 8,
    flat: 0,
    note: "About 5% commission plus about 3% payment processing.",
  },
  {
    id: "custom",
    label: "Custom",
    percent: 15,
    flat: 0,
    note: "Use the number on your own payout statement.",
  },
];

export const DIRECT_PRESETS: FeePreset[] = [
  {
    id: "own-processor",
    label: "My own card processor",
    percent: 2.9,
    flat: 0.3,
    note: "Typical card processing, such as Stripe or a PMS booking engine.",
  },
  {
    id: "coast-payments",
    label: "Coast Direct payments (planned pilot)",
    percent: 5.8,
    flat: 0.6,
    note: "Planned: payments plus tax collection for hosts without a processor.",
  },
];

export const VERIFICATION_FEE_PER_DOOR = 25;

export interface SavingsInput {
  nightlyRate: number;
  nightsPerStay: number;
  bookingsPerYear: number;
  platformPercent: number;
  platformFlat: number;
  directPercent: number;
  directFlat: number;
  guestSharePercent: number;
  doors: number;
}

export interface SavingsResult {
  bookingSubtotal: number;
  platformFeePerBooking: number;
  directFeePerBooking: number;
  savingPerBooking: number;
  annualSaving: number;
  annualVerification: number;
  annualNetSaving: number;
  guestDiscountPerBooking: number;
  hostKeepsPerBooking: number;
  feeAsShareOfOneBooking: number;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateSavings(input: SavingsInput): SavingsResult {
  const nightlyRate = Math.max(0, input.nightlyRate || 0);
  const nights = Math.max(0, input.nightsPerStay || 0);
  const bookings = Math.max(0, input.bookingsPerYear || 0);
  const doors = Math.max(1, Math.floor(input.doors || 1));
  const guestShare = clamp(input.guestSharePercent, 0, 100) / 100;

  const bookingSubtotal = nightlyRate * nights;
  const platformFee = bookingSubtotal * (clamp(input.platformPercent, 0, 100) / 100) + Math.max(0, input.platformFlat);
  const directFee = bookingSubtotal * (clamp(input.directPercent, 0, 100) / 100) + Math.max(0, input.directFlat);
  const savingPerBooking = Math.max(0, platformFee - directFee);

  const annualSaving = savingPerBooking * bookings;
  const annualVerification = VERIFICATION_FEE_PER_DOOR * doors;
  const annualNetSaving = annualSaving - annualVerification;

  const guestDiscountPerBooking = savingPerBooking * guestShare;
  const hostKeepsPerBooking = savingPerBooking - guestDiscountPerBooking;

  const feeAsShareOfOneBooking =
    hostKeepsPerBooking > 0 ? VERIFICATION_FEE_PER_DOOR / hostKeepsPerBooking : Infinity;

  return {
    bookingSubtotal,
    platformFeePerBooking: platformFee,
    directFeePerBooking: directFee,
    savingPerBooking,
    annualSaving,
    annualVerification,
    annualNetSaving,
    guestDiscountPerBooking,
    hostKeepsPerBooking,
    feeAsShareOfOneBooking,
  };
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "n/a";
  const wholeDollars = Number.isInteger(value) || Math.abs(value) >= 100;
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: wholeDollars ? 0 : 2,
    minimumFractionDigits: wholeDollars ? 0 : 2,
  });
}
