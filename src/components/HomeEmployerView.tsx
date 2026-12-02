import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Expand,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatBaht,
  formatRelativeThaiTime,
  getGenderLabel,
  getInitials,
  getJobTypeLabel,
  getJobTypeShortLabel,
  getZoneLabel,
  getZoneShortLabel,
} from '../lib/helpers';
import {
  ACCENT_SWATCHES,
  CHIANG_MAI_ZONES,
  type ChiangMaiZone,
  type JobPost,
  type SeekPost,
  type TalentProfile,
} from '../types';
import type { BookingTarget } from './BookingSheet';

interface HomeEmployerViewProps {
  currentUid: string;
  seekPosts: SeekPost[];
  talents: TalentProfile[];
  myJobPosts: JobPost[];
  blockedIds: string[];
  loadingData: boolean;
  onOpenCompCard: (post: SeekPost, index?: number) => void;
  onChatWithTalent: (params: {
    talentUid: string;
    talentName: string;
    zone: ChiangMaiZone;
    initialMessage?: string;
  }) => void;
  onOpenBooking: (target: BookingTarget) => void;
  onEditJobPost: (post: JobPost) => void;
  onCloseJobPost: (post: JobPost) => Promise<void>;
  onGoCreateJobPost: () => void;
}

export function HomeEmployerView({
  currentUid,
  seekPosts,
  talents,
  myJobPosts,
  blockedIds,
  loadingData,
  onOpenCompCard,
  onChatWithTalent,
  onOpenBooking,
  onEditJobPost,
  onCloseJobPost,
  onGoCreateJobPost,
}: HomeEmployerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<ChiangMaiZone | 'ALL'>('ALL');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedTalent, setSelectedTalent] = useState<TalentProfile | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSeekPosts = useMemo(() => {
    return seekPosts.filter((post) => {
      if (blockedIds.includes(post.userId) || blockedIds.includes(post.talentId)) return false;
      if (selectedZone !== 'ALL' && post.zone !== selectedZone) return false;
      if (availableOnly && !post.availableNow) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        post.talentName,
        post.headline,
        post.customZoneLabel,
        post.customTagLabel,
        post.notes,
        getZoneLabel(post.zone, post.customZoneLabel),
        ...post.jobTypes.map(getJobTypeLabel),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [seekPosts, blockedIds, selectedZone, availableOnly, normalizedQuery]);

  const filteredTalents = useMemo(() => {
    return talents.filter((t) => {
      if (blockedIds.includes(t.userId)) return false;
      if (selectedZone !== 'ALL' && !t.zones.includes(selectedZone)) return false;
      if (availableOnly && !t.availableToday) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        t.nickname,
        t.bio,
        t.customZoneLabel,
        ...t.zones.map((z) => getZoneLabel(z)),
        ...t.styles,
        ...t.skills,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [talents, blockedIds, selectedZone, availableOnly, normalizedQuery]);

  const handleCloseOwnJob = async (post: JobPost) => {
    setClosingId(post.id);
    try {
      await onCloseJobPost(post);
    } finally {
      setClosingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Search & Zone Filter Bar */}
      <section className="bg-white border border-[#FBCFE8] rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6D495C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อน้อง สไตล์ ความสามารถ หรือโซนในเชียงใหม่..."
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
            onClick={() => setAvailableOnly((prev) => !prev)}
            className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
              availableOnly
                ? 'bg-[#DB2777] border-[#DB2777] text-white'
                : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#2D1623] hover:bg-[#FFEAF1]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>พร้อมรับงานวันนี้</span>
          </button>
        </div>

        {/* Zone Filter Buttons */}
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
      </section>

      {/* Section 1: Seek Posts (ผู้รับงานที่กำลังหางาน) */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#2D1623]">
              ประกาศผู้รับงานหางาน
            </h2>
            <p className="text-xs sm:text-sm text-[#6D495C]">
              กดที่รูปคอมการ์ดเพื่อดูภาพเต็มจอ ทักแชต หรือจองงานได้ทันที
            </p>
          </div>
          <span className="text-xs font-medium text-[#6D495C] tabular-nums whitespace-nowrap">
            {filteredSeekPosts.length} รายการ
          </span>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 rounded-3xl bg-white border border-[#FBCFE8] animate-pulse"
              />
            ))}
          </div>
        ) : filteredSeekPosts.length === 0 ? (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-8 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-[#EC4899] mx-auto" />
            <p className="text-sm font-medium text-[#2D1623]">
              ยังไม่มีประกาศผู้รับงานที่ตรงเงื่อนไขในขณะนี้
            </p>
            <p className="text-xs text-[#6D495C]">
              ลองเปลี่ยนโซนค้นหา หรือโพสต์ประกาศจ้างงานเพื่อให้ผู้รับงานทักเข้ามาหาคุณได้
            </p>
          </div>
        ) : (
          <div className="flex lg:grid lg:grid-cols-3 gap-4 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 lg:pb-0 no-scrollbar">
            {filteredSeekPosts.map((post) => {
              const coverPhoto = post.compCardPhotos?.[0] || '';
              const photoCount = post.compCardPhotos?.length || 0;
              const isOwner = post.userId === currentUid;

              return (
                <article
                  key={post.id}
                  className="snap-start shrink-0 w-[84vw] sm:w-[340px] lg:w-auto bg-white border border-[#FBCFE8] rounded-3xl overflow-hidden flex flex-col"
                >
                  {/* Cover Comp Card Image */}
                  <button
                    type="button"
                    onClick={() => onOpenCompCard(post, 0)}
                    className="relative aspect-[4/3] w-full bg-[#FFEAF1] overflow-hidden group text-left"
                  >
                    {coverPhoto ? (
                      <img
                        src={coverPhoto}
                        alt={post.talentName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FFEAF1] to-[#FFD6E5] text-[#2D1623] font-display text-3xl font-bold">
                        {getInitials(post.talentName)}
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#2D1623]/80 via-[#2D1623]/30 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      {post.availableNow ? (
                        <span className="px-2.5 py-1 rounded-lg bg-[#DB2777] text-white text-[11px] font-semibold">
                          พร้อมรับงานตอนนี้
                        </span>
                      ) : (
                        <span />
                      )}
                      {photoCount > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-black/55 text-white text-[11px] font-medium inline-flex items-center gap-1 tabular-nums">
                          <Expand className="w-3 h-3" />
                          <span>{photoCount} รูป</span>
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3 left-3.5 right-3.5 text-white flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-base truncate">
                          {post.talentName}
                        </p>
                        <p className="text-xs text-white/85 truncate">
                          {getZoneLabel(post.zone, post.customZoneLabel)} · {post.availableTimeLabel}
                        </p>
                      </div>
                      <p className="font-display font-bold text-base text-[#FFD6E5] tabular-nums shrink-0">
                        {formatBaht(post.expectedRate)}
                      </p>
                    </div>
                  </button>

                  {/* Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-[#2D1623] line-clamp-1">
                        {post.headline}
                      </h3>
                      <p className="text-xs text-[#6D495C] leading-relaxed">
                        {post.jobTypes.map(getJobTypeShortLabel).join(' · ')}
                        {post.customTagLabel ? ` · ${post.customTagLabel}` : ''}
                      </p>
                      {post.notes && (
                        <p className="text-xs text-[#6D495C] line-clamp-2 leading-relaxed">
                          {post.notes}
                        </p>
                      )}
                    </div>

                    {isOwner ? (
                      <p className="text-xs font-medium text-[#DB2777] pt-2 border-t border-[#FFEAF1]">
                        ประกาศหางานของคุณ
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#FFEAF1]">
                        <button
                          type="button"
                          onClick={() =>
                            onChatWithTalent({
                              talentUid: post.talentId || post.userId,
                              talentName: post.talentName,
                              zone: post.zone,
                              initialMessage: `สวัสดีครับ สนใจประกาศหางาน "${post.headline}" สะดวกคุยรายละเอียดไหมครับ?`,
                            })
                          }
                          className="min-h-[42px] px-3 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-[#DB2777]" />
                          <span>ทักแชต</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenBooking({
                              talentUid: post.talentId || post.userId,
                              talentName: post.talentName,
                              defaultZone: post.zone,
                              suggestedRate: post.expectedRate,
                              subtitle: post.headline,
                            })
                          }
                          className="min-h-[42px] px-3 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <CalendarCheck className="w-4 h-4" />
                          <span>จองงาน</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Active Talents Directory (รายชื่อผู้รับงาน) */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#2D1623]">
              รายชื่อผู้รับงานในเชียงใหม่
            </h2>
            <p className="text-xs sm:text-sm text-[#6D495C]">
              โปรไฟล์ผู้รับงานที่เปิดสถานะพร้อมให้บริการจริงในระบบ
            </p>
          </div>
          <span className="text-xs font-medium text-[#6D495C] tabular-nums whitespace-nowrap">
            {filteredTalents.length} คน
          </span>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 rounded-3xl bg-white border border-[#FBCFE8] animate-pulse"
              />
            ))}
          </div>
        ) : filteredTalents.length === 0 ? (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-8 text-center space-y-2">
            <Users className="w-7 h-7 text-[#EC4899] mx-auto" />
            <p className="text-sm font-medium text-[#2D1623]">
              ยังไม่มีรายชื่อผู้รับงานในโซนหรือเงื่อนไขที่เลือก
            </p>
            <p className="text-xs text-[#6D495C]">
              ข้อมูลทั้งหมดดึงแบบเรียลไทม์จากผู้รับงานที่ลงทะเบียนโปรไฟล์ในระบบ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTalents.map((talent) => {
              const swatch = ACCENT_SWATCHES[(talent.accentIndex || 0) % ACCENT_SWATCHES.length];
              const isOwner = talent.userId === currentUid;
              const zoneText = talent.zones
                .map((z) => getZoneShortLabel(z))
                .concat(talent.customZoneLabel ? [talent.customZoneLabel] : [])
                .join(' · ');

              return (
                <article
                  key={talent.id}
                  className="bg-white border border-[#FBCFE8] rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[#EC4899] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTalent(talent)}
                    className="text-left space-y-3 focus-visible:outline-none"
                  >
                    <div className="flex items-start gap-3.5">
                      {talent.customPhotoData ? (
                        <img
                          src={talent.customPhotoData}
                          alt={talent.nickname}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-2xl object-cover border border-[#FBCFE8] shrink-0"
                        />
                      ) : (
                        <div
                          className={`w-16 h-16 rounded-2xl ${swatch.bg} ${swatch.text} border ${swatch.border} font-display font-bold text-lg flex items-center justify-center shrink-0`}
                        >
                          {getInitials(talent.nickname)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-semibold text-base text-[#2D1623] truncate">
                            {talent.nickname}
                          </h3>
                          {talent.availableToday && (
                            <span className="text-[11px] font-semibold text-[#DB2777] whitespace-nowrap shrink-0">
                              ว่างวันนี้
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6D495C]">
                          อายุ {talent.age} ปี · {getGenderLabel(talent.gender)}
                          {talent.reviewCount > 0 ? ` · ${talent.rating.toFixed(1)} (${talent.reviewCount})` : ''}
                        </p>
                        <p className="text-xs text-[#6D495C] truncate flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#EC4899] shrink-0" />
                          <span className="truncate">{zoneText}</span>
                        </p>
                      </div>
                    </div>

                    {talent.bio && (
                      <p className="text-xs text-[#6D495C] line-clamp-2 leading-relaxed">
                        {talent.bio}
                      </p>
                    )}

                    {(talent.styles.length > 0 || talent.skills.length > 0) && (
                      <p className="text-xs text-[#2D1623]/80 line-clamp-1">
                        {[...talent.styles, ...talent.skills].join(' · ')}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-[#FFEAF1] text-xs">
                      <span className="text-[#6D495C]">
                        รายชม.{' '}
                        <strong className="text-[#2D1623] font-semibold tabular-nums">
                          {formatBaht(talent.hourlyRate)}
                        </strong>
                      </span>
                      <span className="text-[#6D495C]">
                        เหมางาน{' '}
                        <strong className="text-[#DB2777] font-semibold tabular-nums">
                          {formatBaht(talent.sessionRate)}
                        </strong>
                      </span>
                    </div>
                  </button>

                  {isOwner ? (
                    <p className="text-xs font-medium text-[#DB2777] text-center py-1">
                      โปรไฟล์ผู้รับงานของคุณ
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onChatWithTalent({
                            talentUid: talent.userId,
                            talentName: talent.nickname,
                            zone: talent.zones[0] || 'NIMMAN',
                            initialMessage: `สวัสดีครับ สนใจสอบถามคิวว่างของคุณ ${talent.nickname} ครับ`,
                          })
                        }
                        className="min-h-[42px] px-3 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4 text-[#DB2777]" />
                        <span>ทักแชต</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenBooking({
                            talentUid: talent.userId,
                            talentName: talent.nickname,
                            defaultZone: talent.zones[0] || 'NIMMAN',
                            suggestedRate: talent.sessionRate || talent.hourlyRate,
                            subtitle: zoneText,
                          })
                        }
                        className="min-h-[42px] px-3 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <CalendarCheck className="w-4 h-4" />
                        <span>จองงาน</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Own Open Job Posts Management */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#2D1623]">
              โพสต์จ้างงานของคุณที่เปิดอยู่
            </h2>
            <p className="text-xs sm:text-sm text-[#6D495C]">
              แก้ไขรายละเอียดหรือปิดงานได้เฉพาะเจ้าของโพสต์
            </p>
          </div>
          <button
            type="button"
            onClick={onGoCreateJobPost}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>โพสต์จ้างงาน</span>
          </button>
        </div>

        {myJobPosts.length === 0 ? (
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-6 text-center space-y-2">
            <p className="text-sm font-medium text-[#2D1623]">คุณยังไม่มีประกาศจ้างงานที่เปิดอยู่</p>
            <p className="text-xs text-[#6D495C]">
              กดปุ่ม "โพสต์จ้างงาน" เพื่อประกาศหาน้องเอนเตอร์เทนหรือเพื่อนดื่มในโซนที่ต้องการ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myJobPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#FBCFE8] rounded-3xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-semibold text-base text-[#2D1623] truncate">
                        {post.venueName}
                      </h3>
                      {post.urgent && (
                        <span className="text-xs font-semibold text-[#E11D48] whitespace-nowrap shrink-0">
                          งานด่วน
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6D495C] mt-0.5">
                      {getZoneLabel(post.zone)} · {getJobTypeLabel(post.jobType)} ·{' '}
                      {post.headcountNeeded} คน
                    </p>
                  </div>
                  <p className="font-display font-bold text-base text-[#DB2777] tabular-nums shrink-0">
                    {formatBaht(post.budgetAmount)}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#6D495C]">
                  <Clock className="w-3.5 h-3.5 text-[#EC4899] shrink-0" />
                  <span>{post.dateTimeLabel}</span>
                  <span>·</span>
                  <span>{formatRelativeThaiTime(post.createdAt)}</span>
                </div>

                {post.notes && (
                  <p className="text-xs text-[#2D1623]/80 leading-relaxed line-clamp-2">
                    {post.notes}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#FFEAF1]">
                  <button
                    type="button"
                    onClick={() => onEditJobPost(post)}
                    className="min-h-[42px] px-3 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#DB2777]" />
                    <span>แก้ไขโพสต์</span>
                  </button>
                  <button
                    type="button"
                    disabled={closingId === post.id}
                    onClick={() => handleCloseOwnJob(post)}
                    className="min-h-[42px] px-3 rounded-xl border border-[#E11D48]/35 bg-white hover:bg-[#FFEAF1] text-[#E11D48] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{closingId === post.id ? 'กำลังปิดงาน...' : 'ปิดงาน'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Talent Detail Modal */}
      {selectedTalent && (
        <div
          className="fixed inset-0 z-50 bg-[#2D1623]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedTalent(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white border border-[#FBCFE8] rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#FBCFE8] mx-auto mt-3" />
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#FBCFE8]">
              <h3 className="font-display text-base font-semibold text-[#2D1623]">
                โปรไฟล์ผู้รับงาน
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTalent(null)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="flex items-center gap-4">
                {selectedTalent.customPhotoData ? (
                  <img
                    src={selectedTalent.customPhotoData}
                    alt={selectedTalent.nickname}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-2xl object-cover border border-[#FBCFE8] shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-[#FFEAF1] text-[#DB2777] font-display font-bold text-2xl flex items-center justify-center shrink-0">
                    {getInitials(selectedTalent.nickname)}
                  </div>
                )}
                <div className="space-y-1 min-w-0">
                  <h4 className="font-display text-xl font-bold text-[#2D1623] truncate">
                    {selectedTalent.nickname}
                  </h4>
                  <p className="text-sm text-[#6D495C]">
                    อายุ {selectedTalent.age} ปี · {getGenderLabel(selectedTalent.gender)}
                  </p>
                  {selectedTalent.availableToday && (
                    <p className="text-xs font-semibold text-[#DB2777]">พร้อมรับงานวันนี้</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#FFF9FB] border border-[#FBCFE8]">
                <div>
                  <p className="text-xs text-[#6D495C]">เรทรายชั่วโมง</p>
                  <p className="font-display text-lg font-bold text-[#2D1623] tabular-nums mt-0.5">
                    {formatBaht(selectedTalent.hourlyRate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6D495C]">เรทเหมางาน</p>
                  <p className="font-display text-lg font-bold text-[#DB2777] tabular-nums mt-0.5">
                    {formatBaht(selectedTalent.sessionRate)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#6D495C]">โซนที่สะดวก</p>
                <p className="text-sm text-[#2D1623]">
                  {selectedTalent.zones
                    .map((z) => getZoneLabel(z))
                    .concat(selectedTalent.customZoneLabel ? [selectedTalent.customZoneLabel] : [])
                    .join(' · ')}
                </p>
              </div>

              {selectedTalent.bio && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#6D495C]">แนะนำตัว</p>
                  <p className="text-sm text-[#2D1623] leading-relaxed">{selectedTalent.bio}</p>
                </div>
              )}

              {selectedTalent.styles.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#6D495C]">สไตล์</p>
                  <p className="text-sm text-[#2D1623]">{selectedTalent.styles.join(' · ')}</p>
                </div>
              )}

              {selectedTalent.skills.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#6D495C]">ความสามารถ</p>
                  <p className="text-sm text-[#2D1623]">{selectedTalent.skills.join(' · ')}</p>
                </div>
              )}
            </div>

            {selectedTalent.userId !== currentUid && (
              <div className="p-4 border-t border-[#FBCFE8] bg-[#FFF9FB] grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedTalent;
                    setSelectedTalent(null);
                    onChatWithTalent({
                      talentUid: target.userId,
                      talentName: target.nickname,
                      zone: target.zones[0] || 'NIMMAN',
                      initialMessage: `สวัสดีครับ สนใจสอบถามคิวว่างของคุณ ${target.nickname} ครับ`,
                    });
                  }}
                  className="min-h-[46px] rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#DB2777]" />
                  <span>ทักแชต</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedTalent;
                    setSelectedTalent(null);
                    onOpenBooking({
                      talentUid: target.userId,
                      talentName: target.nickname,
                      defaultZone: target.zones[0] || 'NIMMAN',
                      suggestedRate: target.sessionRate || target.hourlyRate,
                    });
                  }}
                  className="min-h-[46px] rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>จองงาน</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
