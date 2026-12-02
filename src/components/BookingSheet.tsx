import { useEffect, useState } from 'react';
import { CalendarCheck, X } from 'lucide-react';
import { formatBaht, getJobTypeLabel, getZoneLabel } from '../lib/helpers';
import { CHIANG_MAI_ZONES, JOB_TYPES, type ChiangMaiZone, type JobType } from '../types';

export interface BookingTarget {
  talentUid: string;
  talentName: string;
  defaultZone: ChiangMaiZone;
  suggestedRate?: number;
  subtitle?: string;
}

interface BookingSheetProps {
  target: BookingTarget | null;
  onClose: () => void;
  onConfirmBooking: (details: {
    target: BookingTarget;
    venueName: string;
    zone: ChiangMaiZone;
    dateTimeLabel: string;
    jobType: JobType;
    offerBudget: number;
    note: string;
  }) => Promise<void>;
}

export function BookingSheet({ target, onClose, onConfirmBooking }: BookingSheetProps) {
  const [venueName, setVenueName] = useState('');
  const [zone, setZone] = useState<ChiangMaiZone>(target?.defaultZone || 'NIMMAN');
  const [dateTimeLabel, setDateTimeLabel] = useState('คืนนี้ 20:00 - 24:00 น.');
  const [jobType, setJobType] = useState<JobType>('DRINK_COMPANION');
  const [offerBudget, setOfferBudget] = useState<number>(target?.suggestedRate || 2000);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!target) return;
    setVenueName('');
    setZone(target.defaultZone || 'NIMMAN');
    setDateTimeLabel('คืนนี้ 20:00 - 24:00 น.');
    setJobType('DRINK_COMPANION');
    setOfferBudget(target.suggestedRate || 2000);
    setNote('');
    setErrorMsg('');
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!venueName.trim()) {
      setErrorMsg('กรุณาระบุชื่อร้านหรือสถานที่นัดหมาย');
      return;
    }
    if (!dateTimeLabel.trim()) {
      setErrorMsg('กรุณาระบุวันและเวลาที่ต้องการนัดหมาย');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmBooking({
        target,
        venueName: venueName.trim(),
        zone,
        dateTimeLabel: dateTimeLabel.trim(),
        jobType,
        offerBudget: Math.max(500, offerBudget),
        note: note.trim(),
      });
      onClose();
    } catch {
      setErrorMsg('ส่งคำขอจองงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2D1623]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white border border-[#FBCFE8] rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#FBCFE8] mx-auto mt-3" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#FBCFE8]">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[#2D1623] truncate">
              ส่งคำขอจองงานถึง {target.talentName}
            </h2>
            <p className="text-xs text-[#6D495C] truncate mt-0.5">
              {target.subtitle || `โซน ${getZoneLabel(target.defaultZone)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FFEAF1] border border-[#E11D48]/30 text-xs text-[#E11D48]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#2D1623]">
              ชื่อร้าน / สถานที่นัดหมาย <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              maxLength={120}
              required
              placeholder="เช่น วอร์มอัพ นิมมาน, ท่าช้าง คาเฟ่"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">โซนเชียงใหม่</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as ChiangMaiZone)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              >
                {CHIANG_MAI_ZONES.map((z) => (
                  <option key={z.value} value={z.value}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">ประเภทงาน</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobType)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              >
                {JOB_TYPES.map((jt) => (
                  <option key={jt.value} value={jt.value}>
                    {getJobTypeLabel(jt.value)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">
                วันและเวลา <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="text"
                maxLength={80}
                required
                value={dateTimeLabel}
                onChange={(e) => setDateTimeLabel(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#2D1623]">
                งบประมาณเสนอ (บาท)
              </label>
              <input
                type="number"
                min={500}
                max={1000000}
                step={100}
                value={offerBudget}
                onChange={(e) => setOfferBudget(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] tabular-nums focus:outline-none focus:border-[#DB2777]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#2D1623]">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              maxLength={400}
              placeholder="ระบุจำนวนคน สไตล์งาน หรือรายละเอียดเพิ่มเติม"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#FFEAF1] text-xs text-[#6D495C] leading-relaxed">
            ระบบจะส่งรายละเอียดคำขอจองงาน ({formatBaht(offerBudget)}) เข้าห้องแชตกับ{' '}
            <span className="font-semibold text-[#2D1623]">{target.talentName}</span> เพื่อยืนยันตรงกันทันที
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{submitting ? 'กำลังส่งคำขอจองงาน...' : 'ส่งคำขอจองงานและเปิดแชต'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
