import { handleUpload } from "@vercel/blob/client";
import { auth } from "@/auth";

export async function POST(request) {
  const body = await request.json();
  const json = await handleUpload({
    body,
    request,
    onBeforeGenerateToken: async () => {
      const session = await auth();
      if (!session?.user) throw new Error("Please sign in first.");
      return {
        allowedContentTypes: ["image/*"],
        maximumSizeInBytes: 15 * 1024 * 1024,
        addRandomSuffix: true,
      };
    },
    onUploadCompleted: async () => {},
  });
  return Response.json(json);
}