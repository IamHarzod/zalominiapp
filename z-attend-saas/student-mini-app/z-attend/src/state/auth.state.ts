import { atom } from 'jotai';

export type AppTab = 'home' | 'classes' | 'history' | 'leave' | 'profile';

export interface StudentUser {
  id: string;
  zaloUserId: string;
  studentCode: string;
  fullName: string;
  schoolName?: string;
  administrativeClass?: string;
  cohort?: string;
  phoneNumber: string;
  avatarUrl?: string;
  role: string;
  status: string;
}

export interface EnrolledClassItem {
  id: string;
  code: string;
  name: string;
  roomCode: string;
  lecturerName: string;
  totalSessions: number;
  enrolledAt?: string;
  aiRiskLevel?: string;
  aiRiskScore?: number;
}

export const accessTokenAtom = atom<string | null>(
  localStorage.getItem('zattend_access_token'),
);

export const tempTokenAtom = atom<string | null>(null);

export const userAtom = atom<StudentUser | null>(null);

export const activeTabAtom = atom<AppTab>('home');

export const myClassesAtom = atom<EnrolledClassItem[]>([]);
