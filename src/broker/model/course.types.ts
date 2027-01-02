/** Broker course API shapes (`/broker/course`), as the contract gives them. */

export interface CourseMediaSource {
  url: string;
  /** Picture height in pixels, e.g. 720 or 1080. */
  height: number;
}

export interface CourseMedia {
  sources: CourseMediaSource[];
  posterUrl: string | null;
}

export interface CourseLesson {
  id: string;
  title: string;
  description: string | null;
  durationSec: number | null;
  media: CourseMedia;
  watched: boolean;
}

/** A question as a broker sees it: the correct answer is not sent until the quiz is submitted. */
export interface CourseQuizQuestion {
  id: string;
  text: string;
  options: string[];
}

export interface CourseQuizResult {
  score: number;
  total: number;
  attempts: number;
  lastAttemptAt: string | null;
}

export interface CourseQuiz {
  /** Empty when the section has no quiz. */
  questions: CourseQuizQuestion[];
  /** The latest attempt, or null when the broker has not taken the quiz. */
  result: CourseQuizResult | null;
}

export interface CourseSection {
  id: string;
  title: string;
  description: string | null;
  lessons: CourseLesson[];
  quiz: CourseQuiz;
}

export interface CourseTotals {
  lessons: number;
  watched: number;
}

export interface CourseResponse {
  sections: CourseSection[];
  totals: CourseTotals;
}

/** Question id to the index of the option picked. */
export type CourseQuizAnswers = Record<string, number>;

export interface CourseQuizMarkedQuestion {
  id: string;
  correctIndex: number;
  /** Null when the question was left unanswered. */
  chosenIndex: number | null;
  correct: boolean;
}

export interface CourseQuizSubmitResponse extends CourseQuizResult {
  questions: CourseQuizMarkedQuestion[];
}
