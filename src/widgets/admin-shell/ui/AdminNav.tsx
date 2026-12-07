// 지금 주소를 읽어 현재 메뉴를 표시하므로 클라이언트 컴포넌트입니다.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "./AdminShell.module.css";

/** 어드민 메뉴 항목. 대시보드의 항목 순서와 같습니다. */
const ITEMS = [
  { href: "/admin", label: "대시보드" },
  { href: "/admin/pantheons", label: "신화 계열" },
  { href: "/admin/figures", label: "신·인물" },
  { href: "/admin/genealogies", label: "계보" },
  { href: "/admin/exhibits", label: "소장 자료" },
  { href: "/admin/relics", label: "유물" },
  { href: "/admin/motifs", label: "원형 비교" },
  { href: "/admin/works", label: "영향 작품" },
];

/** 지금 화면 앞에 붙는 네 줄 빗금입니다. 장식이라 화면 낭독기에는 숨깁니다. */
function Hatch() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={styles.hatch}>
      <path d="M2 19 7 1M6.5 19l5-18M11 19l5-18M15.5 19l5-18" />
    </svg>
  );
}

/** 어드민 메뉴입니다. 현재 화면은 aria-current="page"로 알리고 앞에 빗금을 붙입니다. */
export function AdminNav() {
  const pathname = usePathname();
  /**
   * 이 메뉴가 지금 화면인지 판단합니다.
   * 대시보드(/admin)는 모든 어드민 주소의 앞부분이라 "정확히 같을 때"만, 나머지는 "그 주소로 시작하면"(하위 화면 포함) 현재로 봅니다.
   */
  const isActive = (href: string) =>
    href === "/admin" ? pathname === href : pathname.startsWith(href);

  return (
    // nav가 여러 개일 수 있어 이름을 붙여 구분합니다.
    <nav aria-label="관리 메뉴" className={styles.nav}>
      <ul className={styles.navList}>
        {ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={styles.navLink}
                // 색이나 모양뿐 아니라 "현재 페이지"라는 것을 보조기기에도 알립니다. 아니면 속성을 붙이지 않습니다.
                aria-current={active ? "page" : undefined}
              >
                {active && <Hatch />}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
