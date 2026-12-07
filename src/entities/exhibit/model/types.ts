import type { ArchiveImage } from "@/shared/lib";

/** 자료의 종류. 배열 하나에서 타입까지 만듭니다. */
export const EXHIBIT_KINDS = [
  "sculpture",
  "painting",
  "print",
  "relief",
  "manuscript",
  "photograph",
] as const;

export type ExhibitKind = (typeof EXHIBIT_KINDS)[number];

/** 화면에 보일 종류 이름 */
export const EXHIBIT_KIND_LABEL: Record<ExhibitKind, string> = {
  sculpture: "조각",
  painting: "회화",
  print: "판화·삽화",
  relief: "부조",
  manuscript: "필사본",
  photograph: "사진",
};

/** 도서관이 보여 주는 자료 한 점 (조각상, 회화, 유물 등) */
export type Exhibit = {
  /** 기본 키. 그림 파일 이름(/images/exhibits/{id}.jpg)과도 같습니다. */
  id: string;
  /** 어느 신·인물의 자료인지 */
  figureSlug: string;
  title: string;
  kind: ExhibitKind;
  /** 제작 시기 표기 */
  dateLabel: string | null;
  /** 소장처 */
  holder: string | null;
  /** 해석이 갈리는 자료라면 그 설명 */
  note: string | null;
  /** 그림과 대체 텍스트, 출처 */
  image: ArchiveImage;
};
