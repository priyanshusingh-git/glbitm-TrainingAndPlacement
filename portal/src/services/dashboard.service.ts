
import { api } from '@/lib/api';

export interface StudentDashboardData {
 overview: {
 trainingLevel: string;
 avgTestScore: number;
 problemsSolved: number;
 eligibleDrives: number;
 };
 training: {
 batches: any[];
 upcomingSessions: any[];
 };
 tests: {
 recent: any[];
 upcoming: any[];
 };
 placements: any[];
 activity: {
 coding: any[];
 projects: any[];
 certifications: any[];
 };
}

export interface AdminDashboardData {
  overview: {
    totalStudents: string;
    placedStudents: string;
    avgScore: string;
    activeCompanies: number;
    placementRate?: number;
  };
  erpMetrics?: {
    totalStudentsCount: number;
    totalDrives: number;
    upcomingDrives: number;
    upcomingTests: number;
    totalTrainers: number;
    trainingGroups: number;
    totalRecruiters: number;
    unlockedProfiles: number;
  };
  placementAnalytics: any[];
  branchDistribution?: any[];
  recentActivity: any[];
  companies: any[];
  upcomingDrives?: {
    id: string;
    role: string;
    ctc: string;
    location: string;
    date: string;
    status: string;
    companyName: string;
    applicantCount: number;
  }[];
  recentStudents?: {
    id: string;
    name: string;
    branch: string;
    admissionId: string | null;
    email: string;
    isProfileLocked: boolean;
  }[];
}

export const getStudentDashboardStats = async (): Promise<StudentDashboardData> => {
 const response = await api.get('/dashboard/student');
 return response;
};

export const getAdminDashboardStats = async (): Promise<AdminDashboardData> => {
 const response = await api.get('/dashboard/admin');
 return response;
};
