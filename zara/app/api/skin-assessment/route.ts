import { randomUUID } from "node:crypto";
import { createSupabaseAdminClient } from "@/app/lib/supabase/admin";
import { isValidGmailAddress } from "@/app/lib/gmail-validation";
import { sendEmailNotification } from "@/app/lib/emailjs-server";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = 18 * 1024 * 1024;
const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_FIELD_LENGTH = 2_000;
const photoBucket = "skin-assessment-photos";

function detectImageExtension(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { extension: ".jpg", contentType: "image/jpeg" };
  if (
    bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return { extension: ".png", contentType: "image/png" };
  if (
    bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  ) return { extension: ".webp", contentType: "image/webp" };
  return null;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "The assessment is too large. Please upload fewer or smaller photos." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Please send a valid assessment form." }, { status: 400 });
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const emailAddress = String(formData.get("emailAddress") ?? "").trim().toLowerCase();
  const phoneNumber = String(formData.get("phoneNumber") ?? "").trim();
  const consent = formData.get("consent");
  if (emailAddress.length > 254 || !isValidGmailAddress(emailAddress)) {
    return Response.json({ error: "Please enter a valid Gmail address ending in @gmail.com." }, { status: 400 });
  }
  if (
    fullName.length < 2 || fullName.length > 120 ||
    phoneNumber.length < 7 || phoneNumber.length > 32 ||
    consent !== "I understand that this consultation provides skincare guidance and does not replace a medical diagnosis or treatment from a licensed healthcare professional."
  ) {
    return Response.json({ error: "Please complete the required contact fields and consent." }, { status: 400 });
  }

  const values: Record<string, string | string[]> = {};
  let fieldCount = 0;
  for (const [key, value] of formData.entries()) {
    if (key === "photos" || typeof value !== "string") continue;
    fieldCount += 1;
    if (key.length > 80 || value.length > MAX_FIELD_LENGTH || fieldCount > 100) {
      return Response.json({ error: "Some assessment answers are too long. Please review your answers and try again." }, { status: 400 });
    }
    const existing = values[key];
    if (existing === undefined) values[key] = value;
    else if (Array.isArray(existing)) existing.push(value);
    else values[key] = [existing, value];
  }

  const photos = formData.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
  if (photos.length > MAX_PHOTOS) {
    return Response.json({ error: `Please upload no more than ${MAX_PHOTOS} photos.` }, { status: 400 });
  }
  for (const photo of photos) {
    if (photo.size > MAX_PHOTO_BYTES) {
      return Response.json({ error: "Photos must be smaller than 5 MB each." }, { status: 413 });
    }
  }
  const submittedTextBytes = Object.values(values).flat().reduce((total, value) => total + new TextEncoder().encode(value).byteLength, 0);
  const submittedPhotoBytes = photos.reduce((total, photo) => total + photo.size, 0);
  if (submittedTextBytes + submittedPhotoBytes > MAX_REQUEST_BYTES) {
    return Response.json({ error: "The assessment is too large. Please upload fewer or smaller photos." }, { status: 413 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return Response.json({ error: "The secure assessment inbox isn't connected yet. Please try again later." }, { status: 503 });
  }

  const id = randomUUID();
  const photoPaths: string[] = [];
  for (const [index, photo] of photos.entries()) {
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const fileType = detectImageExtension(bytes);
    if (!fileType) {
      if (photoPaths.length) await supabase.storage.from(photoBucket).remove(photoPaths);
      return Response.json({ error: "Photos must be valid JPEG, PNG, or WebP images." }, { status: 400 });
    }
    const objectPath = `${id}/${index + 1}${fileType.extension}`;
    const { error } = await supabase.storage.from(photoBucket).upload(objectPath, bytes, {
      contentType: fileType.contentType,
      upsert: false,
    });
    if (error) {
      if (photoPaths.length) await supabase.storage.from(photoBucket).remove(photoPaths);
      return Response.json({ error: "We couldn't securely save the uploaded photos. Please try again." }, { status: 500 });
    }
    photoPaths.push(objectPath);
  }

  const { error: saveError } = await supabase.from("skin_assessments").insert({
    id,
    full_name: fullName,
    email: emailAddress,
    phone_number: phoneNumber,
    answers: values,
    photo_paths: photoPaths,
  });
  if (saveError) {
    if (photoPaths.length) await supabase.storage.from(photoBucket).remove(photoPaths);
    return Response.json({ error: "We couldn't save your assessment right now." }, { status: 500 });
  }

  let emailSent = true;
  try {
    const answerLines = Object.entries(values).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : value}`);
    await sendEmailNotification({
      to_email: "skindrug.gist@gmail.com",
      name: fullName,
      email: emailAddress,
      reply_to: emailAddress,
      subject: `Skin assessment submitted — ${fullName}`,
      submission_type: "Skin assessment",
      goal: Array.isArray(values.primaryGoal) ? values.primaryGoal.join(", ") : values.primaryGoal ?? "Not specified",
      concerns: Array.isArray(values.mainConcerns) ? values.mainConcerns.join(", ") : values.mainConcerns ?? "Not specified",
      message: [`New skin assessment`, `Reference: ${id}`, `Name: ${fullName}`, `Email: ${emailAddress}`, `Phone: ${phoneNumber}`, `Photos uploaded: ${photoPaths.length} (view securely in the CMS)`, "", "Assessment answers:", ...answerLines].join("\n"),
    });
  } catch {
    emailSent = false;
  }

  return Response.json({ received: true, emailSent, id }, { status: 201 });
}
