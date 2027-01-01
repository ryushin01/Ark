// figure 엔티티의 공개 API 가운데 서버에서만 쓰는 것입니다(데이터 읽기·쓰기, 입력 검사).
// 쓰기: 만들기·지우기·고치기
export { createFigure, deleteFigure, updateFigure } from "./api/mutations";
// 읽기와 캐시 이름표
export { FIGURE_TAG, getFigure, getFigures, getFiguresByPantheon } from "./api/queries";
// 이야기가 전하는 글과 참고 주소(따로 적어 둔 인물만)
export { figureSource } from "./api/mock-data-sourced";
// 어드민 폼의 입력 규칙(zod)
export { type FigureInput, figureInputSchema } from "./model/schema";
