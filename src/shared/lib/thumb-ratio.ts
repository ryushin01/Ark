import type { ThumbImage } from "./archive-image";

/** 필름 속 작은 그림의 가로세로 비율이 벗어나지 않게 할 범위 */
const MIN_RATIO = 0.6;
const MAX_RATIO = 1.7;

/**
 * 필름(가로로 늘어선 작은 그림)에 쓸 가로세로 비율을 구합니다.
 * 원본 비율(가로 ÷ 세로)을 그대로 쓰되, 너무 길쭉하거나 너무 납작한 그림은 0.6~1.7 사이로 눌러
 * 한 장이 줄을 지나치게 차지하거나 실처럼 가늘어지지 않게 합니다.
 * Math.max(아래 한도, …)로 아래를 막고 Math.min(위 한도, …)으로 위를 막는 것이 "범위 안에 가두기"의 흔한 모양입니다.
 */
export function thumbRatio({ width, height }: ThumbImage) {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, width / height));
}
