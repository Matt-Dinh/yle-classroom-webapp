import QRCode from "qrcode";
import { stripVietnameseDiacritics } from "./utils";

export interface VietQrBank {
  bin: string;
  shortName: string;
  name: string;
}

export const VIETQR_BANKS: VietQrBank[] = [
  { bin: "970436", shortName: "Vietcombank", name: "Ngân hàng TMCP Ngoại thương Việt Nam" },
  { bin: "970407", shortName: "Techcombank", name: "Ngân hàng TMCP Kỹ thương Việt Nam" },
  { bin: "970422", shortName: "MB Bank", name: "Ngân hàng TMCP Quân đội" },
  { bin: "970418", shortName: "BIDV", name: "Ngân hàng TMCP Đầu tư và Phát triển VN" },
  { bin: "970415", shortName: "VietinBank", name: "Ngân hàng TMCP Công thương Việt Nam" },
  { bin: "970416", shortName: "ACB", name: "Ngân hàng TMCP Á Châu" },
  { bin: "970432", shortName: "VPBank", name: "Ngân hàng TMCP Việt Nam Thịnh Vượng" },
  { bin: "970423", shortName: "TPBank", name: "Ngân hàng TMCP Tiên Phong" },
  { bin: "970403", shortName: "Sacombank", name: "Ngân hàng TMCP Sài Gòn Thương Tín" },
  { bin: "970405", shortName: "Agribank", name: "Ngân hàng Nông nghiệp và Phát triển Nông thôn" },
];

export interface VietQrParams {
  bankBin: string;
  accountNo: string;
  amount: number;
  description: string;
}

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${id}${len}${value}`;
}

export function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Generates an EMVCo-compliant VietQR payload for NAPAS 247 account transfer (QRIBFTTA).
 */
export function buildVietQrPayload(params: VietQrParams): string {
  const cleanBin = params.bankBin.replace(/\D/g, "").slice(0, 6);
  const cleanAcc = params.accountNo.replace(/[^a-zA-Z0-9]/g, "").slice(0, 32);
  const cleanAmount = Math.max(0, Math.round(params.amount));
  const cleanDesc = stripVietnameseDiacritics(params.description).slice(0, 50);

  const beneficiary = tlv("00", cleanBin) + tlv("01", cleanAcc);
  const merchantAccountInfo =
    tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");

  let body = "";
  body += tlv("00", "01");
  body += tlv("01", cleanAmount > 0 ? "12" : "11");
  body += tlv("38", merchantAccountInfo);
  body += tlv("53", "704");
  if (cleanAmount > 0) {
    body += tlv("54", String(cleanAmount));
  }
  body += tlv("58", "VN");
  if (cleanDesc.length > 0) {
    body += tlv("62", tlv("08", cleanDesc));
  }
  body += "6304";

  return body + computeCrc16Ccitt(body);
}

/**
 * Renders VietQR as a crisp PNG Data URL suitable for <img> (saveable in Zalo iOS/Android, zero dangerouslySetInnerHTML).
 */
export async function renderVietQrDataUrl(params: VietQrParams): Promise<string> {
  const payload = process.env.NEXT_PUBLIC_DEMO_MODE === "true"
    ? "Sunny Shield YLE - Ma QR minh hoa, khong chuyen khoan"
    : buildVietQrPayload(params);
  return QRCode.toDataURL(payload, {
    margin: 2,
    width: 280,
    color: {
      dark: "#101828",
      light: "#FFFFFF",
    },
  });
}

export function buildTransferNote(studentName: string, className: string, billingPeriod: string): string {
  const shortMonth = billingPeriod.replace("-", "");
  const cleanStudent = stripVietnameseDiacritics(studentName).replace(/\s+/g, "");
  const cleanClass = stripVietnameseDiacritics(className).replace(/\s+/g, "");
  return `HP ${shortMonth} ${cleanStudent} ${cleanClass}`.slice(0, 48);
}
