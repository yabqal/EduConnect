/** Mirrors EduConnect-Backend/Enums — send integers in API payloads */

export const UserRole = { Admin: 0, Instructor: 1, Learner: 2, Institution: 3 } as const;
export const USER_ROLE_LABELS = ["Admin", "Instructor", "Learner", "Institution"] as const;

export const InstitutionStatus = { Pending: 0, Verified: 1, Rejected: 2 } as const;
export const INSTITUTION_STATUS_LABELS = ["Pending", "Verified", "Rejected"] as const;

export const CourseStatus = {
  Draft: 0,
  UnderReview: 1,
  Removed: 2,
  Deleted: 3,
  Published: 4,
} as const;
export const COURSE_STATUS_LABELS = [
  "Draft",
  "UnderReview",
  "Removed",
  "Deleted",
  "Published",
] as const;

export const Mode = { SelfPaced: 0, InstructorLed: 1 } as const;
export const MODE_LABELS = ["SelfPaced", "InstructorLed"] as const;

export const ModuleStatus = { Draft: 0, Deleted: 1, Published: 2 } as const;
export const MODULE_STATUS_LABELS = ["Draft", "Deleted", "Published"] as const;

export const LessonStatus = { Draft: 0, Deleted: 1, Published: 2 } as const;
export const LESSON_STATUS_LABELS = ["Draft", "Deleted", "Published"] as const;

export const MaterialStatus = { Draft: 0, Deleted: 1, Published: 2 } as const;
export const MATERIAL_STATUS_LABELS = ["Draft", "Deleted", "Published"] as const;

export const MaterialType = { Article: 0, File: 1, Image: 2, Quiz: 3, Video: 4 } as const;
export const MATERIAL_TYPE_LABELS = ["Article", "File", "Image", "Quiz", "Video"] as const;

export const EnrollmentStatus = {
  PendingPayment: 0,
  Active: 1,
  InProgress: 2,
  Completed: 3,
  Dropped: 4,
} as const;
export const ENROLLMENT_STATUS_LABELS = [
  "PendingPayment",
  "Active",
  "InProgress",
  "Completed",
  "Dropped",
] as const;

export const AssessmentStatus = { Draft: 0, Published: 1, Closed: 2 } as const;
export const ASSESSMENT_STATUS_LABELS = ["Draft", "Published", "Closed"] as const;

export const AssessmentType = { Quiz: 0, Assignment: 1, Exam: 2 } as const;
export const ASSESSMENT_TYPE_LABELS = ["Quiz", "Assignment", "Exam"] as const;

export const QuestionType = { MultipleChoice: 0, ShortAnswer: 1 } as const;
export const QUESTION_TYPE_LABELS = ["Multiple choice", "Short answer"] as const;

export const SubmissionStatus = {
  InProgress: 0,
  Submitted: 1,
  Graded: 2,
  Late: 3,
  Rejected: 4,
} as const;
export const SUBMISSION_STATUS_LABELS = [
  "InProgress",
  "Submitted",
  "Graded",
  "Late",
  "Rejected",
] as const;

export const SessionStatus = { Scheduled: 0, Completed: 1, Cancelled: 2 } as const;
export const SESSION_STATUS_LABELS = ["Scheduled", "Completed", "Cancelled"] as const;

export type UserRoleValue = (typeof UserRole)[keyof typeof UserRole];
export type AssessmentStatusValue = (typeof AssessmentStatus)[keyof typeof AssessmentStatus];
export type AssessmentTypeValue = (typeof AssessmentType)[keyof typeof AssessmentType];
export type QuestionTypeValue = (typeof QuestionType)[keyof typeof QuestionType];
export type SubmissionStatusValue = (typeof SubmissionStatus)[keyof typeof SubmissionStatus];
export type EnrollmentStatusValue = (typeof EnrollmentStatus)[keyof typeof EnrollmentStatus];
export type InstitutionStatusValue = (typeof InstitutionStatus)[keyof typeof InstitutionStatus];
export type CourseStatusValue = (typeof CourseStatus)[keyof typeof CourseStatus];
export type ModeValue = (typeof Mode)[keyof typeof Mode];
