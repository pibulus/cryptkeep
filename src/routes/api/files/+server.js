import { error, json } from "@sveltejs/kit";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = path.resolve("./data/uploads");

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export async function POST({ request }) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    
    if (!file || !(file instanceof File)) {
      return error(400, "No file uploaded");
    }

    const fileId = crypto.randomUUID();
    const filePath = path.join(UPLOAD_DIR, fileId);

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    return json({ id: fileId });
  } catch (err) {
    console.error("Upload error:", err);
    return error(500, "Failed to store encrypted file");
  }
}

export async function GET({ url }) {
  const id = url.searchParams.get("id");
  
  // Validate UUID to prevent path traversal
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return error(400, "Invalid file ID");
  }

  const filePath = path.join(UPLOAD_DIR, id);
  if (!fs.existsSync(filePath)) {
    return error(404, "File not found");
  }

  const fileStream = fs.createReadStream(filePath);
  return new Response(fileStream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "private, max-age=3600"
    }
  });
}
