import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'EMPLOYER' | 'TALENT';

export type ChiangMaiZone =
  | 'NIMMAN'
  | 'OLD_CITY'
  | 'SANTITHAM'
  | 'CHANG_KLAN'
  | 'MAE_HIA'
  | 'SAN_SAI';

export type JobType =
  | 'DRINK_COMPANION'
  | 'BARTEND_TABLE'
  | 'DINING_BUDDY'
  | 'TOUR_HANGOUT';

export type TalentGender = 'ALL' | 'FEMALE' | 'MALE' | 'LGBTQ';

export type AppTab = 'home' | 'post' | 'chat' | 'profile';

export const CHIANG_MAI_ZONES: { value: ChiangMaiZone; label: string; shortLabel: string }[] = [
  { value: 'NIMMAN', label: 'นิมมานเหมินท์', shortLabel: 'นิมมาน' },
  { value: 'OLD_CITY', label: 'เมืองเก่า / คูเมือง', shortLabel: 'คูเมือง' },
  { value: 'SANTITHAM', label: 'สันติธรรม', shortLabel: 'สันติธรรม' },
  { value: 'CHANG_KLAN', label: 'ช้างคลาน / ไนท์บาซาร์', shortLabel: 'ช้างคลาน' },
  { value: 'MAE_HIA', label: 'แม่เหียะ / หางดง', shortLabel: 'แม่เหียะ' },
  { value: 'SAN_SAI', label: 'สันทราย / แม่โจ้', shortLabel: 'สันทราย' },
];

export const JOB_TYPES: { value: JobType; label: string; shortLabel: string }[] = [
  { value: 'DRINK_COMPANION', label: 'เพื่อนดื่ม / นั่งชิล', shortLabel: 'เพื่อนดื่ม' },
  { value: 'BARTEND_TABLE', label: 'ชงเหล้า / ดูแลโต๊ะ', shortLabel: 'ชงเหล้าดูแลโต๊ะ' },
  { value: 'DINING_BUDDY', label: 'ทานข้าว / พูดคุย', shortLabel: 'ทานข้าว' },
  { value: 'TOUR_HANGOUT', label: 'เที่ยวเชียงใหม่ / แฮงเอาท์', shortLabel: 'เที่ยวแฮงเอาท์' },
];

export const TALENT_GENDERS: { value: TalentGender; label: string }[] = [
  { value: 'FEMALE', label: 'หญิง' },
  { value: 'MALE', label: 'ชาย' },
  { value: 'LGBTQ', label: 'LGBTQ+' },
  { value: 'ALL', label: 'ไม่ระบุ' },
];

export const SUGGESTED_STYLES = [
  'สายชิล',
  'คุยสนุก',
  'เรียบร้อย',
  'สายปาร์ตี้',
  'เป็นกันเอง',
  'น่ารักสดใส',
  'สุภาพ',
  'ลุคคาเฟ่',
];

export const SUGGESTED_SKILLS = [
  'ชงเหล้าเก่ง',
  'ร้องเพลง',
  'ภาษาอังกฤษ',
  'ภาษาจีน',
  'ถ่ายรูปสวย',
  'เล่นเกมโต๊ะ',
  'ขับรถได้',
  'แนะนำร้านเชียงใหม่',
];

export const EMPLOYER_QUICK_REPLIES = [
  'สวัสดีครับ สะดวกรับงานวันนี้ไหมครับ?',
  'ขอสอบถามเรทราคาและเวลาที่สะดวกครับ',
  'สถานที่อยู่โซนนิมมาน สะดวกเดินทางไหมครับ?',
  'ยืนยันนัดหมายตามรายละเอียดที่คุยกันครับ',
];

export const TALENT_QUICK_REPLIES = [
  'สวัสดีค่ะ/ครับ สนใจรับงานนี้ค่ะ/ครับ',
  'วันนี้ว่างและพร้อมเดินทางไปหน้างานค่ะ/ครับ',
  'ขอสอบถามรายละเอียดร้านและเวลาเริ่มงานเพิ่มเติมค่ะ/ครับ',
  'รับทราบและยืนยันนัดหมายค่ะ/ครับ',
];

export const REPORT_REASONS = [
  'พฤติกรรมไม่เหมาะสมหรือไม่สุภาพ',
  'ข้อมูลโปรไฟล์หรือรูปภาพไม่ตรงความจริง',
  'ชักชวนนอกเหนือกฎความปลอดภัยของแพลตฟอร์ม',
  'ผิดนัดหรือไม่จ่ายค่าตอบแทนตามตกลง',
  'สแปมหรือหลอกลวง',
];

export const ACCENT_SWATCHES = [
  { bg: 'bg-[#FFEAF1]', text: 'text-[#9D174D]', border: 'border-[#FBCFE8]' },
  { bg: 'bg-[#FFD6E5]', text: 'text-[#831843]', border: 'border-[#F9A8D4]' },
  { bg: 'bg-[#FCE7F3]', text: 'text-[#BE185D]', border: 'border-[#FBCFE8]' },
  { bg: 'bg-[#FFF1F5]', text: 'text-[#9F1239]', border: 'border-[#FECDD3]' },
  { bg: 'bg-[#FDF2F8]', text: 'text-[#831843]', border: 'border-[#FBCFE8]' },
  { bg: 'bg-[#FFE4EC]', text: 'text-[#9D174D]', border: 'border-[#F9A8D4]' },
];

export interface UserProfile {
  userId: string;
  name: string;
  phone: string;
  email: string;
  preferredRole: UserRole;
  preferredZone: ChiangMaiZone;
  preferredZoneLabel: string;
  avatarPhotoData: string;
  blockedTalentIds: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TalentProfile {
  id: string;
  userId: string;
  nickname: string;
  age: number;
  gender: TalentGender;
  zones: ChiangMaiZone[];
  customZoneLabel: string;
  styles: string[];
  skills: string[];
  hourlyRate: number;
  sessionRate: number;
  rating: number;
  reviewCount: number;
  availableToday: boolean;
  bio: string;
  customPhotoData: string;
  accentIndex: number;
  verified: boolean;
  status: 'ACTIVE' | string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface JobPost {
  id: string;
  userId: string;
  employerName: string;
  venueName: string;
  zone: ChiangMaiZone;
  dateTimeLabel: string;
  jobType: JobType;
  headcountNeeded: number;
  budgetAmount: number;
  notes: string;
  urgent: boolean;
  status: 'OPEN' | 'CLOSED' | string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SeekPost {
  id: string;
  userId: string;
  talentId: string;
  talentName: string;
  headline: string;
  zone: ChiangMaiZone;
  customZoneLabel: string;
  availableTimeLabel: string;
  jobTypes: JobType[];
  customTagLabel: string;
  expectedRate: number;
  notes: string;
  compCardPhotos: string[];
  availableNow: boolean;
  status: 'ACTIVE' | 'CLOSED' | string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatThread {
  id: string;
  employerUid: string;
  talentUid: string;
  participantUids: string[];
  talentName: string;
  employerName: string;
  zone: ChiangMaiZone;
  jobPostId: string;
  lastBookingStatus: string;
  lastMessageText: string;
  lastSenderUid: string;
  lastMessageTimeLabel: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderUid: string;
  senderIsEmployer: boolean;
  participantUids: string[];
  text: string;
  timestampLabel: string;
  imageUri?: string;
  createdAt?: Timestamp | null;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  senderUid?: string;
  title: string;
  body: string;
  type?: string;
  threadId?: string;
  read?: boolean;
  createdAt?: Timestamp | null;
}
