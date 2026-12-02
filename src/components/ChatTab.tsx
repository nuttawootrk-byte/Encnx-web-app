import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  Ban,
  Flag,
  ImagePlus,
  MessageCircle,
  MoreVertical,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { db, logFirestoreError, OperationType } from '../lib/firebase';
import { blockUser, sendChatMessage, submitReport } from '../lib/firestoreService';
import {
  compressImageToDataUrl,
  getFriendlyFirebaseError,
  getInitials,
  getTimestampMillis,
  getZoneShortLabel,
} from '../lib/helpers';
import {
  EMPLOYER_QUICK_REPLIES,
  REPORT_REASONS,
  TALENT_QUICK_REPLIES,
  type ChatMessage,
  type ChatThread,
} from '../types';

interface ChatTabProps {
  currentUid: string;
  threads: ChatThread[];
  blockedIds: string[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string | null) => void;
  onToast: (message: string) => void;
}

export function ChatTab({
  currentUid,
  threads,
  blockedIds,
  activeThreadId,
  onSelectThread,
  onToast,
}: ChatTabProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [chatError, setChatError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const visibleThreads = useMemo(() => {
    return threads.filter((t) => {
      const otherUid = t.employerUid === currentUid ? t.talentUid : t.employerUid;
      return !blockedIds.includes(otherUid);
    });
  }, [threads, currentUid, blockedIds]);

  const activeThread = useMemo(() => {
    if (!activeThreadId) return null;
    return visibleThreads.find((t) => t.id === activeThreadId) || null;
  }, [visibleThreads, activeThreadId]);

  useEffect(() => {
    if (!activeThread) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    setChatError('');
    const msgPath = `chat_threads/${activeThread.id}/messages`;
    const q = query(
      collection(db, 'chat_threads', activeThread.id, 'messages'),
      where('participantUids', 'array-contains', currentUid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatMessage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        list.sort((a, b) => getTimestampMillis(a.createdAt) - getTimestampMillis(b.createdAt));
        setMessages(list);
        setLoadingMessages(false);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, msgPath);
        setChatError(getFriendlyFirebaseError(error));
        setLoadingMessages(false);
      }
    );

    return () => unsub();
  }, [activeThread?.id, currentUid]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeThread?.id]);

  const getCounterpart = (thread: ChatThread) => {
    const isEmployer = thread.employerUid === currentUid;
    return {
      uid: isEmployer ? thread.talentUid : thread.employerUid,
      name: isEmployer ? thread.talentName : thread.employerName,
      roleLabel: isEmployer ? 'ผู้รับงาน' : 'ผู้จ้างงาน',
      isEmployer,
    };
  };

  const handleSendText = async (overrideText?: string) => {
    if (!activeThread) return;
    const body = (overrideText !== undefined ? overrideText : textInput).trim();
    if (!body) return;

    setSending(true);
    setChatError('');
    try {
      await sendChatMessage({
        thread: activeThread,
        senderUid: currentUid,
        text: body,
      });
      if (overrideText === undefined) {
        setTextInput('');
      }
    } catch (err) {
      setChatError(getFriendlyFirebaseError(err));
    } finally {
      setSending(false);
    }
  };

  const handleSendImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeThread) return;

    setUploadingImage(true);
    setChatError('');
    try {
      // Strictly compress image to Data URL <= 220KB
      const compressedDataUrl = await compressImageToDataUrl(file, 220 * 1024, 1080);
      await sendChatMessage({
        thread: activeThread,
        senderUid: currentUid,
        text: 'ส่งรูปภาพ',
        imageUri: compressedDataUrl,
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : getFriendlyFirebaseError(err));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleBlockCounterpart = async () => {
    if (!activeThread) return;
    const other = getCounterpart(activeThread);
    setActionsOpen(false);
    try {
      await blockUser(currentUid, other.uid);
      onSelectThread(null);
      onToast(`บล็อก ${other.name} เรียบร้อยแล้ว`);
    } catch (err) {
      setChatError(getFriendlyFirebaseError(err));
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    const other = getCounterpart(activeThread);

    setSubmittingReport(true);
    try {
      await submitReport({
        reporterUid: currentUid,
        targetUid: other.uid,
        targetName: other.name,
        reason: reportReason,
        details: reportDetails,
        threadId: activeThread.id,
      });
      setReportModalOpen(false);
      setReportDetails('');
      onToast('ส่งรายงานความปลอดภัยเรียบร้อยแล้ว ทีมงานจะตรวจสอบโดยเร็ว');
    } catch (err) {
      setChatError(getFriendlyFirebaseError(err));
    } finally {
      setSubmittingReport(false);
    }
  };

  const quickReplies =
    activeThread && activeThread.employerUid === currentUid
      ? EMPLOYER_QUICK_REPLIES
      : TALENT_QUICK_REPLIES;

  return (
    <div className="bg-white border border-[#FBCFE8] rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[calc(100vh-11rem)] sm:min-h-[620px] max-h-[calc(100vh-10rem)]">
      {/* Left Pane: Thread List */}
      <aside
        className={`md:col-span-4 border-r border-[#FBCFE8] flex flex-col overflow-hidden ${
          activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-5 py-4 border-b border-[#FBCFE8] bg-[#FFF9FB]">
          <h1 className="font-display text-lg font-bold text-[#2D1623]">แชตสนทนา</h1>
          <p className="text-xs text-[#6D495C]">ซิงก์ข้อความแบบเรียลไทม์ทุกอุปกรณ์</p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#FFEAF1]">
          {visibleThreads.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-2">
              <MessageCircle className="w-8 h-8 text-[#EC4899] mx-auto" />
              <p className="text-sm font-medium text-[#2D1623]">ยังไม่มีห้องสนทนา</p>
              <p className="text-xs text-[#6D495C] leading-relaxed">
                กดปุ่ม "ทักแชต" จากหน้าประกาศจ้างงานหรือรายชื่อผู้รับงานเพื่อเริ่มพูดคุยได้ทันที
              </p>
            </div>
          ) : (
            visibleThreads.map((thread) => {
              const other = getCounterpart(thread);
              const selected = activeThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => onSelectThread(thread.id)}
                  className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-colors ${
                    selected ? 'bg-[#FFEAF1]' : 'hover:bg-[#FFF9FB]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#FFD6E5] text-[#2D1623] font-display font-semibold text-sm flex items-center justify-center shrink-0">
                    {getInitials(other.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#2D1623] truncate">{other.name}</p>
                      <span className="text-[11px] text-[#6D495C] tabular-nums shrink-0">
                        {thread.lastMessageTimeLabel || ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#DB2777] font-medium">
                      {other.roleLabel} · {getZoneShortLabel(thread.zone)}
                      {thread.lastBookingStatus ? ` · ${thread.lastBookingStatus}` : ''}
                    </p>
                    <p className="text-xs text-[#6D495C] truncate mt-0.5">
                      {thread.lastMessageText || 'เริ่มการสนทนา'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Pane: Active Conversation */}
      <section
        className={`md:col-span-8 flex flex-col overflow-hidden bg-[#FFF9FB] ${
          activeThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#FFEAF1] text-[#DB2777] flex items-center justify-center mb-2">
              <MessageCircle className="w-7 h-7" />
            </div>
            <p className="font-display text-base font-semibold text-[#2D1623]">
              เลือกห้องสนทนาทางซ้าย
            </p>
            <p className="text-xs text-[#6D495C] max-w-xs">
              คุณสามารถส่งข้อความ ข้อความด่วน และรูปภาพ (ไม่เกิน 220KB) ได้แบบเรียลไทม์
            </p>
          </div>
        ) : (
          <>
            {/* Conversation Header */}
            <div className="px-4 py-3 bg-white border-b border-[#FBCFE8] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectThread(null)}
                  aria-label="กลับไปรายการแชต"
                  className="md:hidden w-10 h-10 rounded-xl flex items-center justify-center text-[#2D1623] hover:bg-[#FFEAF1]"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10 h-10 rounded-2xl bg-[#FFD6E5] text-[#2D1623] font-display font-semibold text-sm flex items-center justify-center shrink-0">
                  {getInitials(getCounterpart(activeThread).name)}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-semibold text-sm text-[#2D1623] truncate">
                    {getCounterpart(activeThread).name}
                  </p>
                  <p className="text-xs text-[#6D495C] truncate">
                    {getCounterpart(activeThread).roleLabel} · {getZoneShortLabel(activeThread.zone)}
                  </p>
                </div>
              </div>

              {/* Report / Block Menu */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="ตัวเลือกความปลอดภัย"
                  onClick={() => setActionsOpen((prev) => !prev)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {actionsOpen && (
                  <div className="absolute right-0 top-11 w-52 bg-white border border-[#FBCFE8] rounded-2xl shadow-lg p-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setActionsOpen(false);
                        setReportModalOpen(true);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-left text-sm text-[#2D1623] hover:bg-[#FFEAF1] flex items-center gap-2"
                    >
                      <Flag className="w-4 h-4 text-[#EC4899]" />
                      <span>รายงานผู้ใช้</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleBlockCounterpart}
                      className="w-full min-h-[42px] px-3 rounded-xl text-left text-sm text-[#E11D48] hover:bg-[#FFEAF1] flex items-center gap-2 font-medium"
                    >
                      <Ban className="w-4 h-4" />
                      <span>บล็อกผู้ใช้นี้</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {chatError && (
              <div className="mx-4 mt-3 p-3 rounded-xl bg-[#FFEAF1] border border-[#E11D48]/30 text-xs text-[#E11D48]">
                {chatError}
              </div>
            )}

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMessages ? (
                <div className="py-12 text-center text-xs text-[#6D495C]">
                  กำลังโหลดข้อความ...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#6D495C]">
                  ยังไม่มีข้อความ ส่งข้อความหรือเลือกข้อความด่วนด้านล่างเพื่อเริ่มคุยได้เลย
                </div>
              ) : (
                messages.map((msg) => {
                  const mine = msg.senderUid === currentUid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 space-y-2 ${
                          mine
                            ? 'bg-[#DB2777] text-white rounded-br-md'
                            : 'bg-white border border-[#FBCFE8] text-[#2D1623] rounded-bl-md'
                        }`}
                      >
                        {msg.imageUri && (
                          <button
                            type="button"
                            onClick={() => setPreviewImage(msg.imageUri || null)}
                            className="block rounded-xl overflow-hidden max-w-full"
                          >
                            <img
                              src={msg.imageUri}
                              alt="รูปภาพในแชต"
                              referrerPolicy="no-referrer"
                              className="max-h-64 w-auto object-cover rounded-xl"
                            />
                          </button>
                        )}
                        {msg.text && !(msg.imageUri && msg.text === 'ส่งรูปภาพ') && (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-[#6D495C] mt-1 px-1 tabular-nums">
                        {msg.timestampLabel || ''}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Reply Chips */}
            <div className="px-3 pt-2 pb-1 bg-white border-t border-[#FFEAF1] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSendText(qr)}
                  className="min-h-[34px] px-3 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#2D1623] text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                >
                  {qr}
                </button>
              ))}
            </div>

            {/* Message Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendText();
              }}
              className="p-3 bg-white border-t border-[#FBCFE8] flex items-center gap-2 shrink-0"
            >
              <button
                type="button"
                disabled={uploadingImage || sending}
                onClick={() => fileInputRef.current?.click()}
                aria-label="ส่งรูปภาพ"
                className="w-11 h-11 rounded-xl bg-[#FFEAF1] hover:bg-[#FFD6E5] text-[#DB2777] flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
              >
                <ImagePlus className="w-5 h-5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSendImage}
                className="hidden"
              />

              <input
                type="text"
                maxLength={1000}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  uploadingImage ? 'กำลังบีบอัดและส่งรูปภาพ...' : 'พิมพ์ข้อความสนทนา...'
                }
                disabled={uploadingImage}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] placeholder:text-[#6D495C]/65 focus:outline-none focus:border-[#DB2777]"
              />

              <button
                type="submit"
                disabled={sending || uploadingImage || !textInput.trim()}
                aria-label="ส่งข้อความ"
                className="w-11 h-11 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] disabled:opacity-45 text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </section>

      {/* Fullscreen Chat Image Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-[#1B0D15]/95 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewImage}
            alt="ดูรูปภาพเต็มจอ"
            referrerPolicy="no-referrer"
            className="max-h-[90vh] max-w-full object-contain rounded-2xl"
          />
        </div>
      )}

      {/* Report User Modal */}
      {reportModalOpen && activeThread && (
        <div
          className="fixed inset-0 z-50 bg-[#2D1623]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setReportModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white border border-[#FBCFE8] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#FBCFE8] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-[#E11D48]" />
                <h3 className="font-display text-base font-semibold text-[#2D1623]">
                  รายงานผู้ใช้ {getCounterpart(activeThread).name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#6D495C] hover:bg-[#FFEAF1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#2D1623]">หัวข้อการรายงาน</label>
                <div className="space-y-2">
                  {REPORT_REASONS.map((reason) => (
                    <label
                      key={reason}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm ${
                        reportReason === reason
                          ? 'bg-[#FFEAF1] border-[#DB2777] text-[#2D1623]'
                          : 'bg-[#FFF9FB] border-[#FBCFE8] text-[#6D495C]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        checked={reportReason === reason}
                        onChange={() => setReportReason(reason)}
                        className="accent-[#DB2777]"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#2D1623]">
                  รายละเอียดเพิ่มเติม
                </label>
                <textarea
                  rows={3}
                  maxLength={800}
                  placeholder="อธิบายเหตุการณ์ที่พบเพื่อให้ทีมงานตรวจสอบ"
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#FFF9FB] border border-[#FBCFE8] text-sm text-[#2D1623] focus:outline-none focus:border-[#DB2777] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReport}
                className="w-full min-h-[46px] rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
              >
                {submittingReport ? 'กำลังส่งรายงาน...' : 'ส่งรายงานความปลอดภัย'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
