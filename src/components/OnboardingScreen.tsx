import { useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, MapPin, ShieldCheck, UserCheck } from 'lucide-react';
import { createUserProfile } from '../lib/firestoreService';
import { formatPhoneForDisplay, getFriendlyFirebaseError } from '../lib/helpers';
import { CHIANG_MAI_ZONES, type ChiangMaiZone, type UserRole } from '../types';
import { SafetyModal } from './SafetyModal';

interface OnboardingScreenProps {
  firebaseUser: User;
  onSignOut: () => Promise<void>;
}

export function OnboardingScreen({ firebaseUser, onSignOut }: OnboardingScreenProps) {
  const [name, setName] = useState(firebaseUser.displayName || '');
  const [phone, setPhone] = useState(
    firebaseUser.phoneNumber ? formatPhoneForDisplay(firebaseUser.phoneNumber) : ''
  );
  const [preferredRole, setPreferredRole] = useState<UserRole>('EMPLOYER');
  const [zoneChoice, setZoneChoice] = useState<ChiangMaiZone | 'OTHER'>('NIMMAN');
  const [customZoneLabel, setCustomZoneLabel] = useState('');
  const [acceptedSafety, setAcceptedSafety] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('กรุณากรอกชื่อหรือชื่อเล่นของคุณ');
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 9) {
      setErrorMsg('กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้');
      return;
    }
    if (zoneChoice === 'OTHER' && !customZoneLabel.trim()) {
      setErrorMsg('กรุณาระบุชื่อโซนเชียงใหม่ที่สะดวก');
      return;
    }
    if (!acceptedSafety) {
      setErrorMsg('กรุณาอ่านและยอมรับเงื่อนไขความปลอดภัยก่อนเริ่มต้นใช้งาน');
      return;
    }

    setSubmitting(true);
    try {
      await createUserProfile(firebaseUser.uid, {
        name: name.trim(),
        phone: phone.trim(),
        email: firebaseUser.email || '',
        preferredRole,
        preferredZone: zoneChoice === 'OTHER' ? 'NIMMAN' : zoneChoice,
        preferredZoneLabel: zoneChoice === 'OTHER' ? customZoneLabel.trim() : '',
        avatarPhotoData: '',
      });
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9FB] py-8 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-lg bg-white border border-[#FBCFE8] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#DB2777]">
              <UserCheck className="w-4 h-4" />
              <span>ลงทะเบียนสมาชิกครั้งแรก</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#2D1623]">
              ตั้งค่าบัญชี EnCnx ของคุณ
            </h1>
            <p className="text-sm text-[#6D495C]">
              กรอกข้อมูลพื้นฐานเพื่อเริ่มใช้งาน (ระบบจะไม่สร้างโพสต์หรือโปรไฟล์ผู้รับงานให้อัตโนมัติ)
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#6D495C] hover:bg-[#FFEAF1] flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>ออก</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#E11D48]/30 text-sm text-[#E11D48]">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-sm font-medium text-[#2D1623]">
              ชื่อ / ชื่อเล่น <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              maxLength={80}
              required
              placeholder="เช่น พลอย, ต้น, บีม"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
            />
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label htmlFor="reg-phone" className="block text-sm font-medium text-[#2D1623]">
              เบอร์โทรศัพท์ <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              maxLength={30}
              required
              placeholder="เช่น 081-234-5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
            />
          </div>

          {/* Initial Role */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#2D1623]">
              โหมดเริ่มต้นที่ต้องการใช้งาน (สลับได้ภายหลังตลอดเวลา)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPreferredRole('EMPLOYER')}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  preferredRole === 'EMPLOYER'
                    ? 'bg-[#FFEAF1] border-[#DB2777] text-[#DB2777]'
                    : 'bg-white border-[#FBCFE8] text-[#6D495C] hover:bg-[#FFF9FB]'
                }`}
              >
                โหมดจ้างงาน
              </button>
              <button
                type="button"
                onClick={() => setPreferredRole('TALENT')}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  preferredRole === 'TALENT'
                    ? 'bg-[#FFEAF1] border-[#DB2777] text-[#DB2777]'
                    : 'bg-white border-[#FBCFE8] text-[#6D495C] hover:bg-[#FFF9FB]'
                }`}
              >
                โหมดหางาน
              </button>
            </div>
          </div>

          {/* Zone Selection + Other */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-sm font-medium text-[#2D1623]">
              <MapPin className="w-4 h-4 text-[#DB2777]" />
              <span>โซนเชียงใหม่ที่สะดวก</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHIANG_MAI_ZONES.map((z) => (
                <button
                  key={z.value}
                  type="button"
                  onClick={() => setZoneChoice(z.value)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors truncate ${
                    zoneChoice === z.value
                      ? 'bg-[#DB2777] border-[#DB2777] text-white'
                      : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                  }`}
                >
                  {z.shortLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setZoneChoice('OTHER')}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                  zoneChoice === 'OTHER'
                    ? 'bg-[#DB2777] border-[#DB2777] text-white'
                    : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                }`}
              >
                อื่นๆ
              </button>
            </div>

            {zoneChoice === 'OTHER' && (
              <input
                type="text"
                maxLength={80}
                placeholder="ระบุโซนหรือย่านในเชียงใหม่ เช่น รวมโชค, แม่ริม, สารภี"
                value={customZoneLabel}
                onChange={(e) => setCustomZoneLabel(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
              />
            )}
          </div>

          {/* Safety Terms Checkbox */}
          <div className="p-4 rounded-2xl bg-[#FFEAF1]/70 border border-[#FBCFE8] space-y-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedSafety}
                onChange={(e) => setAcceptedSafety(e.target.checked)}
                className="mt-1 w-5 h-5 rounded border-[#FBCFE8] text-[#DB2777] focus:ring-[#DB2777] accent-[#DB2777]"
              />
              <span className="text-sm text-[#2D1623] leading-relaxed">
                ฉันยืนยันว่ามีอายุ 20 ปีบริบูรณ์ขึ้นไป และยอมรับ{' '}
                <button
                  type="button"
                  onClick={() => setSafetyOpen(true)}
                  className="font-semibold text-[#DB2777] underline underline-offset-2"
                >
                  เงื่อนไขความปลอดภัยของ EnCnx
                </button>
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'กำลังบันทึกข้อมูล...' : 'ยืนยันและเข้าใช้งาน EnCnx'}</span>
          </button>
        </form>
      </div>

      <SafetyModal open={safetyOpen} onClose={() => setSafetyOpen(false)} />
    </div>
  );
}
