import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Expand,
  ImagePlus,
  Pencil,
  Send,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { closeSeekPost, createSeekPost, updateSeekPost } from '../lib/firestoreService';
import {
  compressImageToDataUrl,
  formatBaht,
  formatRelativeThaiTime,
  getFriendlyFirebaseError,
  getJobTypeShortLabel,
  getZoneLabel,
} from '../lib/helpers';
import {
  CHIANG_MAI_ZONES,
  JOB_TYPES,
  type ChiangMaiZone,
  type JobType,
  type SeekPost,
  type TalentProfile,
  type UserProfile,
} from '../types';

interface TalentSeekTabProps {
  userProfile: UserProfile;
  myTalentProfile: TalentProfile | null;
  mySeekPosts: SeekPost[];
  onOpenCompCard: (post: SeekPost, index?: number) => void;
  onToast: (message: string) => void;
}

export function TalentSeekTab({
  userProfile,
  myTalentProfile,
  mySeekPosts,
  onOpenCompCard,
  onToast,
}: TalentSeekTabProps) {
  const [editingPost, setEditingPost] = useState<SeekPost | null>(null);
  const [headline, setHeadline] = useState('');
  const [zoneChoice, setZoneChoice] = useState<ChiangMaiZone | 'OTHER'>(
    userProfile.preferredZone || 'NIMMAN'
  );
  const [customZoneLabel, setCustomZoneLabel] = useState(userProfile.preferredZoneLabel || '');
  const [availableTimeLabel, setAvailableTimeLabel] = useState('คืนนี้ 19:00 - 01:00 น.');
  const [jobTypes, setJobTypes] = useState<JobType[]>(['DRINK_COMPANION']);
  const [customTagLabel, setCustomTagLabel] = useState('');
  const [expectedRate, setExpectedRate] = useState<number>(
    myTalentProfile?.sessionRate || 2000
  );
  const [notes, setNotes] = useState('');
  const [availableNow, setAvailableNow] = useState(true);
  const [compCardPhotos, setCompCardPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingPost) {
      setHeadline(editingPost.headline);
      if (editingPost.customZoneLabel) {
        setZoneChoice('OTHER');
        setCustomZoneLabel(editingPost.customZoneLabel);
      } else {
        setZoneChoice(editingPost.zone);
        setCustomZoneLabel('');
      }
      setAvailableTimeLabel(editingPost.availableTimeLabel);
      setJobTypes(editingPost.jobTypes.length > 0 ? editingPost.jobTypes : ['DRINK_COMPANION']);
      setCustomTagLabel(editingPost.customTagLabel || '');
      setExpectedRate(editingPost.expectedRate);
      setNotes(editingPost.notes || '');
      setAvailableNow(Boolean(editingPost.availableNow));
      setCompCardPhotos(editingPost.compCardPhotos || []);
      setErrorMsg('');
    }
  }, [editingPost]);

  const resetForm = () => {
    setEditingPost(null);
    setHeadline('');
    setZoneChoice(userProfile.preferredZone || 'NIMMAN');
    setCustomZoneLabel(userProfile.preferredZoneLabel || '');
    setAvailableTimeLabel('คืนนี้ 19:00 - 01:00 น.');
    setJobTypes(['DRINK_COMPANION']);
    setCustomTagLabel('');
    setExpectedRate(myTalentProfile?.sessionRate || 2000);
    setNotes('');
    setAvailableNow(true);
    setCompCardPhotos([]);
    setErrorMsg('');
  };

  const toggleJobType = (jt: JobType) => {
    setJobTypes((prev) => {
      if (prev.includes(jt)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== jt);
      }
      return [...prev, jt];
    });
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 5 - compCardPhotos.length;
    if (remainingSlots <= 0) {
      setErrorMsg('อัปโหลดรูปคอมการ์ดได้สูงสุด 5 รูป');
      return;
    }

    setErrorMsg('');
    setUploadingPhoto(true);
    try {
      const selected = files.slice(0, remainingSlots);
      const compressed: string[] = [];
      for (const file of selected) {
        // Keep each comp card photo <= 140KB so up to 5 photos safely stay well under Firestore 1MB doc limit
        const dataUrl = await compressImageToDataUrl(file, 140 * 1024, 960);
        compressed.push(dataUrl);
      }
      setCompCardPhotos((prev) => [...prev, ...compressed].slice(0, 5));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถประมวลผลรูปภาพได้');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setCompCardPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!headline.trim()) {
      setErrorMsg('กรุณากรอกหัวข้อประกาศหางาน');
      return;
    }
    if (zoneChoice === 'OTHER' && !customZoneLabel.trim()) {
      setErrorMsg('กรุณาระบุโซนเชียงใหม่ที่สะดวก');
      return;
    }
    if (!availableTimeLabel.trim()) {
      setErrorMsg('กรุณาระบุช่วงเวลาที่ว่าง');
      return;
    }
    if (compCardPhotos.length < 1 || compCardPhotos.length > 5) {
      setErrorMsg('กรุณาอัปโหลดรูปคอมการ์ดอย่างน้อย 1 รูป (สูงสุด 5 รูป)');
      return;
    }
    if (expectedRate < 300 || expectedRate > 1000000) {
      setErrorMsg('กรุณาระบุเรทค่าตอบแทนที่คาดหวังให้ถูกต้อง');
      return;
    }

    const totalPhotoBytes = compCardPhotos.reduce((acc, s) => acc + new Blob([s]).size, 0);
    if (totalPhotoBytes > 860 * 1024) {
      setErrorMsg('ขนาดรวมรูปภาพสูงเกินไป กรุณาลดจำนวนรูปหรือเลือกรูปขนาดเล็กลง');
      return;
    }

    const displayName = myTalentProfile?.nickname || userProfile.name;
    const zoneEnum: ChiangMaiZone = zoneChoice === 'OTHER' ? 'NIMMAN' : zoneChoice;
    const zoneCustom = zoneChoice === 'OTHER' ? customZoneLabel.trim() : '';

    setSubmitting(true);
    try {
      if (editingPost) {
        await updateSeekPost(editingPost.id, {
          headline,
          zone: zoneEnum,
          customZoneLabel: zoneCustom,
          availableTimeLabel,
          jobTypes,
          customTagLabel,
          expectedRate,
          notes,
          compCardPhotos,
          availableNow,
        });
        onToast('บันทึกการแก้ไขประกาศหางานเรียบร้อยแล้ว');
        resetForm();
      } else {
        await createSeekPost(userProfile.userId, displayName, {
          headline,
          zone: zoneEnum,
          customZoneLabel: zoneCustom,
          availableTimeLabel,
          jobTypes,
          customTagLabel,
          expectedRate,
          notes,
          compCardPhotos,
          availableNow,
        });
        onToast('ลงประกาศหางานพร้อมรูปคอมการ์ดเรียบร้อยแล้ว');
        resetForm();
      }
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseOwnSeek = async (post: SeekPost) => {
    setClosingId(post.id);
    try {
      await closeSeekPost(post.id);
      onToast('ปิดประกาศหางานเรียบร้อยแล้ว');
      if (editingPost?.id === post.id) {
        resetForm();
      }
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setClosingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Seek Post Form */}
      <section className="lg:col-span-7 bg-white border border-[#FBCFE8] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-[#2D1623]">
              {editingPost ? 'แก้ไขประกาศหางาน' : 'โพสต์หางาน / ลงคอมการ์ด'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6D495C] mt-0.5">
              แสดงในแถบประกาศผู้รับงานหางานฝั่งผู้จ้างแบบเรียลไทม์ พร้อมอัปโหลดรูปคอมการ์ด 1–5 รูป
            </p>
          </div>
          {editingPost && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[40px] px-3 rounded-xl bg-[#FFEAF1] text-[#6D495C] hover:text-[#2D1623] text-xs font-medium inline-flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              <span>ยกเลิกแก้ไข</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#E11D48]/30 text-sm text-[#E11D48]">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Comp Card Photos Uploader (1-5 photos) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[#2D1623]">
                รูปคอมการ์ด (1–5 รูป) <span className="text-[#E11D48]">*</span>
              </label>
              <span className="text-xs text-[#6D495C] tabular-nums">
                {compCardPhotos.length} / 5 รูป
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {compCardPhotos.map((src, idx) => (
                <div
                  key={idx}
                  className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#FBCFE8] bg-[#FFEAF1]"
                >
                  <img
                    src={src}
                    alt={`รูปคอมการ์ดที่ ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#2D1623]/75 text-white text-[10px] font-medium">
                      ปก
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={`ลบรูปที่ ${idx + 1}`}
                    onClick={() => handleRemovePhoto(idx)}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 hover:bg-[#E11D48] text-white flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {compCardPhotos.length < 5 && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-[3/4] rounded-2xl border-2 border-dashed border-[#FBCFE8] hover:border-[#DB2777] bg-[#FFF9FB] hover:bg-[#FFEAF1]/60 flex flex-col items-center justify-center gap-1.5 text-[#6D495C] hover:text-[#DB2777] transition-colors"
                >
                  <ImagePlus className="w-5 h-5" />
                  <span className="text-[11px] font-medium">
                    {uploadingPhoto ? 'กำลังย่อ...' : 'เพิ่มรูป'}
                  </span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoSelect}
              className="hidden"
            />
            <p className="text-[11px] text-[#6D495C]">
              ระบบจะบีบอัดขนาดรูปภาพให้อัตโนมัติเพื่อความเร็วในการโหลดและซิงก์กับแอป Android
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="seek-headline" className="block text-sm font-medium text-[#2D1623]">
              หัวข้อประกาศ <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id="seek-headline"
              type="text"
              maxLength={120}
              required
              placeholder="เช่น ว่างคืนนี้โซนนิมมาน คุยสนุก ชงเหล้าเก่ง พร้อมไปหน้างาน"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
            />
          </div>

          {/* Zone + Other */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#2D1623]">โซนที่สะดวก</span>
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
                placeholder="ระบุโซนเชียงใหม่ที่สะดวก เช่น รวมโชค, แม่ริม"
                value={customZoneLabel}
                onChange={(e) => setCustomZoneLabel(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              />
            )}
          </div>

          {/* Job Types multi-select */}
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#2D1623]">
              ประเภทงานที่รับ (เลือกได้มากกว่า 1 อย่าง)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {JOB_TYPES.map((jt) => {
                const active = jobTypes.includes(jt.value);
                return (
                  <button
                    key={jt.value}
                    type="button"
                    onClick={() => toggleJobType(jt.value)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors text-left ${
                      active
                        ? 'bg-[#FFEAF1] border-[#DB2777] text-[#DB2777]'
                        : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                    }`}
                  >
                    {jt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="seek-time" className="block text-sm font-medium text-[#2D1623]">
                ช่วงเวลาที่ว่าง <span className="text-[#E11D48]">*</span>
              </label>
              <input
                id="seek-time"
                type="text"
                maxLength={80}
                required
                placeholder="เช่น คืนนี้ 19:00 - 01:00 น."
                value={availableTimeLabel}
                onChange={(e) => setAvailableTimeLabel(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="seek-rate" className="block text-sm font-medium text-[#2D1623]">
                เรทค่าตอบแทนที่คาดหวัง (บาท)
              </label>
              <input
                id="seek-rate"
                type="number"
                min={300}
                max={1000000}
                step={100}
                required
                value={expectedRate}
                onChange={(e) => setExpectedRate(Number(e.target.value))}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="seek-tag" className="block text-sm font-medium text-[#2D1623]">
              จุดเด่นสั้นๆ (ไม่บังคับ)
            </label>
            <input
              id="seek-tag"
              type="text"
              maxLength={60}
              placeholder="เช่น คุยอังกฤษได้, ไม่สูบบุหรี่, ถ่ายรูปสวย"
              value={customTagLabel}
              onChange={(e) => setCustomTagLabel(e.target.value)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="seek-notes" className="block text-sm font-medium text-[#2D1623]">
              รายละเอียดเพิ่มเติม
            </label>
            <textarea
              id="seek-notes"
              rows={3}
              maxLength={800}
              placeholder="แนะนำตัวสั้นๆ เงื่อนไขการรับงาน หรือเวลาเดินทาง"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] resize-none"
            />
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFF9FB] border border-[#FBCFE8] cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#2D1623]">พร้อมรับงานตอนนี้เลย</p>
              <p className="text-xs text-[#6D495C]">แสดงป้ายพร้อมรับงานบนการ์ดประกาศของคุณ</p>
            </div>
            <input
              type="checkbox"
              checked={availableNow}
              onChange={(e) => setAvailableNow(e.target.checked)}
              className="w-5 h-5 accent-[#DB2777]"
            />
          </label>

          <button
            type="submit"
            disabled={submitting || uploadingPhoto}
            className="w-full min-h-[50px] rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {editingPost ? <CheckCircle2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            <span>
              {submitting
                ? 'กำลังบันทึก...'
                : editingPost
                  ? 'บันทึกการแก้ไขประกาศหางาน'
                  : 'ลงประกาศหางานพร้อมคอมการ์ด'}
            </span>
          </button>
        </form>
      </section>

      {/* Right: Manage Own Active Seek Posts */}
      <section className="lg:col-span-5 space-y-3.5">
        <h2 className="font-display text-lg font-semibold text-[#2D1623]">
          ประกาศหางานของคุณ ({mySeekPosts.length})
        </h2>

        {mySeekPosts.length === 0 ? (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-8 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-[#EC4899] mx-auto" />
            <p className="text-sm font-medium text-[#2D1623]">ยังไม่มีประกาศหางานที่เปิดอยู่</p>
            <p className="text-xs text-[#6D495C]">
              อัปโหลดรูปคอมการ์ด 1–5 รูปเพื่อเริ่มรับงานจากผู้จ้างในเชียงใหม่
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {mySeekPosts.map((post) => (
              <article
                key={post.id}
                className={`bg-white border rounded-3xl overflow-hidden transition-colors ${
                  editingPost?.id === post.id ? 'border-[#DB2777]' : 'border-[#FBCFE8]'
                }`}
              >
                <div className="p-4 flex gap-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenCompCard(post, 0)}
                    className="relative w-20 h-24 rounded-2xl overflow-hidden border border-[#FBCFE8] bg-[#FFEAF1] shrink-0"
                  >
                    {post.compCardPhotos?.[0] ? (
                      <img
                        src={post.compCardPhotos[0]}
                        alt={post.headline}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] inline-flex items-center gap-0.5 tabular-nums">
                      <Expand className="w-2.5 h-2.5" />
                      {post.compCardPhotos?.length || 0}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-semibold text-sm text-[#2D1623] line-clamp-2">
                        {post.headline}
                      </h3>
                      <span className="font-display font-bold text-sm text-[#DB2777] tabular-nums shrink-0">
                        {formatBaht(post.expectedRate)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6D495C]">
                      {getZoneLabel(post.zone, post.customZoneLabel)} · {post.availableTimeLabel}
                    </p>
                    <p className="text-xs text-[#6D495C] truncate">
                      {post.jobTypes.map(getJobTypeShortLabel).join(' · ')} ·{' '}
                      {formatRelativeThaiTime(post.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPost(post)}
                    className="min-h-[40px] rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#DB2777]" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    disabled={closingId === post.id}
                    onClick={() => handleCloseOwnSeek(post)}
                    className="min-h-[40px] rounded-xl border border-[#E11D48]/35 bg-white hover:bg-[#FFEAF1] text-[#E11D48] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{closingId === post.id ? 'กำลังปิด...' : 'ปิดประกาศ'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
