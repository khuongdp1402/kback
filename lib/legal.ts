/** Legal-entity info for the footer; read from env at runtime, shown only when filled in. */
export const LEGAL = {
  get entityName(): string | undefined {
    return process.env.LEGAL_ENTITY_NAME?.trim() || undefined;
  },
  get taxCode(): string | undefined {
    return process.env.LEGAL_TAX_CODE?.trim() || undefined;
  },
  get address(): string | undefined {
    return process.env.LEGAL_ADDRESS?.trim() || undefined;
  },
  get contactEmail(): string | undefined {
    return process.env.LEGAL_CONTACT_EMAIL?.trim() || undefined;
  },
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
