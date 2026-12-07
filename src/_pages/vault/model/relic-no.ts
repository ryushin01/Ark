/** 전시 번호 표기입니다. 세 자리로 맞춥니다. 예) 4 → "004" (화면에서는 N°004로 보입니다) */
export const relicNo = (order: number) => String(order).padStart(3, "0");
