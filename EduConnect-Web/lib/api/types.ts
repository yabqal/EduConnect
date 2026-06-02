export type ApiResponse<T> = {
  success: boolean;
  message?: string | null;
  data?: T | null;
};

export type AuthResponse = {
  success?: boolean;
  message?: string | null;
  token?: string | null;
  userId?: string | null;
  fullName?: string | null;
  email?: string | null;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type SignUpResponse = {
  fullName: string;
  email: string;
};

export type SignUpRequest = {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
};

export type RegisterInstitutionRequest = {
  institutionName: string;
  email: string;
  phoneNumber: string;
  password: string;
};

export type UserRole = 0 | 1 | 2 | 3;

export const USER_ROLE_LABELS = [
  "Admin",
  "Instructor",
  "Learner",
  "Institution",
] as const;

export type InstitutionStatus = 0 | 1 | 2;

export const INSTITUTION_STATUS_LABELS = [
  "Pending",
  "Verified",
  "Rejected",
] as const;

export type UserRecord = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
  verified: InstitutionStatus;
  verifiedBy?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  passwordHash?: string;
  userInterests?: string | null;
};

export type Mode = 0 | 1;

export const MODE_LABELS = ["SelfPaced", "InstructorLed"] as const;

export type CourseStatus = 0 | 1 | 2 | 3 | 4;

export const COURSE_STATUS_LABELS = [
  "Draft",
  "UnderReview",
  "Removed",
  "Deleted",
  "Published",
] as const;

export type ModuleStatus = 0 | 1 | 2;

export const MODULE_STATUS_LABELS = ["Draft", "Deleted", "Published"] as const;

export type LessonStatus = 0 | 1 | 2;

export const LESSON_STATUS_LABELS = ["Draft", "Deleted", "Published"] as const;

export type MaterialStatus = 0 | 1 | 2;

export const MATERIAL_STATUS_LABELS = ["Draft", "Deleted", "Published"] as const;

export type MaterialType = 0 | 1 | 2 | 3 | 4;

export const MATERIAL_TYPE_LABELS = [
  "Article",
  "File",
  "Image",
  "Quiz",
  "Video",
] as const;

export type CourseRecord = {
  courseId: string;
  title: string;
  description: string;
  category: string;
  mode: Mode;
  price: number;
  courseStatus: CourseStatus;
  level?: string;
  thumbnailUrl?: string | null;
  institutionId?: string;
  ownerInstructorId?: string;
  prerequisiteCourseId?: string;
  createdAt?: string;
  updatedAt?: string;
  enrollmentCount?: number;
};

export type ModuleRecord = {
  moduleId: string;
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
  moduleStatus: ModuleStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type LessonRecord = {
  lessonId: string;
  moduleId: string;
  title: string;
  orderIndex: number;
  summary: string;
  lessonStatus: LessonStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type MaterialRecord = {
  materialId: string;
  lessonId: string;
  materialType: MaterialType;
  description: string;
  textContent?: string;
  contentUrl?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  orderIndex: number;
  materialStatus: MaterialStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateCourseRequest = {
  title: string;
  description: string;
  category: string;
  mode: Mode;
  price: number;
  courseStatus: CourseStatus;
  level?: string;
  prerequisiteCourseId?: string;
  institutionId?: string;
  ownerInstructorId?: string;
  thumbnail?: File | null;
};

export type UpdateCourseRequest = Partial<CreateCourseRequest>;

export type CreateModuleRequest = {
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
  moduleStatus: ModuleStatus;
};

export type UpdateModuleRequest = Partial<
  Pick<CreateModuleRequest, "title" | "description" | "orderIndex" | "moduleStatus">
>;

export type CreateLessonRequest = {
  moduleId: string;
  title: string;
  orderIndex: number;
  summary: string;
  lessonStatus: LessonStatus;
};

export type UpdateLessonRequest = Partial<
  Pick<CreateLessonRequest, "title" | "summary" | "orderIndex" | "lessonStatus">
>;

export type CreateMaterialRequest = {
  lessonId: string;
  materialType: MaterialType;
  description: string;
  textContent?: string;
  file?: File | null;
  orderIndex: number;
};

export type UpdateMaterialRequest = {
  description?: string;
  orderIndex?: number;
  materialStatus?: MaterialStatus;
  textContent?: string;
};

export type ReorderRequest = {
  orderedIds: string[];
};
