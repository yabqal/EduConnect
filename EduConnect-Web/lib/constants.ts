export const site = {
  name: "EduConnect",
  title: "EduConnect | Verified Online Learning and Certification",
  description:
    "EduConnect connects Ethiopian learners with verified institutions and certified instructors through flexible online learning, assessments, and verifiable digital certificates.",
  url: "https://educonnect.et",
  auth: {
    login: "/auth/login",
    institution: "/auth/register/institution",
    instructor: "/auth/register/instructor",
  },
  stores: {
    google: "https://play.google.com/store",
    apple: "https://www.apple.com/app-store/",
  },
};

export const navigation = [
  { label: "Home", href: "/" },
  { label: "Courses", href: "/courses" },
  { label: "For Institutions", href: "/institutions" },
  { label: "For Instructors", href: "/instructors" },
  { label: "Contact", href: "/contact" },
];

export const socialLinks = [
  { label: "YouTube", href: "https://www.youtube.com/@EduConnectEthiopia" },
  { label: "Telegram", href: "https://t.me/educonnect_et" },
  { label: "TikTok", href: "https://www.tiktok.com/@educonnect_et" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/educonnect" },
];

export const heroHighlights = [
  "Accreditation-first onboarding",
  "Governed instructor workflows",
  "Mobile-first learner access",
];

export const pillars = [
  {
    title: "Verified credentials",
    description: "Employers can verify certificates instantly via QR or public URL.",
  },
  {
    title: "Institution-first",
    description: "Organizations onboard instructors and own their academic catalog.",
  },
  {
    title: "Mobile learners",
    description: "Students browse, enroll, pay, and learn on the EduConnect mobile app.",
  },
];

export const footerGroups = [
  {
    title: "Platform",
    links: [
      { label: "Institution register", href: "/auth/register/institution" },
      { label: "Instructor register", href: "/auth/register/instructor" },
      { label: "Staff sign in", href: "/auth/login" },
    ],
  },
  {
    title: "Learners",
    links: [
      { label: "Download mobile app", href: "/use-mobile-app" },
      { label: "Verify certificate", href: "/verify-certificate/demo" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

export const steps = [
  { title: "Register", description: "Institutions and instructors join via the web portal." },
  { title: "Verify", description: "Admin reviews accreditation; institutions approve instructors." },
  { title: "Publish", description: "Build courses with modules, assessments, and live classes." },
  { title: "Certify", description: "Learners complete on mobile; certificates verify publicly." },
];

export const courseTracks = [
  "Exam preparation aligned with national curriculum standards.",
  "Verified instructors from accredited institutions.",
  "Self-paced and live modes for flexible study.",
  "Digital certificates employers can verify online.",
];

export const aiPoints = [
  "Personalized course recommendations on mobile",
  "Progress-aware study nudges",
  "Institution analytics (roadmap)",
];

export const audienceFeatures = [
  {
    id: "institutions",
    label: "Institutions",
    kicker: "For organizations",
    summary: "Verify your organization, approve instructors, and own the course catalog.",
    features: [
      { title: "Accreditation upload", text: "Submit documents for admin verification." },
      { title: "Instructor roster", text: "Approve or reject affiliation requests." },
      { title: "Course ownership", text: "Full editor for modules, materials, and sessions." },
    ],
  },
  {
    id: "instructors",
    label: "Instructors",
    kicker: "For educators",
    summary: "Create content, assess learners, and schedule live sessions after affiliation.",
    features: [
      { title: "Course builder", text: "Modules, lessons, uploads, and publishing." },
      { title: "Assessments", text: "Quizzes with auto-grade and manual grading." },
      { title: "Live classes", text: "Meeting links notify enrolled mobile learners." },
    ],
  },
  {
    id: "admins",
    label: "Admins",
    kicker: "For platform staff",
    summary: "Govern users, institutions, courses, and enrollments from one console.",
    features: [
      { title: "Operational oversight", text: "Pending verifications, payments, and activity." },
      { title: "User management", text: "Roles, activation, and password resets." },
      { title: "Moderation", text: "Publish or remove courses platform-wide." },
    ],
  },
];

export const privacySummary = {
  intro:
    "EduConnect collects only data needed to operate accounts, courses, assessments, and certificates.",
  points: [
    "Account data is used for authentication and notifications.",
    "Institutions may submit accreditation documents for review.",
    "Public certificate verification may show learner and course names.",
    "Contact your admin for deletion or retention questions.",
  ],
};

export const termsSummary = {
  intro: "By using EduConnect you agree to responsible use and academic integrity.",
  points: [
    "Protect staff login credentials.",
    "Course content must comply with copyright and regulations.",
    "Certificates reflect system-recorded completion.",
    "Learner enrollment and payments are handled in the mobile app.",
  ],
};
