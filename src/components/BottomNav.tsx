import { Briefcase, Home, MessageCircle, Sparkles, UserCog } from 'lucide-react';
import type { AppTab, UserRole } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  mode: UserRole;
  onSelectTab: (tab: AppTab) => void;
  chatCount: number;
}

export function BottomNav({ activeTab, mode, onSelectTab, chatCount }: BottomNavProps) {
  const secondTabLabel = mode === 'EMPLOYER' ? 'จ้างงาน' : 'รับงาน';

  const items: {
    key: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: 'home', label: 'หน้าแรก', icon: Home },
    {
      key: 'post',
      label: secondTabLabel,
      icon: mode === 'EMPLOYER' ? Briefcase : Sparkles,
    },
    { key: 'chat', label: 'แชต', icon: MessageCircle, badge: chatCount },
    { key: 'profile', label: 'ตั้งค่าโปรไฟล์', icon: UserCog },
  ];

  return (
    <nav
      aria-label="เมนูหลักด้านล่าง"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#FBCFE8] pb-safe"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-4 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors min-h-[48px] ${
                isActive ? 'text-[#DB2777]' : 'text-[#6D495C] hover:text-[#2D1623]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-0.5 rounded-full bg-[#DB2777]" />
              )}
              <span className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                {item.key === 'chat' && item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EC4899] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium whitespace-nowrap leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
