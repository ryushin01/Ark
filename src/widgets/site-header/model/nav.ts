import { features } from "@/shared/config";

/** 메뉴 항목 하나. note는 메뉴 옆에 손글씨로 적는 짧은 주석입니다. */
export type NavItem = { href: string; label: string; note: string };

/**
 * 사이트 메뉴를 돌려줍니다. 아카이브는 기능 플래그가 켜졌을 때만 넣습니다.
 * `...(조건 ? [항목] : [])`: 조건이 참일 때만 배열에 항목을 끼워 넣는 관용구입니다.
 */
export function getNavItems(): NavItem[] {
  return [
    // 주소의 # 뒤는 그 화면 안의 자리입니다. /#pantheons는 홈의 계열 목록으로 갑니다.
    { href: "/#pantheons", label: "계열", note: "오래된 순서로" },
    { href: "/#figures", label: "신과 영웅", note: "한눈에" },
    { href: "/figures", label: "찾기", note: "이름으로, 영역으로" },
    { href: "/deities", label: "분야별 신", note: "맡은 일로" },
    { href: "/archetypes", label: "원형 비교", note: "다섯 모티프, 다섯 전통" },
    { href: "/vault", label: "유물", note: "비밀 전시실" },
    ...(features.archive ? [{ href: "/archive", label: "아카이브", note: "남은 흔적" }] : []),
  ];
}
