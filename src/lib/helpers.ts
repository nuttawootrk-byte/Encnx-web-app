import type { Timestamp } from 'firebase/firestore';
import {
  CHIANG_MAI_ZONES,
  JOB_TYPES,
  TALENT_GENDERS,
  type ChiangMaiZone,
  type JobType,
  type TalentGender,
} from '../types';

export function formatThaiPhoneToE164(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return cleaned;
  }
  if (cleaned.startsWith('0') && cleaned.length >= 9 && cleaned.length <= 10) {
    return `+66${cleaned.slice(1)}`;
  }
  if (cleaned.startsWith('66') && cleaned.length >= 10) {
    return `+${cleaned}`;
  }
  return `+66${cleaned}`;
}

export function formatPhoneForDisplay(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+66') && cleaned.length >= 11) {
    const local = `0${cleaned.slice(3)}`;
    if (local.length === 10) {
      return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
    }
    return local;
  }
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return raw;
}

export function isValidThaiPhoneE164(e164: string): boolean {
  return /^\+66[0-9]{8,9}$/.test(e164) || /^\+[1-9][0-9]{7,14}$/.test(e164);
}

export function getZoneLabel(zone: ChiangMaiZone | string, customLabel?: string): string {
  if (customLabel && customLabel.trim().length > 0) {
    return customLabel.trim();
  }
  const found = CHIANG_MAI_ZONES.find((z) => z.value === zone);
  return found ? found.label : 'เชียงใหม่';
}

export function getZoneShortLabel(zone: ChiangMaiZone | string, customLabel?: string): string {
  if (customLabel && customLabel.trim().length > 0) {
    return customLabel.trim();
  }
  const found = CHIANG_MAI_ZONES.find((z) => z.value === zone);
  return found ? found.shortLabel : 'เชียงใหม่';
}

export function getJobTypeLabel(jobType: JobType | string): string {
  const found = JOB_TYPES.find((j) => j.value === jobType);
  return found ? found.label : String(jobType);
}

export function getJobTypeShortLabel(jobType: JobType | string): string {
  const found = JOB_TYPES.find((j) => j.value === jobType);
  return found ? found.shortLabel : String(jobType);
}

export function getGenderLabel(gender: TalentGender | string): string {
  const found = TALENT_GENDERS.find((g) => g.value === gender);
  return found ? found.label : 'ไม่ระบุ';
}

export function formatBaht(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `฿${safe.toLocaleString('th-TH')}`;
}

export function formatTimeNowLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function getTimestampMillis(ts?: Timestamp | null): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return 0;
}

export function formatRelativeThaiTime(ts?: Timestamp | null): string {
  const ms = getTimestampMillis(ts);
  if (!ms) return 'เมื่อสักครู่';
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return 'เมื่อสักครู่';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} นาทีที่แล้ว`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} ชม. ที่แล้ว`;
  const d = new Date(ms);
  return d.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
  });
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'E';
  return Array.from(trimmed).slice(0, 2).join('').toUpperCase();
}

/**
 * Compresses an uploaded image file to a JPEG Data URL strictly under maxBytes (default 220KB).
 */
export async function compressImageToDataUrl(
  file: File,
  maxBytes: number = 220 * 1024,
  maxDimension: number = 1080
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
  }

  const bitmapUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
    el.src = bitmapUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ');
  }

  let quality = 0.84;
  let dataUrl = '';

  for (let attempt = 0; attempt < 10; attempt++) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    dataUrl = canvas.toDataURL('image/jpeg', quality);
    const byteSize = new Blob([dataUrl]).size;
    if (byteSize <= maxBytes) {
      return dataUrl;
    }

    if (quality > 0.42) {
      quality -= 0.12;
    } else {
      width = Math.max(240, Math.round(width * 0.8));
      height = Math.max(240, Math.round(height * 0.8));
      quality = 0.65;
    }
  }

  const finalSize = new Blob([dataUrl]).size;
  if (finalSize > maxBytes) {
    throw new Error('ขนาดรูปภาพยังเกินขีดจำกัดหลังบีบอัด กรุณาเลือกรูปที่เล็กลง');
  }

  return dataUrl;
}

export function getFriendlyFirebaseError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('Quota exceeded')) {
    return 'โควตาการใช้งานฐานข้อมูลวันนี้เต็มแล้ว กรุณาลองใหม่อีกครั้งในวันพรุ่งนี้';
  }
  if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
    return 'ไม่มีสิทธิ์ดำเนินการนี้ กรุณาตรวจสอบการเข้าสู่ระบบและลองใหม่อีกครั้ง';
  }
  if (message.includes('auth/popup-closed-by-user')) {
    return 'คุณปิดหน้าต่างเข้าสู่ระบบ Google ก่อนดำเนินการเสร็จสิ้น';
  }
  if (message.includes('auth/invalid-phone-number')) {
    return 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง กรุณากรอกเบอร์มือถือไทย เช่น 0812345678';
  }
  if (message.includes('auth/invalid-verification-code')) {
    return 'รหัส OTP ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
  }
  if (message.includes('auth/code-expired')) {
    return 'รหัส OTP หมดอายุแล้ว กรุณากดขอรหัสใหม่';
  }
  if (message.includes('auth/too-many-requests')) {
    return 'มีการขอรหัสบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่';
  }
  if (message.includes('auth/operation-not-allowed')) {
    return 'ระบบเข้าสู่ระบบด้วยเบอร์โทรศัพท์ยังไม่ได้เปิดใช้งานใน Firebase Console ของโปรเจกต์นี้ กรุณาใช้ Google Sign-In หรือเปิดใช้งาน Phone Auth ในคอนโซล';
  }
  if (message.includes('auth/unauthorized-domain')) {
    return 'โดเมนนี้ยังไม่ได้รับอนุญาตใน Firebase Authentication กรุณาเพิ่มโดเมนใน Authorized domains';
  }
  if (message.includes('auth/billing-not-enabled')) {
    return 'การส่ง SMS OTP จำเป็นต้องเปิดใช้แผน Blaze ในโปรเจกต์ Firebase หรือใช้เบอร์ทดสอบที่ตั้งค่าไว้';
  }
  return 'เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง';
}
