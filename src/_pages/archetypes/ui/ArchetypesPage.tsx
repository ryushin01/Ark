import { RevealText } from "@/shared/ui";
import { SiteFooter } from "@/widgets/site-footer";

import { MOTIFS, TRADITIONS } from "../model";
import styles from "./ArchetypesPage.module.css";
import { MotifExplorer } from "./MotifExplorer";

/** 이 화면의 <head> 정보 */
export const archetypesMetadata = {
  title: "원형 비교",
  description:
    "그리스, 북유럽, 한국 무속, 메소포타미아, 인도 신화의 창세·인류의 기원·신들의 다툼·홍수·저승 이야기를 나란히 놓고 공통 원형과 서로 다른 점을 비교합니다.",
};

/**
 * 원형 비교: 그리스·북유럽·한국 무속·메소포타미아·인도 신화의 공통 모티프(창세·인류의 기원·신들의 다툼·홍수·저승)를 나란히 비교합니다.
 * 신화 도서관의 계열·신 화면은 그대로 두고, 이 화면에서 각 계열 화면으로 이어집니다.
 * 데이터는 코드에 든 고정 값이라 읽어 올 것이 없어, async가 아닌 평범한 서버 컴포넌트입니다.
 */
export function ArchetypesPage() {
  return (
    <>
      <header className={`${styles.header} px-global`}>
        <p className={styles.eyebrow}>Archetypes</p>
        <RevealText as="h1" mode="words" text="서로 닮은 처음과 끝" className={styles.title} />
        <RevealText
          className={styles.lead}
          text="멀리 떨어진 신화들도 세계가 열리고, 사람이 빚어지고, 신들이 다투고, 큰물이 덮치고, 죽은 이가 건너가는 이야기를 비슷한 틀로 전합니다. 다섯 전통을 모티프별로 나란히 놓았습니다."
        />
      </header>
      {/* 모티프를 고르는 동작이 있는 부분만 클라이언트 컴포넌트로 나눴습니다. */}
      <MotifExplorer motifs={MOTIFS} traditions={TRADITIONS} />
      <SiteFooter />
    </>
  );
}
