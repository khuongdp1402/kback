/** Legal-entity info for the footer; read from env, shown only when filled in. */
export const LEGAL: { entityName?: string; taxCode?: string; address?: string } = {
  entityName: process.env.LEGAL_ENTITY_NAME?.trim() || undefined,
  taxCode: process.env.LEGAL_TAX_CODE?.trim() || undefined,
  address: process.env.LEGAL_ADDRESS?.trim() || undefined,
};

export const SETTLEMENT_FALLBACK = "tuỳ sàn, thường 1–3 tháng";

/** Per-shop reconciliation window, e.g. "Đối soát 75–105 ngày", else a generic range. */
export function settlementText(shop: {
  settlementDaysMin?: number | null;
  settlementDaysMax?: number | null;
}): string {
  const { settlementDaysMin: min, settlementDaysMax: max } = shop;
  if (min != null && max != null) {
    return `Đối soát ${min === max ? min : `${min}–${max}`} ngày`;
  }
  return `Đối soát ${SETTLEMENT_FALLBACK}`;
}
