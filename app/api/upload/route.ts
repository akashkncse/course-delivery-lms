import { del } from "@vercel/blob";
import { handleUpload } from "@vercel/blob/client";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { localStorageEnabled } from "@/lib/config";
import { uploadPolicy } from "@/lib/uploads";

const error = (message: string, status = 400) => Response.json({ error: message }, { status });

export async function GET() {
  const session = await getSession();
  if (!session) return error("Unauthorized", 401);
  return Response.json({ local: localStorageEnabled(), userId: session.user.id });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return error("Unauthorized", 401);
  const prefix = session.user.id + "-";
  try {
    if (!localStorageEnabled()) {
      const body = await request.json();
      return Response.json(await handleUpload({
        body, request,
        onBeforeGenerateToken: async (name) => {
          const policy = uploadPolicy(name);
          if (!policy || !name.startsWith(prefix)) throw new Error("Invalid upload path");
          return {
            allowedContentTypes: [policy.type],
            maximumSizeInBytes: policy.max,
            addRandomSuffix: false,
            allowOverwrite: false,
          };
        },
      }));
    }
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) return error("File required");
    const name = prefix + crypto.randomUUID() + "." + file.name.split(".").pop()?.toLowerCase();
    const policy = uploadPolicy(name);
    if (!policy || policy.type !== file.type || file.size > policy.max)
      return error("Invalid type or size. Images up to 5 MiB and documents up to 25 MiB.");
    await mkdir(".uploads", { recursive: true });
    await writeFile(".uploads/" + name, new Uint8Array(await file.arrayBuffer()), { flag: "wx" });
    return Response.json({ url: "/api/upload/" + name, pathname: name, size: file.size, contentType: file.type });
  } catch (cause) {
    console.error("Upload failed", cause);
    return error("Unable to upload file");
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return error("Unauthorized", 401);
  const { url } = await request.json();
  if (typeof url !== "string") return error("File URL required");
  const name = url.split("/").pop()!;
  if (!uploadPolicy(name) || !name.startsWith(session.user.id + "-")) return error("Forbidden", 403);
  if (localStorageEnabled()) {
    if (url !== "/api/upload/" + name) return error("Invalid local URL");
    await unlink(".uploads/" + name);
  } else {
    if (!/^https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/[^/]+$/.test(url))
      return error("Invalid Blob URL");
    await del(url);
  }
  return Response.json({ success: true });
}
