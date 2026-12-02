import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { formatTimeNowLabel } from './helpers';
import type {
  ChatThread,
  ChiangMaiZone,
  JobPost,
  JobType,
  SeekPost,
  TalentGender,
  TalentProfile,
  UserProfile,
  UserRole,
} from '../types';

export async function createUserProfile(
  uid: string,
  payload: {
    name: string;
    phone: string;
    email: string;
    preferredRole: UserRole;
    preferredZone: ChiangMaiZone;
    preferredZoneLabel: string;
    avatarPhotoData?: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), {
      userId: uid,
      name: payload.name.trim().slice(0, 80),
      phone: payload.phone.trim().slice(0, 30),
      email: payload.email.trim().slice(0, 120),
      preferredRole: payload.preferredRole,
      preferredZone: payload.preferredZone,
      preferredZoneLabel: payload.preferredZoneLabel.trim().slice(0, 80),
      avatarPhotoData: payload.avatarPhotoData ?? '',
      blockedTalentIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'name' | 'phone' | 'email' | 'preferredRole' | 'preferredZone' | 'preferredZoneLabel' | 'avatarPhotoData'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const clean: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.name !== undefined) clean.name = updates.name.trim().slice(0, 80);
    if (updates.phone !== undefined) clean.phone = updates.phone.trim().slice(0, 30);
    if (updates.email !== undefined) clean.email = updates.email.trim().slice(0, 120);
    if (updates.preferredRole !== undefined) clean.preferredRole = updates.preferredRole;
    if (updates.preferredZone !== undefined) clean.preferredZone = updates.preferredZone;
    if (updates.preferredZoneLabel !== undefined)
      clean.preferredZoneLabel = updates.preferredZoneLabel.trim().slice(0, 80);
    if (updates.avatarPhotoData !== undefined) clean.avatarPhotoData = updates.avatarPhotoData;

    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function blockUser(currentUid: string, targetUid: string): Promise<void> {
  const path = `users/${currentUid}`;
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      blockedTalentIds: arrayUnion(targetUid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function unblockUser(currentUid: string, targetUid: string): Promise<void> {
  const path = `users/${currentUid}`;
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      blockedTalentIds: arrayRemove(targetUid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveTalentProfile(
  uid: string,
  existingTalent: TalentProfile | null,
  payload: {
    nickname: string;
    age: number;
    gender: TalentGender;
    zones: ChiangMaiZone[];
    customZoneLabel: string;
    styles: string[];
    skills: string[];
    hourlyRate: number;
    sessionRate: number;
    availableToday: boolean;
    bio: string;
    customPhotoData: string;
    accentIndex: number;
  }
): Promise<void> {
  const path = `talents/${uid}`;
  try {
    const safeZones: ChiangMaiZone[] = payload.zones.length > 0 ? payload.zones : ['NIMMAN'];
    const safeAge = Math.min(80, Math.max(18, Math.round(payload.age)));
    const safeHourly = Math.min(100000, Math.max(100, Math.round(payload.hourlyRate)));
    const safeSession = Math.min(500000, Math.max(300, Math.round(payload.sessionRate)));

    if (existingTalent) {
      await updateDoc(doc(db, 'talents', uid), {
        nickname: payload.nickname.trim().slice(0, 60),
        age: safeAge,
        gender: payload.gender,
        zones: safeZones,
        customZoneLabel: payload.customZoneLabel.trim().slice(0, 80),
        styles: payload.styles.slice(0, 10),
        skills: payload.skills.slice(0, 10),
        hourlyRate: safeHourly,
        sessionRate: safeSession,
        availableToday: payload.availableToday,
        bio: payload.bio.trim().slice(0, 600),
        customPhotoData: payload.customPhotoData,
        accentIndex: payload.accentIndex % 6,
        status: 'ACTIVE',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'talents', uid), {
        userId: uid,
        nickname: payload.nickname.trim().slice(0, 60),
        age: safeAge,
        gender: payload.gender,
        zones: safeZones,
        customZoneLabel: payload.customZoneLabel.trim().slice(0, 80),
        styles: payload.styles.slice(0, 10),
        skills: payload.skills.slice(0, 10),
        hourlyRate: safeHourly,
        sessionRate: safeSession,
        rating: 0,
        reviewCount: 0,
        availableToday: payload.availableToday,
        bio: payload.bio.trim().slice(0, 600),
        customPhotoData: payload.customPhotoData,
        accentIndex: payload.accentIndex % 6,
        verified: false,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existingTalent ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createJobPost(
  uid: string,
  employerName: string,
  payload: {
    venueName: string;
    zone: ChiangMaiZone;
    dateTimeLabel: string;
    jobType: JobType;
    headcountNeeded: number;
    budgetAmount: number;
    notes: string;
    urgent: boolean;
  }
): Promise<string> {
  const path = 'job_posts';
  try {
    const headcount = Math.min(10, Math.max(1, Math.round(payload.headcountNeeded)));
    const budget = Math.min(1000000, Math.max(500, Math.round(payload.budgetAmount)));

    const ref = await addDoc(collection(db, 'job_posts'), {
      userId: uid,
      employerName: employerName.trim().slice(0, 80),
      venueName: payload.venueName.trim().slice(0, 120),
      zone: payload.zone,
      dateTimeLabel: payload.dateTimeLabel.trim().slice(0, 80),
      jobType: payload.jobType,
      headcountNeeded: headcount,
      budgetAmount: budget,
      notes: payload.notes.trim().slice(0, 800),
      urgent: Boolean(payload.urgent),
      status: 'OPEN',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJobPost(
  postId: string,
  payload: {
    venueName: string;
    zone: ChiangMaiZone;
    dateTimeLabel: string;
    jobType: JobType;
    headcountNeeded: number;
    budgetAmount: number;
    notes: string;
    urgent: boolean;
  }
): Promise<void> {
  const path = `job_posts/${postId}`;
  try {
    const headcount = Math.min(10, Math.max(1, Math.round(payload.headcountNeeded)));
    const budget = Math.min(1000000, Math.max(500, Math.round(payload.budgetAmount)));

    await updateDoc(doc(db, 'job_posts', postId), {
      venueName: payload.venueName.trim().slice(0, 120),
      zone: payload.zone,
      dateTimeLabel: payload.dateTimeLabel.trim().slice(0, 80),
      jobType: payload.jobType,
      headcountNeeded: headcount,
      budgetAmount: budget,
      notes: payload.notes.trim().slice(0, 800),
      urgent: Boolean(payload.urgent),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function closeJobPost(postId: string): Promise<void> {
  const path = `job_posts/${postId}`;
  try {
    await updateDoc(doc(db, 'job_posts', postId), {
      status: 'CLOSED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSeekPost(
  uid: string,
  talentName: string,
  payload: {
    headline: string;
    zone: ChiangMaiZone;
    customZoneLabel: string;
    availableTimeLabel: string;
    jobTypes: JobType[];
    customTagLabel: string;
    expectedRate: number;
    notes: string;
    compCardPhotos: string[];
    availableNow: boolean;
  }
): Promise<string> {
  const path = 'seek_posts';
  try {
    const safeJobTypes: JobType[] =
      payload.jobTypes.length > 0 ? payload.jobTypes.slice(0, 4) : ['DRINK_COMPANION'];
    const safeRate = Math.min(1000000, Math.max(300, Math.round(payload.expectedRate)));
    const safePhotos = payload.compCardPhotos.slice(0, 5);

    const ref = await addDoc(collection(db, 'seek_posts'), {
      userId: uid,
      talentId: uid,
      talentName: talentName.trim().slice(0, 80),
      headline: payload.headline.trim().slice(0, 120),
      zone: payload.zone,
      customZoneLabel: payload.customZoneLabel.trim().slice(0, 80),
      availableTimeLabel: payload.availableTimeLabel.trim().slice(0, 80),
      jobTypes: safeJobTypes,
      customTagLabel: payload.customTagLabel.trim().slice(0, 60),
      expectedRate: safeRate,
      notes: payload.notes.trim().slice(0, 800),
      compCardPhotos: safePhotos,
      availableNow: Boolean(payload.availableNow),
      status: 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSeekPost(
  postId: string,
  payload: {
    headline: string;
    zone: ChiangMaiZone;
    customZoneLabel: string;
    availableTimeLabel: string;
    jobTypes: JobType[];
    customTagLabel: string;
    expectedRate: number;
    notes: string;
    compCardPhotos: string[];
    availableNow: boolean;
  }
): Promise<void> {
  const path = `seek_posts/${postId}`;
  try {
    const safeJobTypes: JobType[] =
      payload.jobTypes.length > 0 ? payload.jobTypes.slice(0, 4) : ['DRINK_COMPANION'];
    const safeRate = Math.min(1000000, Math.max(300, Math.round(payload.expectedRate)));
    const safePhotos = payload.compCardPhotos.slice(0, 5);

    await updateDoc(doc(db, 'seek_posts', postId), {
      headline: payload.headline.trim().slice(0, 120),
      zone: payload.zone,
      customZoneLabel: payload.customZoneLabel.trim().slice(0, 80),
      availableTimeLabel: payload.availableTimeLabel.trim().slice(0, 80),
      jobTypes: safeJobTypes,
      customTagLabel: payload.customTagLabel.trim().slice(0, 60),
      expectedRate: safeRate,
      notes: payload.notes.trim().slice(0, 800),
      compCardPhotos: safePhotos,
      availableNow: Boolean(payload.availableNow),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function closeSeekPost(postId: string): Promise<void> {
  const path = `seek_posts/${postId}`;
  try {
    await updateDoc(doc(db, 'seek_posts', postId), {
      status: 'CLOSED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function ensureChatThread(params: {
  existingThreads: ChatThread[];
  employerUid: string;
  talentUid: string;
  employerName: string;
  talentName: string;
  zone: ChiangMaiZone;
  jobPostId?: string;
  initialMessage?: string;
  senderUid: string;
  bookingStatus?: string;
}): Promise<string> {
  const {
    existingThreads,
    employerUid,
    talentUid,
    employerName,
    talentName,
    zone,
    jobPostId = '',
    initialMessage,
    senderUid,
    bookingStatus = '',
  } = params;

  const existing = existingThreads.find(
    (t) =>
      (t.employerUid === employerUid && t.talentUid === talentUid) ||
      (t.participantUids.includes(employerUid) && t.participantUids.includes(talentUid))
  );

  const timeLabel = formatTimeNowLabel();

  if (existing) {
    if (initialMessage && initialMessage.trim()) {
      await sendChatMessage({
        thread: existing,
        senderUid,
        text: initialMessage.trim(),
        bookingStatus: bookingStatus || undefined,
      });
    }
    return existing.id;
  }

  const threadId = `thread_${employerUid}_${talentUid}`;
  const threadPath = `chat_threads/${threadId}`;
  const participantUids = [employerUid, talentUid];

  try {
    const existingDoc = await getDoc(doc(db, 'chat_threads', threadId));
    if (!existingDoc.exists()) {
      await setDoc(doc(db, 'chat_threads', threadId), {
        employerUid,
        talentUid,
        participantUids,
        talentName: talentName.trim().slice(0, 80),
        employerName: employerName.trim().slice(0, 80),
        zone,
        jobPostId: jobPostId.slice(0, 128),
        lastBookingStatus: bookingStatus.slice(0, 40),
        lastMessageText: initialMessage ? initialMessage.trim().slice(0, 500) : 'เริ่มการสนทนา',
        lastSenderUid: senderUid,
        lastMessageTimeLabel: timeLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (initialMessage && initialMessage.trim()) {
      await addDoc(collection(db, 'chat_threads', threadId, 'messages'), {
        threadId,
        senderUid,
        senderIsEmployer: senderUid === employerUid,
        participantUids,
        text: initialMessage.trim().slice(0, 1000),
        timestampLabel: timeLabel,
        createdAt: serverTimestamp(),
      });

      const recipientUid = senderUid === employerUid ? talentUid : employerUid;
      const senderDisplay = senderUid === employerUid ? employerName : talentName;
      void trySendNotification({
        recipientUid,
        senderUid,
        title: bookingStatus ? `คำขอจองงานใหม่จาก ${senderDisplay}` : `ข้อความใหม่จาก ${senderDisplay}`,
        body: initialMessage.trim().slice(0, 160),
        type: bookingStatus ? 'BOOKING' : 'CHAT',
        threadId,
      });
    }

    return threadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, threadPath);
  }
}

export async function sendChatMessage(params: {
  thread: ChatThread;
  senderUid: string;
  text: string;
  imageUri?: string;
  bookingStatus?: string;
}): Promise<void> {
  const { thread, senderUid, text, imageUri, bookingStatus } = params;
  const trimmed = text.trim().slice(0, 1000);
  if (!trimmed && !imageUri) return;

  const timeLabel = formatTimeNowLabel();
  const senderIsEmployer = senderUid === thread.employerUid;
  const msgPath = `chat_threads/${thread.id}/messages`;

  const messagePayload: Record<string, unknown> = {
    threadId: thread.id,
    senderUid,
    senderIsEmployer,
    participantUids: thread.participantUids,
    text: trimmed || 'ส่งรูปภาพ',
    timestampLabel: timeLabel,
    createdAt: serverTimestamp(),
  };

  if (imageUri) {
    messagePayload.imageUri = imageUri;
  }

  try {
    await addDoc(collection(db, 'chat_threads', thread.id, 'messages'), messagePayload);

    const threadUpdates: Record<string, unknown> = {
      lastMessageText: (trimmed || 'ส่งรูปภาพ').slice(0, 500),
      lastSenderUid: senderUid,
      lastMessageTimeLabel: timeLabel,
      updatedAt: serverTimestamp(),
    };
    if (bookingStatus !== undefined) {
      threadUpdates.lastBookingStatus = bookingStatus;
    }

    await updateDoc(doc(db, 'chat_threads', thread.id), threadUpdates);

    const recipientUid = senderIsEmployer ? thread.talentUid : thread.employerUid;
    const senderDisplay = senderIsEmployer ? thread.employerName : thread.talentName;
    void trySendNotification({
      recipientUid,
      senderUid,
      title: `ข้อความใหม่จาก ${senderDisplay}`,
      body: trimmed || 'ส่งรูปภาพถึงคุณ',
      type: bookingStatus ? 'BOOKING' : 'CHAT',
      threadId: thread.id,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgPath);
  }
}

export async function trySendNotification(payload: {
  recipientUid: string;
  senderUid: string;
  title: string;
  body: string;
  type: string;
  threadId?: string;
}): Promise<void> {
  if (!payload.recipientUid || payload.recipientUid === payload.senderUid) return;
  try {
    await addDoc(collection(db, 'notifications'), {
      recipientUid: payload.recipientUid,
      senderUid: payload.senderUid,
      title: payload.title.slice(0, 120),
      body: payload.body.slice(0, 400),
      type: payload.type,
      threadId: payload.threadId ?? '',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Notification creation is auxiliary; do not interrupt primary user flow if rules restrict cross-user notification writes.
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

export async function submitReport(payload: {
  reporterUid: string;
  targetUid: string;
  targetName: string;
  reason: string;
  details: string;
  threadId?: string;
}): Promise<void> {
  const path = 'reports';
  try {
    await addDoc(collection(db, 'reports'), {
      reporterUid: payload.reporterUid,
      targetUid: payload.targetUid,
      targetName: payload.targetName.trim().slice(0, 80),
      reason: payload.reason.trim().slice(0, 120),
      details: payload.details.trim().slice(0, 800),
      threadId: payload.threadId ?? '',
      status: 'OPEN',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export type { JobPost, SeekPost };
