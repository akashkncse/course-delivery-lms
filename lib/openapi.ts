import { operations } from "./api-operations";

const string = { type: "string" };
const integer = { type: "integer" };
const boolean = { type: "boolean" };
const object = { type: "object" };
const array = (items: object) => ({ type: "array", items });
const choices = (...values: string[]) => ({ ...string, enum: values });
const fields: Record<string, object> = {
  courseId: integer, minPoints: integer, sortOrder: integer, videoDuration: integer,
  firstTryPoints: integer, secondTryPoints: integer, thirdTryPoints: integer, fourthPlusPoints: integer,
  rating: { ...integer, minimum: 1, maximum: 5 }, price: { type: "number" },
  email: { ...string, format: "email" }, password: { ...string, format: "password" },
  isActive: boolean, published: boolean, allowDownload: boolean, isPinned: boolean,
  isArchived: boolean, testMode: boolean, emails: array({ ...string, format: "email" }),
  tagIds: array(string), orderedIds: array(string), footerLinks: object,
  faqs: array(object), testimonials: array(object),
  answers: { ...object, additionalProperties: string, description: "Map each question UUID to its selected option UUID." },
  options: { ...array({ ...object, properties: { optionText: string, isCorrect: boolean },
    required: ["optionText"] }), minItems: 2, description: "Mark one option correct." },
  visibility: choices("everyone", "signed_in"), accessRule: choices("open", "invitation", "payment"),
  status: choices("not_started", "in_progress", "completed"),
  type: choices("video", "document", "image", "quiz"),
};

const requiredFields: Record<string, string> = {
  "POST /auth/send-otp": "email type",
  "POST /admin/users": "name email password",
  "POST /admin/courses": "title",
  "POST /admin/courses/{id}/lessons": "title type",
  "POST /admin/courses/{id}/quizzes": "title",
  "POST /admin/courses/{id}/quizzes/{quizId}/questions": "questionText options",
  "PATCH /admin/courses/{id}/lessons/reorder": "orderedIds",
  "POST /courses/{id}/reviews": "rating",
  "POST /payments/verify": "paymentId",
};

const descriptions: Record<string, string> = {
  "POST /auth/send-otp": "Include name and password for signup. Verify the emailed code before submitting signup or reset.",
  "POST /payments/verify": "Supply the three Razorpay fields for a gateway payment. Local mock orders require testMode=true instead.",
  "POST /upload": "Compose accepts multipart files. With Blob, call upload from @vercel/blob/client with handleUploadUrl=/api/upload and filename {userId}-{uuid}.{extension}. Images up to 5 MiB, documents up to 25 MiB. Files are public.",
  "POST /admin/courses": "Paid courses require a positive price.",
};
const examples: Record<string, object> = {
  "POST /auth/login": { user: { id: 1, name: "Learner", email: "student@example.test", role: "learner" } },
  "GET /courses": { courses: [{ id: 1, title: "Introduction to SQL" }], tags: [],
    pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } },
  "GET /upload": { local: true, userId: 1 },
  "POST /auth/send-otp": { message: "OTP sent successfully. Please check your email." },
};
const statusText: Record<string, string> = {
  200: "Success", 201: "Created", 400: "Invalid request", 401: "Sign in or check credentials",
  402: "Payment required", 403: "Forbidden", 404: "Not found", 409: "Conflict",
  410: "Expired", 429: "Too many requests", 500: "Server error", 503: "Service unavailable",
};
const paths: Record<string, Record<string, object>> = {};
const words = (input: string) => input.split(" ").filter(Boolean);

const responseFields: Record<string, object> = {
  pagination: { ...object, properties: { page: integer, limit: integer, total: integer, totalPages: integer } },
  user: { ...object, properties: { id: integer, name: string, email: string, role: string } },
  course: { ...object, properties: { id: integer, title: string, description: string, accessRule: fields.accessRule } },
  userId: integer, courseId: integer, size: integer, lessonCount: integer, quizCount: integer,
  viewsCount: integer, invitedCount: integer, totalLessons: integer, completionRate: { type: "number" },
  amount: integer, local: boolean, success: boolean, verified: boolean, valid: boolean,
  testMode: boolean, alreadyEnrolled: boolean, updated: boolean, created: boolean,
  message: string, url: string, pathname: string, contentType: string, orderId: string,
  currency: string, paymentId: string, courseName: string, keyId: string, courseTitle: string,
};
for (const field of words("courses tags threads invitations leaderboard badges recentEnrollments topCourses payments users lessons replies enrollments allBadges reviews results participants quizzes attempts")) {
  responseFields[field] = array(field === "courses" ? responseFields.course : object);
}

for (const [key, summary, codes, result, body = "", query = ""] of operations) {
  const [method, path] = key.split(" ");
  const group = path.split("/")[1];
  const admin = group === "admin";
  const publicRoute = !codes.includes("401") || key === "POST /auth/login" || key === "GET /courses/{id}";
  const access = publicRoute ? "Public" : !admin ? "Signed in" :
    /^\/admin\/(users|site-settings|badge-levels)/.test(path) ? "Superadmin" : "Instructor or superadmin";
  const parameters = [
    ...Array.from(path.matchAll(/\{(\w+)\}/g), ([, name]) => ({
      in: "path", name, required: true,
      schema: name === "id" && /\/(courses|users)\//.test(path) ? integer : string,
    })),
    ...words(query).map(name => ({ in: "query", name,
      schema: ["limit", "page", "courseId"].includes(name) ? integer : string })),
  ];
  const properties = Object.fromEntries(words(body).map(name => [
    name, name === "type" && group === "auth" ? choices("signup", "password_reset") : fields[name] ?? string,
  ]));
  const required = words(requiredFields[key] ?? (method === "PATCH" ? "" : body));
  const upload = key === "POST /upload";
  const content = upload ? {
    "multipart/form-data": { schema: { ...object, required: ["file"], properties: { file: { ...string, format: "binary" } } } },
    "application/json": { schema: { ...object, description: "Vercel Blob client SDK token request" } },
  } : {
    "application/json": { schema: { ...object, properties, ...(required.length && { required }) } },
  };
  const responses = Object.fromEntries(words(codes).map(code => {
    const success = code.startsWith("2");
    const file = success && path === "/upload/{name}";
    const schema = success ? {
      ...object,
      properties: Object.fromEntries(words(result).map(name => [name, responseFields[name] ?? object])),
    } : { $ref: "#/components/schemas/Error" };
    return [code, { description: statusText[code], content: file ?
      { "*/*": { schema: { ...string, format: "binary" } } } :
      { "application/json": { schema, ...(success && examples[key] && { example: examples[key] }) } } }];
  }));
  paths[path] ??= {};
  paths[path][method.toLowerCase()] = {
    tags: [admin ? "admin / " + path.split("/")[2] : group], summary,
    description: [access, descriptions[key]].filter(Boolean).join(". "),
    security: publicRoute ? [] : [{ session: [] }], parameters, responses,
    ...((body || upload) && { requestBody: { required: true, content } }),
  };
}

export const spec = {
  openapi: "3.0.3",
  info: { title: "Course Delivery LMS", version: "1.0.0",
    description: "Use POST /auth/login here or sign in on this site. Your browser sends the session cookie automatically. Try it out uses the current database." },
  servers: [{ url: "/api" }], paths,
  components: {
    securitySchemes: { session: { type: "apiKey", in: "cookie", name: "session_token" } },
    schemas: { Error: { ...object, properties: { error: string }, required: ["error"] } },
  },
};
