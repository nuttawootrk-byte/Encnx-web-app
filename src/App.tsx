import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { CheckCircle2 } from 'lucide-react';
import { auth, db, logFirestoreError, OperationType } from './lib/firebase';
import {
  closeJobPost,
  ensureChatThread,
  updateUserProfile,
} from './lib/firestoreService';
import {
  formatBaht,
  getFriendlyFirebaseError,
  getJobTypeLabel,
  getTimestampMillis,
  getZoneLabel,
} from './lib/helpers';
import type {
  AppTab,
  ChatThread,
  ChiangMaiZone,
  JobPost,
  JobType,
  NotificationItem,
  SeekPost,
  TalentProfile,
  UserProfile,
  UserRole,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { BookingSheet, type BookingTarget } from './components/BookingSheet';
import { BottomNav } from './components/BottomNav';
import { ChatTab } from './components/ChatTab';
import { CompCardLightbox } from './components/CompCardLightbox';
import { EmployerPostTab } from './components/EmployerPostTab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeEmployerView } from './components/HomeEmployerView';
import { HomeTalentView } from './components/HomeTalentView';
import { OnboardingScreen } from './components/OnboardingScreen';
import { ProfileTab } from './components/ProfileTab';
import { SafetyModal } from './components/SafetyModal';
import { TalentProfileModal } from './components/TalentProfileModal';
import { TalentSeekTab } from './components/TalentSeekTab';
import { TopBar } from './components/TopBar';

function EnCnxShell() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [mode, setMode] = useState<UserRole>('EMPLOYER');
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  // Real-time Firestore collections
  const [talents, setTalents] = useState<TalentProfile[]>([]);
  const [jobPosts, setJobPosts] = useState<JobPost[]>([]);
  const [seekPosts, setSeekPosts] = useState<SeekPost[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingFeeds, setLoadingFeeds] = useState(true);

  // Modals & transient UI state
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [talentModalOpen, setTalentModalOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{ post: SeekPost; index: number } | null>(
    null
  );
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);
  const [editingJobPost, setEditingJobPost] = useState<JobPost | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [feedWarning, setFeedWarning] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // 1. Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setUserProfile(null);
        setProfileLoading(false);
        setTalents([]);
        setJobPosts([]);
        setSeekPosts([]);
        setChatThreads([]);
        setNotifications([]);
        setActiveThreadId(null);
      }
    });
    return () => unsub();
  }, []);

  // 2. Listen to users/{uid}
  useEffect(() => {
    if (!firebaseUser) return;
    setProfileLoading(true);
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const unsub = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<UserProfile>;
          const profile: UserProfile = {
            userId: data.userId || firebaseUser.uid,
            name: data.name || firebaseUser.displayName || 'สมาชิก EnCnx',
            phone: data.phone || firebaseUser.phoneNumber || '',
            email: data.email || firebaseUser.email || '',
            preferredRole: data.preferredRole === 'TALENT' ? 'TALENT' : 'EMPLOYER',
            preferredZone: data.preferredZone || 'NIMMAN',
            preferredZoneLabel: data.preferredZoneLabel || '',
            avatarPhotoData: data.avatarPhotoData || '',
            blockedTalentIds: Array.isArray(data.blockedTalentIds) ? data.blockedTalentIds : [],
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
          setUserProfile(profile);
          setMode((prev) => (prev ? prev : profile.preferredRole));
        } else {
          setUserProfile(null);
        }
        setProfileLoading(false);
      },
      (error) => {
        logFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        setFeedWarning(getFriendlyFirebaseError(error));
        setProfileLoading(false);
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  // Sync initial preferredRole once when userProfile first loads
  const initialRoleSynced = useMemo(() => userProfile?.userId ?? null, [userProfile?.userId]);
  useEffect(() => {
    if (userProfile) {
      setMode(userProfile.preferredRole);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoleSynced]);

  // 3. Attach real-time Firestore listeners once authenticated and registered
  useEffect(() => {
    if (!firebaseUser || !userProfile) return;

    const uid = firebaseUser.uid;
    setLoadingFeeds(true);
    setFeedWarning(null);

    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3) setLoadingFeeds(false);
    };

    // talents where status == 'ACTIVE'
    const unsubTalents = onSnapshot(
      query(collection(db, 'talents'), where('status', '==', 'ACTIVE')),
      (snap) => {
        const list: TalentProfile[] = snap.docs.map((d) => {
          const raw = d.data() as Partial<TalentProfile>;
          return {
            id: d.id,
            userId: raw.userId || d.id,
            nickname: raw.nickname || 'ผู้รับงาน',
            age: typeof raw.age === 'number' ? raw.age : 22,
            gender: raw.gender || 'ALL',
            zones: Array.isArray(raw.zones) && raw.zones.length > 0 ? raw.zones : ['NIMMAN'],
            customZoneLabel: raw.customZoneLabel || '',
            styles: Array.isArray(raw.styles) ? raw.styles : [],
            skills: Array.isArray(raw.skills) ? raw.skills : [],
            hourlyRate: typeof raw.hourlyRate === 'number' ? raw.hourlyRate : 0,
            sessionRate: typeof raw.sessionRate === 'number' ? raw.sessionRate : 0,
            rating: typeof raw.rating === 'number' ? raw.rating : 0,
            reviewCount: typeof raw.reviewCount === 'number' ? raw.reviewCount : 0,
            availableToday: Boolean(raw.availableToday),
            bio: raw.bio || '',
            customPhotoData: raw.customPhotoData || '',
            accentIndex: typeof raw.accentIndex === 'number' ? raw.accentIndex : 0,
            verified: Boolean(raw.verified),
            status: raw.status || 'ACTIVE',
            createdAt: raw.createdAt ?? null,
            updatedAt: raw.updatedAt ?? null,
          };
        });
        list.sort((a, b) => {
          if (a.availableToday !== b.availableToday) return a.availableToday ? -1 : 1;
          return getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt);
        });
        setTalents(list);
        markLoaded();
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'talents');
        setFeedWarning(getFriendlyFirebaseError(error));
        markLoaded();
      }
    );

    // job_posts where status == 'OPEN'
    const unsubJobs = onSnapshot(
      query(collection(db, 'job_posts'), where('status', '==', 'OPEN')),
      (snap) => {
        const list: JobPost[] = snap.docs.map((d) => {
          const raw = d.data() as Partial<JobPost>;
          return {
            id: d.id,
            userId: raw.userId || '',
            employerName: raw.employerName || 'ผู้จ้างงาน',
            venueName: raw.venueName || '',
            zone: raw.zone || 'NIMMAN',
            dateTimeLabel: raw.dateTimeLabel || '',
            jobType: raw.jobType || 'DRINK_COMPANION',
            headcountNeeded: typeof raw.headcountNeeded === 'number' ? raw.headcountNeeded : 1,
            budgetAmount: typeof raw.budgetAmount === 'number' ? raw.budgetAmount : 500,
            notes: raw.notes || '',
            urgent: Boolean(raw.urgent),
            status: raw.status || 'OPEN',
            createdAt: raw.createdAt ?? null,
            updatedAt: raw.updatedAt ?? null,
          };
        });
        list.sort((a, b) => {
          if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
          return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
        });
        setJobPosts(list);
        markLoaded();
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'job_posts');
        setFeedWarning(getFriendlyFirebaseError(error));
        markLoaded();
      }
    );

    // seek_posts where status == 'ACTIVE'
    const unsubSeeks = onSnapshot(
      query(collection(db, 'seek_posts'), where('status', '==', 'ACTIVE')),
      (snap) => {
        const list: SeekPost[] = snap.docs.map((d) => {
          const raw = d.data() as Partial<SeekPost>;
          return {
            id: d.id,
            userId: raw.userId || '',
            talentId: raw.talentId || raw.userId || '',
            talentName: raw.talentName || 'ผู้รับงาน',
            headline: raw.headline || '',
            zone: raw.zone || 'NIMMAN',
            customZoneLabel: raw.customZoneLabel || '',
            availableTimeLabel: raw.availableTimeLabel || '',
            jobTypes:
              Array.isArray(raw.jobTypes) && raw.jobTypes.length > 0
                ? raw.jobTypes
                : ['DRINK_COMPANION'],
            customTagLabel: raw.customTagLabel || '',
            expectedRate: typeof raw.expectedRate === 'number' ? raw.expectedRate : 0,
            notes: raw.notes || '',
            compCardPhotos: Array.isArray(raw.compCardPhotos) ? raw.compCardPhotos : [],
            availableNow: Boolean(raw.availableNow),
            status: raw.status || 'ACTIVE',
            createdAt: raw.createdAt ?? null,
            updatedAt: raw.updatedAt ?? null,
          };
        });
        list.sort((a, b) => {
          if (a.availableNow !== b.availableNow) return a.availableNow ? -1 : 1;
          return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
        });
        setSeekPosts(list);
        markLoaded();
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'seek_posts');
        setFeedWarning(getFriendlyFirebaseError(error));
        markLoaded();
      }
    );

    // chat_threads where participantUids array-contains uid
    const unsubThreads = onSnapshot(
      query(collection(db, 'chat_threads'), where('participantUids', 'array-contains', uid)),
      (snap) => {
        const list: ChatThread[] = snap.docs.map((d) => {
          const raw = d.data() as Partial<ChatThread>;
          return {
            id: d.id,
            employerUid: raw.employerUid || '',
            talentUid: raw.talentUid || '',
            participantUids: Array.isArray(raw.participantUids) ? raw.participantUids : [],
            talentName: raw.talentName || 'ผู้รับงาน',
            employerName: raw.employerName || 'ผู้จ้างงาน',
            zone: raw.zone || 'NIMMAN',
            jobPostId: raw.jobPostId || '',
            lastBookingStatus: raw.lastBookingStatus || '',
            lastMessageText: raw.lastMessageText || '',
            lastSenderUid: raw.lastSenderUid || '',
            lastMessageTimeLabel: raw.lastMessageTimeLabel || '',
            createdAt: raw.createdAt ?? null,
            updatedAt: raw.updatedAt ?? null,
          };
        });
        list.sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
        setChatThreads(list);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'chat_threads');
      }
    );

    // notifications where recipientUid == uid
    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('recipientUid', '==', uid)),
      (snap) => {
        const list: NotificationItem[] = snap.docs.map((d) => {
          const raw = d.data() as Partial<NotificationItem>;
          return {
            id: d.id,
            recipientUid: raw.recipientUid || uid,
            senderUid: raw.senderUid,
            title: raw.title || 'การแจ้งเตือนใหม่',
            body: raw.body || '',
            type: raw.type,
            threadId: raw.threadId,
            read: raw.read,
            createdAt: raw.createdAt ?? null,
          };
        });
        list.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setNotifications(list);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );

    return () => {
      unsubTalents();
      unsubJobs();
      unsubSeeks();
      unsubThreads();
      unsubNotifs();
    };
  }, [firebaseUser, userProfile?.userId]);

  const myTalentProfile = useMemo(() => {
    if (!firebaseUser) return null;
    return talents.find((t) => t.userId === firebaseUser.uid || t.id === firebaseUser.uid) || null;
  }, [talents, firebaseUser]);

  const myJobPosts = useMemo(() => {
    if (!firebaseUser) return [];
    return jobPosts.filter((p) => p.userId === firebaseUser.uid);
  }, [jobPosts, firebaseUser]);

  const mySeekPosts = useMemo(() => {
    if (!firebaseUser) return [];
    return seekPosts.filter((p) => p.userId === firebaseUser.uid);
  }, [seekPosts, firebaseUser]);

  const handleModeChange = async (nextMode: UserRole) => {
    setMode(nextMode);
    if (userProfile && userProfile.preferredRole !== nextMode) {
      try {
        await updateUserProfile(userProfile.userId, { preferredRole: nextMode });
      } catch {
        // Mode still updates locally immediately
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('home');
    setActiveThreadId(null);
  };

  const handleChatWithTalent = async (params: {
    talentUid: string;
    talentName: string;
    zone: ChiangMaiZone;
    initialMessage?: string;
  }) => {
    if (!userProfile || params.talentUid === userProfile.userId) return;
    try {
      const threadId = await ensureChatThread({
        existingThreads: chatThreads,
        employerUid: userProfile.userId,
        talentUid: params.talentUid,
        employerName: userProfile.name,
        talentName: params.talentName,
        zone: params.zone,
        initialMessage: params.initialMessage,
        senderUid: userProfile.userId,
      });
      setActiveThreadId(threadId);
      setActiveTab('chat');
    } catch (err) {
      showToast(getFriendlyFirebaseError(err));
    }
  };

  const handleConfirmBooking = async (details: {
    target: BookingTarget;
    venueName: string;
    zone: ChiangMaiZone;
    dateTimeLabel: string;
    jobType: JobType;
    offerBudget: number;
    note: string;
  }) => {
    if (!userProfile) return;
    const summaryLines = [
      `คำขอจองงานจาก ${userProfile.name}`,
      `สถานที่: ${details.venueName} (${getZoneLabel(details.zone)})`,
      `วันเวลา: ${details.dateTimeLabel}`,
      `ประเภทงาน: ${getJobTypeLabel(details.jobType)}`,
      `งบประมาณเสนอ: ${formatBaht(details.offerBudget)}`,
      details.note ? `หมายเหตุ: ${details.note}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const threadId = await ensureChatThread({
      existingThreads: chatThreads,
      employerUid: userProfile.userId,
      talentUid: details.target.talentUid,
      employerName: userProfile.name,
      talentName: details.target.talentName,
      zone: details.zone,
      initialMessage: summaryLines,
      senderUid: userProfile.userId,
      bookingStatus: 'REQUESTED',
    });

    showToast(`ส่งคำขอจองงานถึง ${details.target.talentName} แล้ว`);
    setActiveThreadId(threadId);
    setActiveTab('chat');
  };

  const handleInterestChatFromJob = async (post: JobPost) => {
    if (!userProfile || post.userId === userProfile.userId) return;
    try {
      const talentDisplayName = myTalentProfile?.nickname || userProfile.name;
      const intro = `สวัสดีค่ะ/ครับ สนใจรับงานที่ ${post.venueName} (${getZoneLabel(post.zone)}) เวลา ${post.dateTimeLabel} ค่ะ/ครับ`;
      const threadId = await ensureChatThread({
        existingThreads: chatThreads,
        employerUid: post.userId,
        talentUid: userProfile.userId,
        employerName: post.employerName,
        talentName: talentDisplayName,
        zone: post.zone,
        jobPostId: post.id,
        initialMessage: intro,
        senderUid: userProfile.userId,
      });
      setActiveThreadId(threadId);
      setActiveTab('chat');
    } catch (err) {
      showToast(getFriendlyFirebaseError(err));
    }
  };

  const handleEditJobPost = (post: JobPost) => {
    setEditingJobPost(post);
    setMode('EMPLOYER');
    setActiveTab('post');
  };

  const handleCloseJobPost = async (post: JobPost) => {
    try {
      await closeJobPost(post.id);
      showToast(`ปิดประกาศงาน "${post.venueName}" เรียบร้อยแล้ว`);
    } catch (err) {
      showToast(getFriendlyFirebaseError(err));
    }
  };

  // Loading state while auth/profile initializes
  if (!authReady || (firebaseUser && profileLoading)) {
    return (
      <div className="min-h-screen bg-[#FFF9FB] flex flex-col items-center justify-center p-6 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#DB2777] text-white font-display font-bold text-lg flex items-center justify-center animate-pulse">
          En
        </div>
        <p className="text-sm text-[#6D495C]">กำลังเชื่อมต่อ EnCnx...</p>
      </div>
    );
  }

  // Not authenticated -> Auth screen
  if (!firebaseUser) {
    return <AuthScreen />;
  }

  // Authenticated but users/{uid} does not exist -> First-time Registration
  if (!userProfile) {
    return <OnboardingScreen firebaseUser={firebaseUser} onSignOut={handleSignOut} />;
  }

  const blockedIds = userProfile.blockedTalentIds || [];
  const visibleChatCount = chatThreads.filter((t) => {
    const otherUid = t.employerUid === userProfile.userId ? t.talentUid : t.employerUid;
    return !blockedIds.includes(otherUid);
  }).length;

  return (
    <div className="min-h-screen bg-[#FFF9FB] flex flex-col">
      <TopBar
        userProfile={userProfile}
        mode={mode}
        onChangeMode={handleModeChange}
        notifications={notifications}
        onOpenThreadFromNotif={(threadId) => {
          setActiveThreadId(threadId);
          setActiveTab('chat');
        }}
        onGoProfileEdit={() => setActiveTab('profile')}
        onOpenTalentSettings={() => setTalentModalOpen(true)}
        onOpenSafety={() => setSafetyOpen(true)}
        onSignOut={handleSignOut}
        onGoHome={() => setActiveTab('home')}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-5 pb-24">
        {feedWarning && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FFEAF1] border border-[#E11D48]/30 text-sm text-[#E11D48]">
            {feedWarning}
          </div>
        )}

        {activeTab === 'home' && mode === 'EMPLOYER' && (
          <HomeEmployerView
            currentUid={userProfile.userId}
            seekPosts={seekPosts}
            talents={talents}
            myJobPosts={myJobPosts}
            blockedIds={blockedIds}
            loadingData={loadingFeeds}
            onOpenCompCard={(post, index = 0) => setLightboxState({ post, index })}
            onChatWithTalent={handleChatWithTalent}
            onOpenBooking={(target) => setBookingTarget(target)}
            onEditJobPost={handleEditJobPost}
            onCloseJobPost={handleCloseJobPost}
            onGoCreateJobPost={() => {
              setEditingJobPost(null);
              setActiveTab('post');
            }}
          />
        )}

        {activeTab === 'home' && mode === 'TALENT' && (
          <HomeTalentView
            currentUid={userProfile.userId}
            jobPosts={jobPosts}
            blockedIds={blockedIds}
            loadingData={loadingFeeds}
            onInterestChat={handleInterestChatFromJob}
            onEditJobPost={handleEditJobPost}
            onCloseJobPost={handleCloseJobPost}
          />
        )}

        {activeTab === 'post' && mode === 'EMPLOYER' && (
          <EmployerPostTab
            userProfile={userProfile}
            myJobPosts={myJobPosts}
            editingPost={editingJobPost}
            onCancelEdit={() => setEditingJobPost(null)}
            onSelectEdit={(post) => setEditingJobPost(post)}
            onCloseJobPost={handleCloseJobPost}
            onToast={showToast}
          />
        )}

        {activeTab === 'post' && mode === 'TALENT' && (
          <TalentSeekTab
            userProfile={userProfile}
            myTalentProfile={myTalentProfile}
            mySeekPosts={mySeekPosts}
            onOpenCompCard={(post, index = 0) => setLightboxState({ post, index })}
            onToast={showToast}
          />
        )}

        {activeTab === 'chat' && (
          <ChatTab
            currentUid={userProfile.userId}
            threads={chatThreads}
            blockedIds={blockedIds}
            activeThreadId={activeThreadId}
            onSelectThread={setActiveThreadId}
            onToast={showToast}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileTab
            userProfile={userProfile}
            myTalentProfile={myTalentProfile}
            onOpenTalentSettings={() => setTalentModalOpen(true)}
            onOpenSafety={() => setSafetyOpen(true)}
            onSignOut={handleSignOut}
            onToast={showToast}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        mode={mode}
        onSelectTab={setActiveTab}
        chatCount={visibleChatCount}
      />

      {/* Comp Card Fullscreen Lightbox */}
      <CompCardLightbox
        post={lightboxState?.post || null}
        initialIndex={lightboxState?.index || 0}
        isOwner={lightboxState?.post.userId === userProfile.userId}
        onClose={() => setLightboxState(null)}
        onChat={(post) =>
          handleChatWithTalent({
            talentUid: post.talentId || post.userId,
            talentName: post.talentName,
            zone: post.zone,
            initialMessage: `สวัสดีครับ สนใจประกาศหางาน "${post.headline}" สะดวกคุยรายละเอียดไหมครับ?`,
          })
        }
        onBook={(post) =>
          setBookingTarget({
            talentUid: post.talentId || post.userId,
            talentName: post.talentName,
            defaultZone: post.zone,
            suggestedRate: post.expectedRate,
            subtitle: post.headline,
          })
        }
      />

      {/* Booking Sheet */}
      <BookingSheet
        target={bookingTarget}
        onClose={() => setBookingTarget(null)}
        onConfirmBooking={handleConfirmBooking}
      />

      {/* Opt-in Talent Profile Editor */}
      <TalentProfileModal
        open={talentModalOpen}
        userProfile={userProfile}
        existingTalent={myTalentProfile}
        onClose={() => setTalentModalOpen(false)}
        onToast={showToast}
      />

      {/* Safety Terms Modal */}
      <SafetyModal open={safetyOpen} onClose={() => setSafetyOpen(false)} />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#2D1623] text-white text-xs sm:text-sm font-medium shadow-lg flex items-center gap-2 max-w-[92vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#EC4899] shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EnCnxShell />
    </ErrorBoundary>
  );
}
