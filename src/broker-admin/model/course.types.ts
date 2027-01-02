/** Admin broker-course API shapes (`/admin/broker-course`), as the contract gives them. */
import type { BrokerStatus } from './types';

export interface CourseMediaSource {
  url: string;
  /** Picture height in pixels, e.g. 720 or 1080. */
  height: number;
}

export interface CourseMedia {
  sources: CourseMediaSource[];
  posterUrl?: string | null;
}

export interface AdminCourseLesson {
  id: string;
  title: string;
  description?: string | null;
  durationSec?: number | null;
  /** A lesson saved without a video is a draft: brokers do not see it. */
  media?: CourseMedia | null;
}

export interface AdminCourseQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface AdminCourseSection {
  id: string;
  title: string;
  description?: string | null;
  sortOrder: number;
  active: boolean;
  lessons: AdminCourseLesson[];
  quiz?: { questions: AdminCourseQuestion[] } | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  updatedByAdminId?: string | null;
}

export interface AdminCourseResponse {
  sections: AdminCourseSection[];
}

/** A lesson as sent on save. `id` is left out for a new lesson; the server makes one. */
export interface CourseLessonInput {
  id?: string;
  title: string;
  description: string | null;
  durationSec: number | null;
  media: { sources: CourseMediaSource[]; posterUrl: string | null };
}

/** A question as sent on save. `id` is left out for a new question; the server makes one. */
export interface CourseQuestionInput {
  id?: string;
  text: string;
  options: string[];
  correctIndex: number;
}

/** Body of both create (POST) and full replace (PUT) of a section. */
export interface CourseSectionRequest {
  title: string;
  description: string | null;
  active: boolean;
  lessons: CourseLessonInput[];
  quiz: { questions: CourseQuestionInput[] };
}

export interface CourseUploadUrlRequest {
  fileName: string;
  /** `video/mp4`, `image/jpeg`, `image/png` or `image/webp`. */
  contentType: string;
}

export interface CourseUploadUrlResponse {
  /** Where to PUT the file. It points at the file store, not at our API, and lasts 15 minutes. */
  uploadUrl: string;
  /** The link to save on the lesson once the file is up. */
  publicUrl: string;
  /** Headers the PUT must carry, e.g. `Content-Type`. */
  headers: Record<string, string>;
}

export interface CourseBrokerQuizScore {
  sectionId: string;
  sectionTitle: string;
  score: number;
  total: number;
  attempts: number;
  lastAttemptAt: string | null;
}

export interface CourseBrokerProgress {
  brokerId: string;
  name: string;
  email: string;
  status: BrokerStatus;
  lessonsWatched: number;
  quizzesTaken: number;
  quizzes: CourseBrokerQuizScore[];
  lastActivityAt: string | null;
}

export interface CourseProgressResponse {
  totals: { lessons: number; sectionsWithQuiz: number };
  brokers: CourseBrokerProgress[];
}
