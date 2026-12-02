import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Sparkles, X } from 'lucide-react';
import { saveTalentProfile } from '../lib/firestoreService';
import { compressImageToDataUrl, getFriendlyFirebaseError, getInitials } from '../lib/helpers';
import {
  CHIANG_MAI_ZONES,
  SUGGESTED_SKILLS,
  SUGGESTED_STYLES,
  TALENT_GENDERS,
  type ChiangMaiZone,
  type TalentGender,
  type TalentProfile,
  type UserProfile,
} from '../types';

interface TalentProfileModalProps {
  open: boolean;
  userProfile: UserProfile;
  existingTalent: TalentProfile | null;
  onClose: () => void;
  onToast: (message: string) => void;
}

export function TalentProfileModal({
  open,
  userProfile,
  existingTalent,
  onClose,
  onToast,
}: TalentProfileModalProps) {
  const [nickname, setNickname] = useState('');
  const [age, setAge] = useState(22);
  const [gender, setGender] = useState<TalentGender>('FEMALE');
  const [zones, setZones] = useState<ChiangMaiZone[]>(['NIMMAN']);
  const [customZoneLabel, setCustomZoneLabel] = useState('');
  const [styles, setStyles] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [hourlyRate, setHourlyRate] = useState(600);
  const [sessionRate, setSessionRate] = useState(2000);
  const [availableToday, setAvailableToday] = useState(true);
  const [bio, setBio] = useState('');
  const [customPhotoData, setCustomPhotoData] = useState('');
  const [accentIndex, setAccentIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (existingTalent) {
      setNickname(existingTalent.nickname || userProfile.name);
      setAge(existingTalent.age || 22);
      setGender(existingTalent.gender || 'FEMALE');
      setZones(existingTalent.zones?.length ? existingTalent.zones : ['NIMMAN']);
      setCustomZoneLabel(existingTalent.customZoneLabel || '');
      setStyles(existingTalent.styles || []);
      setSkills(existingTalent.skills || []);
      setHourlyRate(existingTalent.hourlyRate || 600);
      setSessionRate(existingTalent.sessionRate || 2000);
      setAvailableToday(Boolean(existingTalent.availableToday));
      setBio(existingTalent.bio || '');
      setCustomPhotoData(existingTalent.customPhotoData || userProfile.avatarPhotoData || '');
      setAccentIndex(existingTalent.accentIndex || 0);
    } else {
      setNickname(userProfile.name);
      setAge(22);
      setGender('FEMALE');
      setZones([userProfile.preferredZone || 'NIMMAN']);
      setCustomZoneLabel(userProfile.preferredZoneLabel || '');
      setStyles([]);
      setSkills([]);
      setHourlyRate(600);
      setSessionRate(2000);
      setAvailableToday(true);
      setBio('');
      setCustomPhotoData(userProfile.avatarPhotoData || '');
      setAccentIndex(0);
    }
    setErrorMsg('');
  }, [open, existingTalent, userProfile]);

  if (!open) return null;

  const toggleZone = (z: ChiangMaiZone) => {
    setZones((prev) => {
      if (prev.includes(z)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== z);
      }
      return [...prev, z];
    });
  };

  const toggleItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    val: string
  ) => {
    if (list.includes(val)) {
      setter(list.filter((x) => x !== val));
    } else if (list.length < 10) {
      setter([...list, val]);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file, 220 * 1024, 900);
      setCustomPhotoData(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!nickname.trim()) {
      setErrorMsg('กรุณากรอกชื่อเล่นสำหรับแสดงบนโปรไฟล์ผู้รับงาน');
      return;
    }
    if (age < 20 || age > 70) {
      setErrorMsg('ผู้รับงานต้องมีอายุ 20 ปีบริบูรณ์ขึ้นไป');
      return;
    }

    setSaving(true);
    try {
      await saveTalentProfile(userProfile.userId, existingTalent, {
        nickname,
        age,
        gender,
        zones,
        customZoneLabel,
        styles,
        skills,
        hourlyRate,
        sessionRate,
        availableToday,
        bio,
        customPhotoData,
        accentIndex,
      });
      onToast(
        existingTalent
          ? 'อัปเดตโปรไฟล์ผู้รับงานเรียบร้อยแล้ว'
          : 'เปิดใช้งานโปรไฟล์ผู้รับงานเรียบร้อยแล้ว'
      );
      onClose();
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2D1623]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white border border-[#FBCFE8] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#FBCFE8] mx-auto mt-3" />

        <div className="px-6 py-4 border-b border-[#FBCFE8] flex items-center justify-between bg-[#FFF9FB]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFEAF1] text-[#DB2777] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[#2D1623]">
                ตั้งค่าโปรไฟล์ผู้รับงาน
              </h2>
              <p className="text-xs text-[#6D495C]">
                {existingTalent
                  ? 'แก้ไขเรทค่าจ้าง ความสามารถ และสถานะรับงานวันนี้'
                  : 'สร้างโปรไฟล์เพื่อแสดงตัวตนในรายชื่อผู้รับงานฝั่งผู้จ้าง'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#E11D48]/30 text-sm text-[#E11D48]">
              {errorMsg}
            </div>
          )}

          {/* Photo + Availability Switch */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#FFF9FB] border border-[#FBCFE8]">
            <div className="flex items-center gap-3.5">
              {customPhotoData ? (
                <img
                  src={customPhotoData}
                  alt={nickname}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border border-[#FBCFE8] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#FFD6E5] text-[#2D1623] font-display font-bold text-xl flex items-center justify-center shrink-0">
                  {getInitials(nickname || userProfile.name)}
                </div>
              )}
              <div>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#DB2777] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>{uploading ? 'กำลังย่อรูป...' : 'อัปโหลดรูปโปรไฟล์ผู้รับงาน'}</span>
                </button>
                <p className="text-[11px] text-[#6D495C] mt-1">บีบอัดอัตโนมัติไม่เกิน 220KB</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer shrink-0">
              <span className="text-sm font-medium text-[#2D1623]">พร้อมรับงานวันนี้</span>
              <input
                type="checkbox"
                checked={availableToday}
                onChange={(e) => setAvailableToday(e.target.checked)}
                className="w-5 h-5 accent-[#DB2777]"
              />
            </label>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">
                ชื่อเล่นที่แสดง <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="text"
                maxLength={60}
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">อายุ (20+ ปี)</label>
              <input
                type="number"
                min={20}
                max={70}
                required
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>
          </div>

          {/* Gender */}
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#2D1623]">เพศ</span>
            <div className="grid grid-cols-4 gap-2">
              {TALENT_GENDERS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGender(g.value)}
                  className={`min-h-[40px] rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    gender === g.value
                      ? 'bg-[#DB2777] border-[#DB2777] text-white'
                      : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">
                เรทรายชั่วโมง (บาท/ชม.)
              </label>
              <input
                type="number"
                min={100}
                max={100000}
                step={50}
                required
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">
                เรทเหมางาน / คืน (บาท)
              </label>
              <input
                type="number"
                min={300}
                max={500000}
                step={100}
                required
                value={sessionRate}
                onChange={(e) => setSessionRate(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>
          </div>

          {/* Zones */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#2D1623]">
              โซนเชียงใหม่ที่รับงาน (เลือกได้หลายโซน)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHIANG_MAI_ZONES.map((z) => {
                const active = zones.includes(z.value);
                return (
                  <button
                    key={z.value}
                    type="button"
                    onClick={() => toggleZone(z.value)}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors truncate ${
                      active
                        ? 'bg-[#DB2777] border-[#DB2777] text-white'
                        : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                    }`}
                  >
                    {z.shortLabel}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              maxLength={80}
              placeholder="โซนเพิ่มเติมอื่นๆ (ไม่บังคับ เช่น รวมโชค, แม่ริม)"
              value={customZoneLabel}
              onChange={(e) => setCustomZoneLabel(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
            />
          </div>

          {/* Styles */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#2D1623]">สไตล์ของคุณ</span>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_STYLES.map((item) => {
                const active = styles.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(styles, setStyles, item)}
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#FFEAF1] border-[#DB2777] text-[#DB2777]'
                        : 'bg-white border-[#FBCFE8] text-[#6D495C] hover:bg-[#FFF9FB]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#2D1623]">ความสามารถพิเศษ</span>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SKILLS.map((item) => {
                const active = skills.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(skills, setSkills, item)}
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#FFEAF1] border-[#DB2777] text-[#DB2777]'
                        : 'bg-white border-[#FBCFE8] text-[#6D495C] hover:bg-[#FFF9FB]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#2D1623]">แนะนำตัวสั้นๆ</label>
            <textarea
              rows={3}
              maxLength={600}
              placeholder="เล่าสไตล์การคุย บุคลิก หรือเงื่อนไขที่อยากแจ้งให้ผู้จ้างทราบ"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full min-h-[48px] rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {saving
                ? 'กำลังบันทึกโปรไฟล์ผู้รับงาน...'
                : existingTalent
                  ? 'บันทึกการเปลี่ยนแปลง'
                  : 'บันทึกและเปิดโปรไฟล์ผู้รับงาน'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
