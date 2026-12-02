import { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Flame,
  Pencil,
  Send,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { createJobPost, updateJobPost } from '../lib/firestoreService';
import {
  formatBaht,
  formatRelativeThaiTime,
  getFriendlyFirebaseError,
  getJobTypeLabel,
  getZoneLabel,
} from '../lib/helpers';
import {
  CHIANG_MAI_ZONES,
  JOB_TYPES,
  type ChiangMaiZone,
  type JobPost,
  type JobType,
  type UserProfile,
} from '../types';

interface EmployerPostTabProps {
  userProfile: UserProfile;
  myJobPosts: JobPost[];
  editingPost: JobPost | null;
  onCancelEdit: () => void;
  onSelectEdit: (post: JobPost) => void;
  onCloseJobPost: (post: JobPost) => Promise<void>;
  onToast: (message: string) => void;
}

export function EmployerPostTab({
  userProfile,
  myJobPosts,
  editingPost,
  onCancelEdit,
  onSelectEdit,
  onCloseJobPost,
  onToast,
}: EmployerPostTabProps) {
  const [venueName, setVenueName] = useState('');
  const [zone, setZone] = useState<ChiangMaiZone>(userProfile.preferredZone || 'NIMMAN');
  const [dateTimeLabel, setDateTimeLabel] = useState('คืนนี้ 20:00 - 24:00 น.');
  const [jobType, setJobType] = useState<JobType>('DRINK_COMPANION');
  const [headcountNeeded, setHeadcountNeeded] = useState<number>(1);
  const [budgetAmount, setBudgetAmount] = useState<number>(2000);
  const [notes, setNotes] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (editingPost) {
      setVenueName(editingPost.venueName);
      setZone(editingPost.zone);
      setDateTimeLabel(editingPost.dateTimeLabel);
      setJobType(editingPost.jobType);
      setHeadcountNeeded(editingPost.headcountNeeded);
      setBudgetAmount(editingPost.budgetAmount);
      setNotes(editingPost.notes || '');
      setUrgent(Boolean(editingPost.urgent));
      setErrorMsg('');
    }
  }, [editingPost]);

  const resetForm = () => {
    setVenueName('');
    setZone(userProfile.preferredZone || 'NIMMAN');
    setDateTimeLabel('คืนนี้ 20:00 - 24:00 น.');
    setJobType('DRINK_COMPANION');
    setHeadcountNeeded(1);
    setBudgetAmount(2000);
    setNotes('');
    setUrgent(false);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!venueName.trim()) {
      setErrorMsg('กรุณากรอกชื่อร้านหรือสถานที่นัดหมาย');
      return;
    }
    if (!dateTimeLabel.trim()) {
      setErrorMsg('กรุณาระบุวันและเวลา');
      return;
    }
    if (headcountNeeded < 1 || headcountNeeded > 10) {
      setErrorMsg('จำนวนคนต้องอยู่ระหว่าง 1 ถึง 10 คน');
      return;
    }
    if (budgetAmount < 500 || budgetAmount > 1000000) {
      setErrorMsg('งบประมาณต้องอยู่ระหว่าง 500 ถึง 1,000,000 บาท');
      return;
    }

    setSubmitting(true);
    try {
      if (editingPost) {
        await updateJobPost(editingPost.id, {
          venueName,
          zone,
          dateTimeLabel,
          jobType,
          headcountNeeded,
          budgetAmount,
          notes,
          urgent,
        });
        onToast('บันทึกการแก้ไขประกาศจ้างงานเรียบร้อยแล้ว');
        onCancelEdit();
        resetForm();
      } else {
        await createJobPost(userProfile.userId, userProfile.name, {
          venueName,
          zone,
          dateTimeLabel,
          jobType,
          headcountNeeded,
          budgetAmount,
          notes,
          urgent,
        });
        onToast('ลงประกาศจ้างงานเรียบร้อยแล้ว');
        resetForm();
      }
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async (post: JobPost) => {
    setClosingId(post.id);
    try {
      await onCloseJobPost(post);
      if (editingPost?.id === post.id) {
        onCancelEdit();
        resetForm();
      }
    } finally {
      setClosingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Job Post Form */}
      <section className="lg:col-span-7 bg-white border border-[#FBCFE8] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-[#2D1623]">
              {editingPost ? 'แก้ไขประกาศจ้างงาน' : 'สร้างประกาศจ้างงาน'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6D495C] mt-0.5">
              โพสต์จะแสดงในหน้าหางานแบบเรียลไทม์ทั้งบนเว็บและแอป Android
            </p>
          </div>
          {editingPost && (
            <button
              type="button"
              onClick={() => {
                onCancelEdit();
                resetForm();
              }}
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
          <div className="space-y-1.5">
            <label htmlFor="job-venue" className="block text-sm font-medium text-[#2D1623]">
              ชื่อร้าน / สถานที่นัดหมายในเชียงใหม่ <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id="job-venue"
              type="text"
              maxLength={120}
              required
              placeholder="เช่น โซนนิมมาน ซอย 9, ท่าช้าง คาเฟ่, ร้านอาหารริมปิง"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#2D1623]">โซนเชียงใหม่</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHIANG_MAI_ZONES.map((z) => (
                <button
                  key={z.value}
                  type="button"
                  onClick={() => setZone(z.value)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors truncate ${
                    zone === z.value
                      ? 'bg-[#DB2777] border-[#DB2777] text-white'
                      : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                  }`}
                >
                  {z.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#2D1623]">ประเภทงาน</span>
            <div className="grid grid-cols-2 gap-2">
              {JOB_TYPES.map((jt) => (
                <button
                  key={jt.value}
                  type="button"
                  onClick={() => setJobType(jt.value)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors text-left ${
                    jobType === jt.value
                      ? 'bg-[#FFEAF1] border-[#DB2777] text-[#DB2777]'
                      : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
                  }`}
                >
                  {jt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="job-datetime" className="block text-sm font-medium text-[#2D1623]">
              วันและเวลา <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id="job-datetime"
              type="text"
              maxLength={80}
              required
              placeholder="เช่น คืนนี้ 20:00 - 24:00 น. หรือ ศุกร์นี้ 19:30 น."
              value={dateTimeLabel}
              onChange={(e) => setDateTimeLabel(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="job-headcount" className="block text-sm font-medium text-[#2D1623]">
                จำนวนคนที่ต้องการ (1–10 คน)
              </label>
              <input
                id="job-headcount"
                type="number"
                min={1}
                max={10}
                required
                value={headcountNeeded}
                onChange={(e) => setHeadcountNeeded(Number(e.target.value))}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="job-budget" className="block text-sm font-medium text-[#2D1623]">
                งบประมาณ (500 – 1,000,000 บาท)
              </label>
              <input
                id="job-budget"
                type="number"
                min={500}
                max={1000000}
                step={100}
                required
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(Number(e.target.value))}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="job-notes" className="block text-sm font-medium text-[#2D1623]">
              รายละเอียดเพิ่มเติม / สไตล์ที่ต้องการ
            </label>
            <textarea
              id="job-notes"
              rows={3}
              maxLength={800}
              placeholder="เช่น คุยสนุก นั่งชิลฟังเพลง ไม่บังคับดื่ม มีอาหารเครื่องดื่มให้ฟรี"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] resize-none"
            />
          </div>

          {/* Urgent Toggle */}
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFF9FB] border border-[#FBCFE8] cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Flame className={`w-5 h-5 ${urgent ? 'text-[#E11D48]' : 'text-[#6D495C]'}`} />
              <div>
                <p className="text-sm font-medium text-[#2D1623]">ปักหมุดงานด่วน</p>
                <p className="text-xs text-[#6D495C]">แสดงโดดเด่นเพื่อให้ผู้รับงานที่ว่างเห็นก่อน</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={urgent}
              onChange={(e) => setUrgent(e.target.checked)}
              className="w-5 h-5 accent-[#E11D48]"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {editingPost ? <CheckCircle2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            <span>
              {submitting
                ? 'กำลังบันทึก...'
                : editingPost
                  ? 'บันทึกการแก้ไขประกาศ'
                  : 'ลงประกาศจ้างงานทันที'}
            </span>
          </button>
        </form>
      </section>

      {/* Right: Manage Own Open Job Posts */}
      <section className="lg:col-span-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#2D1623]">
            ประกาศจ้างงานของคุณ ({myJobPosts.length})
          </h2>
        </div>

        {myJobPosts.length === 0 ? (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-8 text-center space-y-2">
            <Briefcase className="w-7 h-7 text-[#EC4899] mx-auto" />
            <p className="text-sm font-medium text-[#2D1623]">ยังไม่มีประกาศที่เปิดอยู่</p>
            <p className="text-xs text-[#6D495C]">
              กรอกฟอร์มเพื่อโพสต์ประกาศหาน้องเอนเตอร์เทนหรือเพื่อนดื่มในเชียงใหม่
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myJobPosts.map((post) => (
              <article
                key={post.id}
                className={`bg-white border rounded-3xl p-4 space-y-3 transition-colors ${
                  editingPost?.id === post.id ? 'border-[#DB2777]' : 'border-[#FBCFE8]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-semibold text-sm text-[#2D1623] truncate">
                        {post.venueName}
                      </h3>
                      {post.urgent && (
                        <span className="text-[11px] font-semibold text-[#E11D48] shrink-0">
                          ด่วน
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6D495C] mt-0.5">
                      {getZoneLabel(post.zone)} · {getJobTypeLabel(post.jobType)}
                    </p>
                  </div>
                  <span className="font-display font-bold text-sm text-[#DB2777] tabular-nums shrink-0">
                    {formatBaht(post.budgetAmount)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6D495C]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#EC4899]" />
                    {post.dateTimeLabel}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-[#EC4899]" />
                    {post.headcountNeeded} คน
                  </span>
                  <span>·</span>
                  <span>{formatRelativeThaiTime(post.createdAt)}</span>
                </div>

                {post.notes && (
                  <p className="text-xs text-[#6D495C] line-clamp-2">{post.notes}</p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#FFEAF1]">
                  <button
                    type="button"
                    onClick={() => onSelectEdit(post)}
                    className="min-h-[40px] rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#DB2777]" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    disabled={closingId === post.id}
                    onClick={() => handleClose(post)}
                    className="min-h-[40px] rounded-xl border border-[#E11D48]/35 bg-white hover:bg-[#FFEAF1] text-[#E11D48] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{closingId === post.id ? 'กำลังปิด...' : 'ปิดงาน'}</span>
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
