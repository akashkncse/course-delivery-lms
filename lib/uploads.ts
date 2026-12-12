export const mimeTypes: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
  webp: "image/webp", svg: "image/svg+xml", pdf: "application/pdf", txt: "text/plain",
  doc: "application/msword", ppt: "application/vnd.ms-powerpoint", xls: "application/vnd.ms-excel",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export function uploadPolicy(name: string) {
  const match = /^\d+-[a-f0-9-]{36}\.([a-z]+)$/.exec(name);
  if (!match || !Object.hasOwn(mimeTypes, match[1])) return null;
  const type = mimeTypes[match[1]];
  return { type, max: (type.startsWith("image/") ? 5 : 25) * 1024 ** 2 };
}
