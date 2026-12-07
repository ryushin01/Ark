import { describeUploadProblem } from "../config";
import { getSupabase } from "./supabase.server";

// 타입만 가져옵니다. sharp 본체는 아래에서 필요할 때 불러옵니다.
import type { OutputInfo } from "sharp";

import "server-only";

/** Supabase Storage의 버킷(파일을 담는 통) 이름 */
const IMAGE_BUCKET = "images";
/** 공개 주소에서 버킷 안 경로가 시작되는 자리를 찾는 표시 */
const PUBLIC_PATH_MARKER = `/storage/v1/object/public/${IMAGE_BUCKET}/`;

/** 올린 뒤 DB에 저장할 이미지 정보 */
export type StoredImage = { src: string; width: number; height: number };

/**
 * 올리기 결과입니다. `ok`의 값으로 두 모양을 구분하는 "구별된 유니온"입니다.
 * `if (result.ok)` 안에서는 image가, 밖에서는 message가 있다는 것을 TypeScript가 압니다.
 */
export type UploadResult = { ok: true; image: StoredImage } | { ok: false; message: string };

/** 폼에서 받은 값이 올릴 수 있는 이미지인지 확인합니다. 문제가 없으면 null을 돌려줍니다. */
export function checkImageFile(file: unknown): string | null {
  // FormData의 값은 글자일 수도 있어, 파일이 아니면 "고르지 않음"으로 봅니다.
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
  // 브라우저에서 이미 검사했더라도 서버에서 다시 확인합니다. 브라우저의 검사는 건너뛸 수 있기 때문입니다.
  const problem = checkImageFile(file);
  if (problem) return { ok: false, message: problem };

  let output: { data: Buffer; info: OutputInfo };
  try {
    // sharp는 올릴 때만 불러옵니다(동적 import). Cloudflare Workers에는 sharp 네이티브 모듈이 없어, 맨 위에서 불러오면
    // 같은 묶음의 다른 Server Action(데모 로그인 등)까지 실패합니다.
    const { default: sharp } = await import("sharp");
    // File → 바이트 묶음(Buffer)으로 바꿔 sharp에 넘깁니다.
    output = await sharp(Buffer.from(await file.arrayBuffer()))
      // 사진에 기록된 방향(EXIF)에 맞게 돌립니다. 휴대폰 사진이 누워 보이지 않게 합니다.
      .rotate()
      // 가로·세로 모두 1600px 안에 들어오게 줄입니다. 작은 그림을 억지로 키우지는 않습니다.
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      // resolveWithObject: 결과 바이트와 함께 크기 정보(info)도 받습니다.
      .toBuffer({ resolveWithObject: true });
  } catch {
    // 이미지가 아니거나 깨진 파일
    return { ok: false, message: "이미지를 읽지 못했습니다. 다른 파일로 다시 시도해 주세요." };
  }

  // upsert: false → 같은 경로에 파일이 있으면 덮어쓰지 않고 실패합니다.
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, output.data, { contentType: "image/jpeg", upsert: false });
  if (error) return { ok: false, message: `이미지를 올리지 못했습니다: ${error.message}` };

  // 누구나 볼 수 있는 공개 주소를 만듭니다.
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
  // 표시를 기준으로 주소를 둘로 나눕니다. 뒤쪽이 버킷 안의 경로입니다.
  const [, encodedPath] = src.split(PUBLIC_PATH_MARKER);
  // Supabase를 쓰지 않거나 Storage의 그림이 아니면 지울 것이 없으니 성공으로 칩니다.
  if (!supabase || encodedPath === undefined) return true;
  // 주소에 들어 있던 %XX를 원래 글자로 되돌립니다.
  const path = decodeURIComponent(encodedPath);
  try {
    const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([path]);
    if (!error) return true;
    console.error(`[storage] ${path} 이미지를 지우지 못했습니다: ${error.message}`);
  } catch (error) {
    // 네트워크가 끊기면 예외가 납니다. 여기서 잡아 밖으로 나가지 않게 합니다.
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[storage] ${path} 이미지를 지우지 못했습니다: ${message}`);
  }
  return false;
}
