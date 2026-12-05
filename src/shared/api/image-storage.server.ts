import { describeUploadProblem } from "../config";
import { getSupabase } from "./supabase.server";

import type { OutputInfo } from "sharp";

import "server-only";

const IMAGE_BUCKET = "images";

export type StoredImage = { src: string; width: number; height: number };

export type UploadResult = { ok: true; image: StoredImage } | { ok: false; message: string };

/** 폼에서 받은 파일이 올릴 수 있는 이미지인지 확인합니다. 문제가 없으면 null */
export function checkImageFile(file: unknown): string | null {
  return describeUploadProblem(file instanceof File ? file : null);
}

/**
 * 이미지를 긴 변 1600px 이하 JPEG로 줄여 Supabase Storage에 올립니다.
 * path 예) exhibits/zeus-otricoli-1731000000000.jpg
 */
export async function uploadImage(file: File, path: string): Promise<UploadResult> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, message: "이미지 업로드는 Supabase를 연결해야 쓸 수 있습니다." };
  }
  const problem = checkImageFile(file);
  if (problem) return { ok: false, message: problem };

  let output: { data: Buffer; info: OutputInfo };
  try {
    // sharp는 올릴 때만 불러옵니다. Cloudflare Workers에는 sharp 네이티브 모듈이 없어, 맨 위에서 불러오면
    // 같은 묶음의 다른 Server Action(데모 로그인 등)까지 실패합니다.
    const { default: sharp } = await import("sharp");
    output = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return { ok: false, message: "이미지를 읽지 못했습니다. 다른 파일로 다시 시도해 주세요." };
  }

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, output.data, { contentType: "image/jpeg", upsert: false });
  if (error) return { ok: false, message: `이미지를 올리지 못했습니다: ${error.message}` };

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return {
    ok: true,
    image: { src: data.publicUrl, width: output.info.width, height: output.info.height },
  };
}

/**
 * Storage에 올린 이미지면 지웁니다. 시드 이미지(/images/...)는 그대로 둡니다.
 * 저장 실패를 정리하는 보상 삭제에서도 쓰므로 예외를 던지지 않습니다.
 * 지우지 못하면 서버 로그에 남기고 false를 돌려줘, 호출한 쪽이 원래 안내를 그대로 보여 주게 합니다.
 */
export async function removeStoredImage(src: string): Promise<boolean> {
  const supabase = getSupabase();
  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  if (!supabase || !src.includes(marker)) return true;
  const path = decodeURIComponent(src.split(marker)[1]);
  try {
    const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([path]);
    if (!error) return true;
    console.error(`[storage] ${path} 이미지를 지우지 못했습니다: ${error.message}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[storage] ${path} 이미지를 지우지 못했습니다: ${message}`);
  }
  return false;
}
