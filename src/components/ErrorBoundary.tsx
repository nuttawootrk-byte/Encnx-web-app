import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด' };
  }

  componentDidCatch(error: Error) {
    console.error('EnCnx ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9FB] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#FBCFE8] rounded-3xl p-6 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#FFEAF1] text-[#E11D48] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#2D1623] mb-2">
              ระบบพบข้อผิดพลาดชั่วคราว
            </h2>
            <p className="text-sm text-[#6D495C] mb-6 leading-relaxed">
              กรุณารีเฟรชหน้าจอเพื่อเชื่อมต่อข้อมูล EnCnx ใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-sm font-medium transition-colors min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
