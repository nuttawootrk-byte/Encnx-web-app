import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Camera,
  CheckCircle2,
  ChevronRight,
  LogOut,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { unblockUser, updateUserProfile } from '../lib/firestoreService';
import {
  compressImageToDataUrl,
  formatBaht,
  getFriendlyFirebaseError,
  getInitials,
} from '../lib/helpers';
import { CHIANG_MAI_ZONES, type ChiangMaiZone, type TalentProfile, type UserProfile } from '../types';

interface ProfileTabProps {
  userProfile: UserProfile;
  myTalentProfile: TalentProfile | null;
  onOpenTalentSettings: () => void;
  onOpenSafety: () => void;
  onSignOut: () => Promise<void>;
  onToast: (message: string) => void;
}

export function ProfileTab({
  userProfile,
  myTalentProfile,
  onOpenTalentSettings,
  onOpenSafety,
  onSignOut,
  onToast,
}: ProfileTabProps) {
  const [name, setName] = useState(userProfile.name);
  const [phone, setPhone] = useState(userProfile.phone);
  const [zoneChoice, setZoneChoice] = useState<ChiangMaiZone | 'OTHER'>(
    userProfile.preferredZoneLabel ? 'OTHER' : userProfile.preferredZone || 'NIMMAN'
  );
  const [customZoneLabel, setCustomZoneLabel] = useState(userProfile.preferredZoneLabel || '');
  const [avatarPhotoData, setAvatarPhotoData] = useState(userProfile.avatarPhotoData || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(userProfile.name);
    setPhone(userProfile.phone);
    if (userProfile.preferredZoneLabel) {
      setZoneChoice('OTHER');
      setCustomZoneLabel(userProfile.preferredZoneLabel);
    } else {
      setZoneChoice(userProfile.preferredZone || 'NIMMAN');
      setCustomZoneLabel('');
    }
    setAvatarPhotoData(userProfile.avatarPhotoData || '');
  }, [userProfile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file, 220 * 1024, 720);
      setAvatarPhotoData(compressed);
      await updateUserProfile(userProfile.userId, { avatarPhotoData: compressed });
      onToast('อัปเดตรูปประจำตัวเรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : getFriendlyFirebaseError(err));
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    try {
      setAvatarPhotoData('');
      await updateUserProfile(userProfile.userId, { avatarPhotoData: '' });
      onToast('ลบรูปประจำตัวแล้ว');
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('กรุณากรอกชื่อหรือชื่อเล่น');
      return;
    }
    if (zoneChoice === 'OTHER' && !customZoneLabel.trim()) {
      setErrorMsg('กรุณาระบุชื่อโซนเชียงใหม่ที่สะดวก');
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile(userProfile.userId, {
        name: name.trim(),
        phone: phone.trim(),
        preferredZone: zoneChoice === 'OTHER' ? 'NIMMAN' : zoneChoice,
        preferredZoneLabel: zoneChoice === 'OTHER' ? customZoneLabel.trim() : '',
        avatarPhotoData,
      });
      onToast('บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (targetUid: string) => {
    try {
      await unblockUser(userProfile.userId, targetUid);
      onToast('ปลดบล็อกผู้ใช้เรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Profile & Avatar Editor */}
      <section className="lg:col-span-7 bg-white border border-[#FBCFE8] rounded-3xl p-5 sm:p-6 space-y-6">
        <div>
          <h1 className="font-display text-xl font-bold text-[#2D1623]">ตั้งค่าโปรไฟล์</h1>
          <p className="text-xs sm:text-sm text-[#6D495C] mt-0.5">
            ข้อมูลบัญชีนี้จะซิงก์กับแอป EnCnx Android แบบเรียลไทม์
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#E11D48]/30 text-sm text-[#E11D48]">
            {errorMsg}
          </div>
        )}

        {/* Avatar Section */}
        <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-[#FFF9FB] border border-[#FBCFE8]">
          {avatarPhotoData ? (
            <img
              src={avatarPhotoData}
              alt={userProfile.name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-full object-cover border-2 border-[#FBCFE8] shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-[#FFD6E5] text-[#2D1623] font-display font-bold text-2xl flex items-center justify-center border-2 border-[#FBCFE8] shrink-0">
              {getInitials(userProfile.name)}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-4 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>{uploadingAvatar ? 'กำลังอัปโหลด...' : 'เปลี่ยนรูปประจำตัว'}</span>
              </button>
              {avatarPhotoData && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="min-h-[42px] px-3 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#E11D48] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบรูป</span>
                </button>
              )}
            </div>
            <p className="text-xs text-[#6D495C]">
              รองรับไฟล์ภาพทุกชนิด บีบอัดอัตโนมัติไม่เกิน 220KB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="prof-name" className="block text-sm font-medium text-[#2D1623]">
              ชื่อ / ชื่อเล่น <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id="prof-name"
              type="text"
              maxLength={80}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prof-phone" className="block text-sm font-medium text-[#2D1623]">
              เบอร์โทรศัพท์
            </label>
            <input
              id="prof-phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
            />
          </div>

          {userProfile.email && (
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#6D495C]">อีเมลที่เชื่อมต่อ</span>
              <p className="text-sm text-[#2D1623]">{userProfile.email}</p>
            </div>
          )}

          {/* Zone Choice + Other */}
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
                  className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors truncate ${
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
                className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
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
                placeholder="ระบุชื่อโซนในเชียงใหม่ เช่น รวมโชค, แม่ริม"
                value={customZoneLabel}
                onChange={(e) => setCustomZoneLabel(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลส่วนตัว'}</span>
          </button>
        </form>
      </section>

      {/* Right: Talent Profile Shortcut, Safety & Sign Out */}
      <aside className="lg:col-span-5 space-y-4">
        {/* Talent Profile Settings Shortcut */}
        <div className="bg-white border border-[#FBCFE8] rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FFEAF1] text-[#DB2777] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[#2D1623]">
                  โปรไฟล์ผู้รับงาน
                </h2>
                <p className="text-xs text-[#6D495C] mt-0.5 leading-relaxed">
                  {myTalentProfile
                    ? `เปิดใช้งานอยู่ · เหมางาน ${formatBaht(myTalentProfile.sessionRate)} · ${
                        myTalentProfile.availableToday ? 'พร้อมรับงานวันนี้' : 'ปิดสถานะวันนี้'
                      }`
                    : 'ยังไม่ได้ตั้งค่าโปรไฟล์ผู้รับงาน กดเพื่อกรอกเรทค่าจ้าง ความสามารถ และเปิดรับงาน'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTalentSettings}
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-sm font-semibold flex items-center justify-between transition-colors"
          >
            <span>
              {myTalentProfile ? 'แก้ไขโปรไฟล์ผู้รับงาน / สวิตช์รับงานวันนี้' : 'สร้างโปรไฟล์ผู้รับงาน'}
            </span>
            <ChevronRight className="w-4 h-4 text-[#DB2777]" />
          </button>
        </div>

        {/* Blocked Users (only if any) */}
        {userProfile.blockedTalentIds && userProfile.blockedTalentIds.length > 0 && (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Ban className="w-4 h-4 text-[#E11D48]" />
              <h2 className="font-display text-sm font-semibold text-[#2D1623]">
                ผู้ใช้ที่บล็อกไว้ ({userProfile.blockedTalentIds.length})
              </h2>
            </div>
            <div className="space-y-2">
              {userProfile.blockedTalentIds.map((uid) => (
                <div
                  key={uid}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FFF9FB] border border-[#FFEAF1]"
                >
                  <span className="text-xs text-[#6D495C] truncate font-mono">{uid}</span>
                  <button
                    type="button"
                    onClick={() => handleUnblock(uid)}
                    className="min-h-[34px] px-3 rounded-lg bg-white border border-[#FBCFE8] text-xs font-medium text-[#2D1623] hover:bg-[#FFEAF1] shrink-0"
                  >
                    ปลดบล็อก
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Safety & Sign Out */}
        <div className="bg-white border border-[#FBCFE8] rounded-3xl p-3 space-y-1">
          <button
            type="button"
            onClick={onOpenSafety}
            className="w-full min-h-[48px] px-3.5 rounded-2xl text-left text-sm font-medium text-[#2D1623] hover:bg-[#FFF9FB] flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#DB2777]" />
              <span>เงื่อนไขความปลอดภัย EnCnx</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#6D495C]" />
          </button>

          <div className="border-t border-[#FFEAF1] my-1" />

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full min-h-[48px] px-3.5 rounded-2xl text-left text-sm font-semibold text-[#E11D48] hover:bg-[#FFEAF1] flex items-center gap-2.5 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
