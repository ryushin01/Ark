import { SITE } from "@/shared/config";
import { HandNote, RevealText } from "@/shared/ui";

import styles from "./SiteFooter.module.css";

/** 그림·글꼴의 출처. 화면에는 그림마다의 출처를 적지 않고 README의 출처 표와 전체 목록(docs/credits.md)에 모읍니다. */
const CREDITS_URL = `${SITE.repo}#출처`;
/**
 * 앱과 함께 배포하는 Storybook(디자인 시스템)의 주소입니다.
 * 개발 서버에는 빌드 결과물(public/storybook)이 없어 Storybook 개발 서버로 보냅니다.
 */
const STORYBOOK_URL =
  process.env.NODE_ENV === "development" ? "http://localhost:6006" : "/storybook/index.html";

/** 바닥글입니다. 신화에 관한 인용을 오선 위에 크게 적어 사이트를 마무리합니다. */
export function SiteFooter() {
  return (
    <footer className={`${styles.footer} px-global`}>
      {/* 인용문은 <figure> + <blockquote> + <figcaption>(출처)으로 묶는 것이 의미에 맞습니다. */}
      <figure className={`${styles.quote} staff`}>
        <HandNote className={styles.note}>마지막 장</HandNote>
        <blockquote>
          <RevealText
            text="이 일들은 한 번도 일어난 적이 없지만, 언제나 존재한다."
            className={styles.quoteText}
          />
        </blockquote>
        <figcaption className={styles.cite}>
          살루스티우스, 「신들과 세계에 관하여」 (4세기)
        </figcaption>
      </figure>

      <div className={styles.bottom}>
        <p>
          {/* &lsquo; &rsquo;: 둥근 작은따옴표(‘ ’)의 HTML 표기입니다. */}
          자료 이미지는 Wikimedia Commons의 퍼블릭 도메인·CC 라이선스 자료입니다. 그림마다의
          저작자와 라이선스는 &lsquo;자료 출처&rsquo;에 모았습니다.
        </p>
        <p className={styles.center}>© 2026 Ark · 포트폴리오 프로젝트</p>
        <p className={styles.end}>
          <a href={CREDITS_URL} className={styles.link}>
            자료 출처
          </a>
          <a href={STORYBOOK_URL} className={styles.link}>
            디자인 시스템(Storybook)
          </a>
          <a href={SITE.repo} className={styles.link}>
            GitHub 저장소
          </a>
        </p>
      </div>
    </footer>
  );
}
