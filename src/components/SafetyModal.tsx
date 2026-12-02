import { ShieldCheck, X } from 'lucide-react';

interface SafetyModalProps {
  open: boolean;
  onClose: () => void;
}

export function SafetyModal({ open, onClose }: SafetyModalProps) {
  if (!open) return null;

  const rules = [
    {
      title: '1. นัดหมายในสถานที่สาธารณะที่ปลอดภัย',
      body: 'แนะนำให้นัดพบที่ร้านอาหาร คาเฟ่ บาร์ หรือสถานที่สาธารณะในจังหวัดเชียงใหม่ที่มีพนักงานและผู้คนพลุกพล่าน หลีกเลี่ยงการนัดพบในพื้นที่ปิดหรือลับตาคนในครั้งแรก',
    },
    {
      title: '2. ตกลงขอบเขตงานและค่าตอบแทนให้ชัดเจนก่อนเริ่มงาน',
      body: 'สื่อสารรายละเอียดเวลา โซน สถานที่ ประเภทงาน และค่าตอบแทนผ่านแชตในระบบ EnCnx ให้ชัดเจนทุกครั้ง เพื่อความโปร่งใสทั้งผู้จ้างและผู้รับงาน',
    },
    {
      title: '3. ห้ามล่วงละเมิดหรือกระทำการที่ผิดกฎหมาย',
      body: 'EnCnx เป็นแพลตฟอร์มนัดหมายงานเอนเตอร์เทน ชงเหล้า ทานข้าว และเพื่อนดื่มอย่างสุภาพ ห้ามมีการล่วงละเมิดทางร่างกาย วาจา ยาเสพติด หรือกิจกรรมผิดกฎหมายโดยเด็ดขาด',
    },
    {
      title: '4. รักษาความเป็นส่วนตัวและข้อมูลส่วนบุคคล',
      body: 'ไม่ควรเปิดเผยข้อมูลทางการเงิน รหัสผ่าน หรือที่อยู่ส่วนตัวก่อนมีความไว้วางใจ หากพบพฤติกรรมไม่เหมาะสมสามารถกดรายงานและบล็อกผู้ใช้ได้ทันทีในหน้าแชต',
    },
    {
      title: '5. ผู้ใช้งานต้องมีอายุ 20 ปีบริบูรณ์ขึ้นไป',
      body: 'ผู้ใช้งานทุกท่านยืนยันว่ามีอายุครบ 20 ปีบริบูรณ์ขึ้นไป และรับผิดชอบต่อข้อมูลที่โพสต์รวมถึงการตกลงนัดหมายด้วยตนเอง',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2D1623]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white border border-[#FBCFE8] rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#FBCFE8] mx-auto mt-3" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#FBCFE8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFEAF1] text-[#DB2777] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#2D1623]">เงื่อนไขความปลอดภัย EnCnx</h2>
              <p className="text-xs text-[#6D495C]">มาตรฐานการนัดหมายงานเอนเตอร์เทนเชียงใหม่</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {rules.map((item) => (
            <div key={item.title} className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#2D1623]">{item.title}</h3>
              <p className="text-sm text-[#6D495C] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-[#FBCFE8] bg-[#FFF9FB]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-sm font-medium transition-colors"
          >
            รับทราบเงื่อนไขความปลอดภัย
          </button>
        </div>
      </div>
    </div>
  );
}
