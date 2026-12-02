import { useMemo, useState } from 'react';
import {
  Briefcase,
  Clock,
  Flame,
  MapPin,
  MessageCircle,
  Pencil,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatBaht,
  formatRelativeThaiTime,
  getJobTypeLabel,
  getJobTypeShortLabel,
  getZoneLabel,
} from '../lib/helpers';
import {
  CHIANG_MAI_ZONES,
  JOB_TYPES,
  type ChiangMaiZone,
  type JobPost,
  type JobType,
} from '../types';

interface HomeTalentViewProps {
  currentUid: string;
  jobPosts: JobPost[];
  blockedIds: string[];
  loadingData: boolean;
  onInterestChat: (post: JobPost) => Promise<void>;
  onEditJobPost: (post: JobPost) => void;
  onCloseJobPost: (post: JobPost) => Promise<void>;
}

export function HomeTalentView({
  currentUid,
  jobPosts,
  blockedIds,
  loadingData,
  onInterestChat,
  onEditJobPost,
  onCloseJobPost,
}: HomeTalentViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<ChiangMaiZone | 'ALL'>('ALL');
  const [selectedJobType, setSelectedJobType] = useState<JobType | 'ALL'>('ALL');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredJobs = useMemo(() => {
    return jobPosts.filter((post) => {
      if (blockedIds.includes(post.userId)) return false;
      if (selectedZone !== 'ALL' && post.zone !== selectedZone) return false;
      if (selectedJobType !== 'ALL' && post.jobType !== selectedJobType) return false;
      if (urgentOnly && !post.urgent) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        post.venueName,
        post.employerName,
        post.dateTimeLabel,
        post.notes,
        getZoneLabel(post.zone),
        getJobTypeLabel(post.jobType),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [jobPosts, blockedIds, selectedZone, selectedJobType, urgentOnly, normalizedQuery]);

  const handleInterest = async (post: JobPost) => {
    setBusyPostId(post.id);
    try {
      await onInterestChat(post);
    } finally {
      setBusyPostId(null);
    }
  };

  const handleClose = async (post: JobPost) => {
    setBusyPostId(post.id);
    try {
      await onCloseJobPost(post);
    } finally {
      setBusyPostId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar (matching Employer Home style) */}
      <section className="bg-white border border-[#FBCFE8] rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6D495C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อร้าน โซนเชียงใหม่ ผู้จ้าง หรือรายละเอียดงาน..."
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] placeholder:text-[#6D495C]/65 focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="ล้างคำค้นหา"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setUrgentOnly((prev) => !prev)}
            className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
              urgentOnly
                ? 'bg-[#E11D48] border-[#E11D48] text-white'
                : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>เฉพาะงานด่วน</span>
          </button>
        </div>

        {/* Zone Filter Row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedZone('ALL')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedZone === 'ALL'
                ? 'bg-[#DB2777] text-white'
                : 'bg-[#FFEAF1] text-[#6D495C] hover:text-[#2D1623]'
            }`}
          >
            ทุกโซนเชียงใหม่
          </button>
          {CHIANG_MAI_ZONES.map((z) => (
            <button
              key={z.value}
              type="button"
              onClick={() => setSelectedZone(z.value)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedZone === z.value
                  ? 'bg-[#DB2777] text-white'
                  : 'bg-[#FFEAF1] text-[#6D495C] hover:text-[#2D1623]'
              }`}
            >
              {z.shortLabel}
            </button>
          ))}
        </div>

        {/* Job Type Filter Row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 border-t border-[#FFEAF1]">
          <button
            type="button"
            onClick={() => setSelectedJobType('ALL')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedJobType === 'ALL'
                ? 'bg-[#2D1623] text-white'
                : 'bg-[#FFF9FB] border border-[#FBCFE8] text-[#6D495C] hover:text-[#2D1623]'
            }`}
          >
            ทุกประเภทงาน
          </button>
          {JOB_TYPES.map((jt) => (
            <button
              key={jt.value}
              type="button"
              onClick={() => setSelectedJobType(jt.value)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedJobType === jt.value
                  ? 'bg-[#2D1623] text-white'
                  : 'bg-[#FFF9FB] border border-[#FBCFE8] text-[#6D495C] hover:text-[#2D1623]'
              }`}
            >
              {getJobTypeShortLabel(jt.value)}
            </button>
          ))}
        </div>
      </section>

      {/* Open Job Posts Feed */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#2D1623]">
              ประกาศจ้างงานที่เปิดรับอยู่
            </h2>
            <p className="text-xs sm:text-sm text-[#6D495C]">
              อัปเดตสดจากผู้จ้างในจังหวัดเชียงใหม่ กดทักแชตเพื่อเสนอตัวรับงานได้ทันที
            </p>
          </div>
          <span className="text-xs font-medium text-[#6D495C] tabular-nums whitespace-nowrap">
            {filteredJobs.length} งาน
          </span>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-48 rounded-3xl bg-white border border-[#FBCFE8] animate-pulse"
              />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-10 text-center space-y-2">
            <Briefcase className="w-8 h-8 text-[#EC4899] mx-auto" />
            <p className="text-sm font-medium text-[#2D1623]">
              ยังไม่มีประกาศจ้างงานที่ตรงกับตัวกรองในตอนนี้
            </p>
            <p className="text-xs text-[#6D495C]">
              ลองเลือก "ทุกโซนเชียงใหม่" หรือไปที่แท็บ "รับงาน" เพื่อโพสต์คอมการ์ดหางานของคุณ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredJobs.map((post) => {
              const isOwner = post.userId === currentUid;
              const isBusy = busyPostId === post.id;

              return (
                <article
                  key={post.id}
                  className="bg-white border border-[#FBCFE8] rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-[#EC4899] transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-semibold text-base text-[#2D1623] truncate">
                            {post.venueName}
                          </h3>
                          {post.urgent && (
                            <span className="text-xs font-semibold text-[#E11D48] whitespace-nowrap shrink-0">
                              ด่วน
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6D495C]">
                          โดย <span className="font-medium text-[#2D1623]">{post.employerName}</span> ·{' '}
                          {formatRelativeThaiTime(post.createdAt)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display font-bold text-lg text-[#DB2777] tabular-nums leading-tight">
                          {formatBaht(post.budgetAmount)}
                        </p>
                        <p className="text-[11px] text-[#6D495C]">งบประมาณ</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#2D1623]">
                      <span className="inline-flex items-center gap-1 text-[#6D495C]">
                        <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
                        <span className="text-[#2D1623] font-medium">{getZoneLabel(post.zone)}</span>
                      </span>
                      <span aria-hidden="true" className="text-[#FBCFE8]">
                        ·
                      </span>
                      <span>{getJobTypeLabel(post.jobType)}</span>
                      <span aria-hidden="true" className="text-[#FBCFE8]">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-[#EC4899]" />
                        <span>ต้องการ {post.headcountNeeded} คน</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#6D495C]">
                      <Clock className="w-3.5 h-3.5 text-[#EC4899] shrink-0" />
                      <span>{post.dateTimeLabel}</span>
                    </div>

                    {post.notes && (
                      <p className="text-sm text-[#6D495C] leading-relaxed bg-[#FFF9FB] border border-[#FFEAF1] rounded-2xl p-3">
                        {post.notes}
                      </p>
                    )}
                  </div>

                  {isOwner ? (
                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#FFEAF1]">
                      <button
                        type="button"
                        onClick={() => onEditJobPost(post)}
                        className="min-h-[44px] px-3 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#DB2777]" />
                        <span>แก้ไขโพสต์</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleClose(post)}
                        className="min-h-[44px] px-3 rounded-xl border border-[#E11D48]/35 bg-white hover:bg-[#FFEAF1] text-[#E11D48] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isBusy ? 'กำลังปิดงาน...' : 'ปิดงาน'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-[#FFEAF1]">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleInterest(post)}
                        className="w-full min-h-[46px] px-4 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{isBusy ? 'กำลังเปิดห้องแชต...' : 'ทักแชตสนใจงาน'}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
