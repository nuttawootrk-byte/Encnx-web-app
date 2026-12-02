import { useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  type ConfirmationResult,
} from 'firebase/auth';
import { ArrowRight, CheckCircle2, Lock, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  formatThaiPhoneToE164,
  getFriendlyFirebaseError,
  isValidThaiPhoneE164,
} from '../lib/helpers';
import { SafetyModal } from './SafetyModal';

export function AuthScreen() {
  const [authTab, setAuthTab] = useState<'google' | 'phone'>('google');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [safetyOpen, setSafetyOpen] = useState(false);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerId = 'encnx-recaptcha-container';

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  const resetRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // ignore
      }
      recaptchaRef.current = null;
    }
    const container = document.getElementById(recaptchaContainerId);
    if (container) {
      container.innerHTML = '';
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const e164 = formatThaiPhoneToE164(phoneInput);
    if (!isValidThaiPhoneE164(e164)) {
      setErrorMsg('กรุณากรอกเบอร์มือถือไทยให้ถูกต้อง เช่น 0812345678');
      return;
    }

    setLoading(true);
    try {
      resetRecaptcha();
      const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
        size: 'invisible',
      });
      recaptchaRef.current = verifier;

      const result = await signInWithPhoneNumber(auth, e164, verifier);
      setConfirmationResult(result);
      setInfoMsg(`ส่งรหัส OTP ไปที่เบอร์ ${e164} แล้ว กรุณากรอกรหัส 6 หลัก`);
    } catch (err) {
      resetRecaptcha();
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setErrorMsg('');

    const code = otpInput.trim();
    if (code.length < 6) {
      setErrorMsg('กรุณากรอกรหัส OTP 6 หลักให้ครบถ้วน');
      return;
    }

    setLoading(true);
    try {
      await confirmationResult.confirm(code);
    } catch (err) {
      setErrorMsg(getFriendlyFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const previewE164 = phoneInput.trim() ? formatThaiPhoneToE164(phoneInput) : '';

  return (
    <div className="min-h-screen bg-[#FFF9FB] flex flex-col">
      <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Brand Story Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#DB2777] text-white flex items-center justify-center font-display font-bold text-lg shadow-xs">
              En
            </div>
            <span className="font-display text-2xl font-bold tracking-tight text-[#2D1623]">
              EnCnx
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2D1623] leading-tight [text-wrap:balance]">
              นัดหมายงานเอนเตอร์เทนและเพื่อนดื่มในเชียงใหม่
            </h1>
            <p className="text-base text-[#6D495C] leading-relaxed max-w-lg">
              เชื่อมต่อผู้จ้างและผู้รับงานในนิมมาน เมืองเก่า สันติธรรม และโซนทั่วเชียงใหม่
              อัปเดตประกาศและพูดคุยแบบเรียลไทม์ ซิงก์ข้อมูลเดียวกับแอป Android
            </p>
          </div>

          <div className="pt-2 space-y-3 border-t border-[#FBCFE8]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#DB2777] shrink-0 mt-0.5" />
              <p className="text-sm text-[#2D1623]">
                สลับโหมด <span className="font-semibold">จ้างงาน</span> และ{' '}
                <span className="font-semibold">หางาน</span> ได้ทันทีในบัญชีเดียว
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#EC4899] shrink-0 mt-0.5" />
              <p className="text-sm text-[#2D1623]">
                ดูรูปคอมการ์ดเต็มจอ แชตเรียลไทม์ ส่งรูปภาพ และนัดหมายได้ทันที
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#DB2777] shrink-0 mt-0.5" />
              <p className="text-sm text-[#2D1623]">
                ข้อมูลจริงทั้งหมดจากผู้ใช้จริง พร้อมระบบรายงานและบล็อกเพื่อความปลอดภัย
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none">
          <div className="bg-white border border-[#FBCFE8] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#2D1623]">
                เข้าสู่ระบบ EnCnx
              </h2>
              <p className="text-sm text-[#6D495C] mt-1">
                เลือกช่องทางเข้าสู่ระบบเพื่อใช้งานบัญชีเดิมหรือสมัครสมาชิกใหม่
              </p>
            </div>

            {/* Segmented Auth Method Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#FFEAF1]">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('google');
                  setErrorMsg('');
                }}
                className={`min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  authTab === 'google'
                    ? 'bg-white text-[#2D1623] shadow-xs'
                    : 'text-[#6D495C] hover:text-[#2D1623]'
                }`}
              >
                บัญชี Google
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('phone');
                  setErrorMsg('');
                }}
                className={`min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  authTab === 'phone'
                    ? 'bg-white text-[#2D1623] shadow-xs'
                    : 'text-[#6D495C] hover:text-[#2D1623]'
                }`}
              >
                เบอร์มือถือ (OTP)
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#E11D48]/30 text-sm text-[#E11D48] leading-relaxed">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#FBCFE8] text-sm text-[#2D1623] leading-relaxed">
                {infoMsg}
              </div>
            )}

            {authTab === 'google' ? (
              <div className="space-y-4">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-3 transition-colors"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#FFFFFF"
                      d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.01.77 3.7 1.43l2.52-2.43C16.77 4.18 14.68 3.25 12.17 3.25 7.21 3.25 3.2 7.26 3.2 12.22s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.03-.15-1.32z"
                    />
                  </svg>
                  <span>{loading ? 'กำลังเชื่อมต่อ Google...' : 'ดำเนินการต่อด้วย Google'}</span>
                </button>
                <p className="text-xs text-[#6D495C] text-center leading-relaxed">
                  รองรับการเชื่อมต่อข้อมูลบัญชีเดิมจากแอป Android EnCnx โดยอัตโนมัติ
                </p>
              </div>
            ) : !confirmationResult ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="phone-input" className="block text-sm font-medium text-[#2D1623]">
                    เบอร์โทรศัพท์มือถือ (ไทย)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6D495C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="phone-input"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="เช่น 0812345678"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-[#2D1623] placeholder:text-[#6D495C]/60 text-sm focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
                    />
                  </div>
                  {previewE164 && (
                    <p className="text-xs text-[#6D495C] tabular-nums">
                      ระบบจะส่ง SMS ไปที่รูปแบบสากล:{' '}
                      <span className="font-medium text-[#2D1623]">{previewE164}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || !phoneInput.trim()}
                  className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>{loading ? 'กำลังส่งรหัส OTP...' : 'ขอรหัส OTP ทาง SMS'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="otp-input" className="block text-sm font-medium text-[#2D1623]">
                    รหัสยืนยัน OTP 6 หลัก
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6D495C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="กรอกตัวเลข 6 หลัก"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-[#2D1623] text-base tracking-[0.25em] font-semibold tabular-nums focus:outline-none focus:border-[#DB2777] focus:ring-2 focus:ring-[#FFD6E5]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otpInput.length < 6}
                  className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-50 text-white font-medium text-sm transition-colors"
                >
                  {loading ? 'กำลังยืนยันรหัส...' : 'ยืนยันรหัส OTP'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmationResult(null);
                    setOtpInput('');
                    setInfoMsg('');
                    setErrorMsg('');
                    resetRecaptcha();
                  }}
                  className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#6D495C] hover:bg-[#FFEAF1] transition-colors"
                >
                  เปลี่ยนเบอร์โทรศัพท์ / ขอรหัสใหม่
                </button>
              </form>
            )}

            <div id={recaptchaContainerId} />

            <div className="pt-4 border-t border-[#FBCFE8] flex items-center justify-between text-xs text-[#6D495C]">
              <span>สำหรับผู้มีอายุ 20 ปีขึ้นไปเท่านั้น</span>
              <button
                type="button"
                onClick={() => setSafetyOpen(true)}
                className="font-medium text-[#DB2777] hover:underline min-h-[36px] px-1"
              >
                เงื่อนไขความปลอดภัย
              </button>
            </div>
          </div>
        </div>
      </div>

      <SafetyModal open={safetyOpen} onClose={() => setSafetyOpen(false)} />
    </div>
  );
}
