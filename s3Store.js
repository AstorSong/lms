import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "node:stream";

const BUCKET = process.env.S3_BUCKET;           // e.g. lms-app-data-123
const KEY = process.env.S3_KEY || "data/books.json";

const s3 = new S3Client({}); // uses EC2 role automatically

async function streamToString(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf-8");
}

export async function loadBooks() {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: KEY }));
    const text = await streamToString(res.Body instanceof Readable ? res.Body : Readable.from(res.Body));
    return JSON.parse(text || "[]");
  } catch (err) {
    if (err?.$metadata?.httpStatusCode === 404 || err?.name === "NoSuchKey") return [];
    // If file doesn't exist yet, treat as empty array
    if (err?.Code === "NoSuchKey") return [];
    throw err;
  }
}

export async function saveBooks(books) {
  const Body = JSON.stringify(books, null, 2);
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: KEY,
    Body,
    ContentType: "application/json"
  }));
}
