import { MOCK_EXHIBITS } from "./mock-data";

import type { Exhibit } from "../model/types";
import type { ImageCredit } from "@/shared/lib";

/**
 * 저장소에 든 자료의 "id → 이미지" 표입니다.
 * README의 출처 전체 목록(docs/credits.md)은 저장소의 자료 데이터(시드와 같은 MOCK_EXHIBITS)에서 만듭니다.
 * 즉 이 표에 있고 내용이 같은 자료는 "출처 목록에 실려 있는 자료"입니다.
 * Map은 id로 바로 찾을 수 있어, 배열을 처음부터 훑는 find보다 빠릅니다.
 */
const LISTED = new Map(MOCK_EXHIBITS.map((exhibit) => [exhibit.id, exhibit.image]));

/** 두 값이 같은지 봅니다. 앞뒤 공백 차이는 무시하고, 빈 글자와 null은 같은 것으로 칩니다. */
const same = (a: string | null, b: string | null) => (a?.trim() || null) === (b?.trim() || null);

/**
 * 출처 전체 목록에 없는 자료면 그 출처를, 목록에 있으면 null을 돌려줍니다.
 * 어드민에서 더했거나 이미지·출처를 고친 자료는 데이터베이스에만 있어 목록에 들어가지 않으므로,
 * 그런 자료만 화면에 출처를 함께 보여 줍니다.
 */
export function unlistedCredit({ id, image }: Pick<Exhibit, "id" | "image">): ImageCredit | null {
  const listed = LISTED.get(id);
  const { credit } = image;
  // 목록에 있고, 그림과 출처의 네 항목이 모두 같아야 "실려 있다"고 봅니다.
  const isListed =
    listed !== undefined &&
    listed.src === image.src &&
    same(listed.credit.artist, credit.artist) &&
    same(listed.credit.license, credit.license) &&
    same(listed.credit.licenseUrl, credit.licenseUrl) &&
    same(listed.credit.sourceUrl, credit.sourceUrl);
  return isListed ? null : credit;
}
