export interface VietnamBankMeta {
  code: string;
  bin: string;
  shortName: string;
  aliases: string[];
}

export const VIETNAM_BANKS: VietnamBankMeta[] = [
  { code: "TIMO", bin: "963388", shortName: "Timo Bank", aliases: ["TIMO", "TIMO BANK", "TIMO BY BAN VIET", "BAN VIET"] },
  { code: "VCB", bin: "970436", shortName: "Vietcombank", aliases: ["VCB", "VIETCOMBANK"] },
  { code: "TCB", bin: "970407", shortName: "Techcombank", aliases: ["TCB", "TECHCOMBANK"] },
  { code: "BIDV", bin: "970418", shortName: "BIDV", aliases: ["BIDV"] },
  { code: "ICB", bin: "970415", shortName: "VietinBank", aliases: ["ICB", "VIETINBANK", "CTG"] },
  { code: "MB", bin: "970422", shortName: "MB Bank", aliases: ["MB", "MBBANK", "MB BANK", "QUAN DOI"] },
  { code: "ACB", bin: "970416", shortName: "ACB", aliases: ["ACB", "A CHAU"] },
  { code: "VPB", bin: "970432", shortName: "VPBank", aliases: ["VPB", "VPBANK"] },
  { code: "TPB", bin: "970423", shortName: "TPBank", aliases: ["TPB", "TPBANK", "TIEN PHONG"] },
  { code: "STB", bin: "970403", shortName: "Sacombank", aliases: ["STB", "SACOMBANK"] },
  { code: "VBA", bin: "970405", shortName: "Agribank", aliases: ["VBA", "AGRIBANK"] },
  { code: "CAKE", bin: "546034", shortName: "Cake by VPBank", aliases: ["CAKE", "CAKE BY VPBANK"] },
  { code: "VIB", bin: "970441", shortName: "VIB", aliases: ["VIB"] },
  { code: "MSB", bin: "970426", shortName: "MSB", aliases: ["MSB", "MARITIME"] },
  { code: "HDB", bin: "970437", shortName: "HDBank", aliases: ["HDB", "HDBANK"] },
  { code: "OCB", bin: "970448", shortName: "OCB", aliases: ["OCB"] },
  { code: "SHB", bin: "970443", shortName: "SHB", aliases: ["SHB"] },
  { code: "LPB", bin: "970449", shortName: "LPBank", aliases: ["LPB", "LPBANK", "LIENVIETPOSTBANK"] },
  { code: "SEAB", bin: "970440", shortName: "SeABank", aliases: ["SEAB", "SEABANK"] },
  { code: "EIB", bin: "970431", shortName: "Eximbank", aliases: ["EIB", "EXIMBANK"] },
];

export function findVietnamBank(query: string | null | undefined): VietnamBankMeta | null {
  if (!query) return null;
  const norm = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "D")
    .trim()
    .toUpperCase();
  if (!norm) return null;

  for (const bank of VIETNAM_BANKS) {
    if (bank.code === norm || bank.bin === norm || bank.shortName.toUpperCase() === norm) {
      return bank;
    }
  }
  for (const bank of VIETNAM_BANKS) {
    if (bank.aliases.some((alias) => norm.includes(alias))) {
      return bank;
    }
  }
  return null;
}

function tlv(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

export function crc16CcittFalse(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function sanitizeVietQrMemo(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 \-_.]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
}

/**
 * Self-hosted EMVCo VietQR payload generator (QRIBFTTA / Napas 247) — zero third-party API calls.
 */
export function buildVietQrPayload(params: {
  bankBin: string;
  accountNumber: string;
  amount?: number;
  memo?: string;
}): string {
  const bin = params.bankBin.trim();
  const account = params.accountNumber.trim();
  if (!/^\d{6}$/.test(bin)) {
    throw new Error("Mã BIN ngân hàng phải gồm đúng 6 chữ số");
  }
  if (!/^[A-Za-z0-9]{4,24}$/.test(account)) {
    throw new Error("Số tài khoản ngân hàng không hợp lệ");
  }

  const amount = params.amount && params.amount > 0 ? Math.round(params.amount) : 0;
  const memo = params.memo ? sanitizeVietQrMemo(params.memo) : "";

  const beneficiary = tlv("00", bin) + tlv("01", account);
  const merchantAccountInfo = tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");

  const parts: string[] = [
    tlv("00", "01"),
    tlv("01", amount > 0 ? "12" : "11"),
    tlv("38", merchantAccountInfo),
    tlv("53", "704"),
  ];

  if (amount > 0) parts.push(tlv("54", String(amount)));
  parts.push(tlv("58", "VN"));
  if (memo) parts.push(tlv("62", tlv("08", memo)));

  const withoutCrc = `${parts.join("")}6304`;
  return `${withoutCrc}${crc16CcittFalse(withoutCrc)}`;
}
