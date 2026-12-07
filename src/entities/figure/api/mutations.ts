import { figureRepository } from "./table";

import type { FigureInput } from "../model/schema";
import type { Figure } from "../model/types";

import "server-only";

// 쓰기 함수들은 저장소를 얇게 감쌉니다. 화면(액션)은 저장소가 아니라 이 함수들만 부릅니다.
// 그래서 "신을 고칠 때는 slug를 못 바꾼다" 같은 규칙을 한곳에서 지킬 수 있습니다.

/** 신·인물을 새로 만듭니다. 같은 주소 이름이 이미 있으면 "duplicate"를 돌려줍니다. */
export async function createFigure(input: FigureInput): Promise<Figure | "duplicate"> {
  return figureRepository.insert(input);
}

/**
 * 신·인물을 고칩니다. 주소 이름(slug)은 바꾸지 않습니다. 자료·작품·유물이 slug로 신을 가리키기 때문입니다.
 * `{ ...input, slug }`: 입력값을 복사한 뒤 slug를 원래 값으로 덮어씁니다(뒤에 적은 것이 이깁니다).
 */
export async function updateFigure(slug: string, input: FigureInput): Promise<Figure | null> {
  return figureRepository.update(slug, { ...input, slug });
}

/** 신·인물을 지웁니다. 지웠으면 true입니다. */
export async function deleteFigure(slug: string) {
  return figureRepository.remove(slug);
}
