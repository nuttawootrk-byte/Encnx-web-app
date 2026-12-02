import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { markNotificationRead } from '../lib/firestoreService';
import { formatRelativeThaiTime, getInitials } from '../lib/helpers';
import type { NotificationItem, UserProfile, UserRole } from '../types';

interface TopBarProps {
  userProfile: UserProfile;
  mode: UserRole;
  onChangeMode: (next: UserRole) => void;
  notifications: NotificationItem[];
  onOpenThreadFromNotif: (threadId: string) => void;
  onGoProfileEdit: () => void;
  onOpenTalentSettings: () => void;
  onOpenSafety: () => void;
  onSignOut: () => Promise<void>;
  onGoHome: () => void;
}

export function TopBar({
  userProfile,
  mode,
  onChangeMode,
  notifications,
  onOpenThreadFromNotif,
  onGoProfileEdit,
  onOpenTalentSettings,
  onOpenSafety,
  onSignOut,
  onGoHome,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.read === false).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (item: NotificationItem) => {
    if (item.read === false) {
      void markNotificationRead(item.id);
    }
    setNotifOpen(false);
    if (item.threadId) {
      onOpenThreadFromNotif(item.threadId);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/92 backdrop-blur-md border-b border-[#FBCFE8]">
      <div className="h-full max-w-6xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-6">
        {/* Left: Brand Logo */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] rounded-xl"
        >
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#DB2777] text-white flex items-center justify-center font-display font-bold text-sm shadow-xs">
            En
          </span>
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#2D1623] whitespace-nowrap">
            EnCnx
          </span>
        </button>

        {/* Center: Mode Switcher ("หางาน" / "จ้างงาน") */}
        <div
          role="tablist"
          aria-label="สลับโหมดการใช้งาน"
          className="flex items-center p-1 rounded-xl bg-[#FFEAF1] border border-[#FBCFE8] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'TALENT'}
            onClick={() => onChangeMode('TALENT')}
            className={`min-h-[36px] px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'TALENT'
                ? 'bg-[#DB2777] text-white shadow-xs'
                : 'text-[#6D495C] hover:text-[#2D1623]'
            }`}
          >
            หางาน
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'EMPLOYER'}
            onClick={() => onChangeMode('EMPLOYER')}
            className={`min-h-[36px] px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'EMPLOYER'
                ? 'bg-[#DB2777] text-white shadow-xs'
                : 'text-[#6D495C] hover:text-[#2D1623]'
            }`}
          >
            จ้างงาน
          </button>
        </div>

        {/* Right: Notifications Bell + Avatar Dropdown */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              aria-label="การแจ้งเตือน"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setMenuOpen(false);
              }}
              className="relative w-11 h-11 rounded-xl flex items-center justify-center text-[#2D1623] hover:bg-[#FFEAF1] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-16 sm:top-13 sm:w-96 bg-white border border-[#FBCFE8] rounded-2xl shadow-lg overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-[#FBCFE8] flex items-center justify-between bg-[#FFF9FB]">
                  <span className="text-sm font-semibold text-[#2D1623]">การแจ้งเตือน</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#FFEAF1]">
                  {notifications.length === 0 ? (
                    <div className="py-10 px-6 text-center">
                      <p className="text-sm font-medium text-[#2D1623]">ยังไม่มีการแจ้งเตือน</p>
                      <p className="text-xs text-[#6D495C] mt-1">
                        เมื่อมีข้อความใหม่หรือคำขอนัดหมายจะแสดงที่นี่แบบเรียลไทม์
                      </p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNotificationClick(item)}
                        className={`w-full text-left px-4 py-3.5 hover:bg-[#FFF9FB] transition-colors ${
                          item.read === false ? 'bg-[#FFEAF1]/45' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-[#2D1623] leading-snug">
                            {item.title}
                          </p>
                          <span className="text-[11px] text-[#6D495C] whitespace-nowrap shrink-0 tabular-nums">
                            {formatRelativeThaiTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#6D495C] mt-1 line-clamp-2 leading-relaxed">
                          {item.body}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Avatar & Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="เมนูโปรไฟล์"
              className="min-h-[44px] pl-1 pr-1.5 sm:pr-2.5 py-1 rounded-xl flex items-center gap-1.5 hover:bg-[#FFEAF1] transition-colors"
            >
              {userProfile.avatarPhotoData ? (
                <img
                  src={userProfile.avatarPhotoData}
                  alt={userProfile.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-[#FBCFE8]"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-[#FFD6E5] text-[#2D1623] font-display font-semibold text-xs flex items-center justify-center border border-[#FBCFE8]">
                  {getInitials(userProfile.name)}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-[#6D495C] hidden sm:block" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-13 w-64 bg-white border border-[#FBCFE8] rounded-2xl shadow-lg overflow-hidden z-50">
                <div className="px-4 py-3 bg-[#FFF9FB] border-b border-[#FBCFE8]">
                  <p className="text-sm font-semibold text-[#2D1623] truncate">
                    {userProfile.name}
                  </p>
                  <p className="text-xs text-[#6D495C] truncate mt-0.5">
                    {userProfile.phone || userProfile.email}
                  </p>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onGoProfileEdit();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm text-[#2D1623] hover:bg-[#FFEAF1] flex items-center gap-2.5 transition-colors"
                  >
                    <User className="w-4 h-4 text-[#DB2777] shrink-0" />
                    <span>แก้ไขโปรไฟล์ / รูปประจำตัว</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenTalentSettings();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm text-[#2D1623] hover:bg-[#FFEAF1] flex items-center gap-2.5 transition-colors"
                  >
                    {mode === 'TALENT' ? (
                      <Sparkles className="w-4 h-4 text-[#EC4899] shrink-0" />
                    ) : (
                      <Briefcase className="w-4 h-4 text-[#EC4899] shrink-0" />
                    )}
                    <span>ตั้งค่าโปรไฟล์ผู้รับงาน</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSafety();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm text-[#2D1623] hover:bg-[#FFEAF1] flex items-center gap-2.5 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#6D495C] shrink-0" />
                    <span>เงื่อนไขความปลอดภัย</span>
                  </button>

                  <div className="my-1 border-t border-[#FFEAF1]" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void onSignOut();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm text-[#E11D48] hover:bg-[#FFEAF1] flex items-center gap-2.5 transition-colors font-medium"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
