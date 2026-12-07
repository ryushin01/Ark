import { type Exhibit, EXHIBIT_KIND_LABEL } from "@/entities/exhibit";
import { type ImageCredit, pad2, toShown } from "@/shared/lib";
import { CreditLine, RevealImage } from "@/shared/ui";

import styles from "./ExhibitGallery.module.css";

/**
 * 한 신의 소장 자료 목록입니다.
 * 자료마다 번호, 이미지, 분류·시기·소장처를 보여 줍니다. 넓은 화면에서는 이미지와 설명이 좌우로 번갈아 놓입니다.
 */
export function ExhibitGallery({
  exhibits,
  // 넘기지 않으면 빈 객체로 시작합니다. 그러면 아래에서 "있는지" 확인 없이 바로 찾을 수 있습니다.
  credits = {},
}: {
  exhibits: Exhibit[];
  /**
   * 화면에 보여 줄 출처(자료 id별). 출처는 README의 출처 전체 목록에 모으지만, 목록에 없는 자료
   * (어드민에서 더하거나 고친 자료)는 여기에 넘겨 정보 목록에 함께 보여 줍니다.
   */
  credits?: Record<string, ImageCredit>;
}) {
  // 자료가 없으면 빈 목록 대신 안내 문장을 보여 줍니다.
  if (exhibits.length === 0) {
    return <p className={styles.empty}>아직 등록된 자료가 없습니다.</p>;
  }

  return (
    // 번호가 의미 있는 목록이라 <ol>을 씁니다.
    <ol className={styles.list}>
      {exhibits.map((exhibit, index) => {
        // 이 자료의 출처(있을 때만). 한 번 찾아 아래에서 씁니다.
        const credit = credits[exhibit.id];
        return (
          // data-side: CSS가 이 값을 보고 그림을 왼쪽·오른쪽에 번갈아 놓습니다. index % 2는 홀수면 1(참)입니다.
          <li key={exhibit.id} className={styles.item} data-side={index % 2 ? "right" : "left"}>
            <RevealImage
              image={toShown(exhibit.image)}
              sizes="(min-width: 768px) 58vw, 100vw"
              // 첫 자료만 바로 받습니다(첫 화면에 보일 수 있는 가장 큰 그림).
              eager={index === 0}
              className={styles.image}
            />
            <div className={styles.body}>
              {/* 눈으로 보는 번호. 목록(<ol>)이 이미 순서를 알려 주므로 화면 낭독기에는 숨깁니다. */}
              <p className={styles.number} aria-hidden="true">
                [{pad2(index + 1)}]
              </p>
              <h3 className={styles.title}>{exhibit.title}</h3>
              <dl className={styles.facts}>
                <div>
                  <dt>분류</dt>
                  <dd>{EXHIBIT_KIND_LABEL[exhibit.kind]}</dd>
                </div>
                {/* 값이 있는 항목만 그립니다. */}
                {exhibit.dateLabel && (
                  <div>
                    <dt>시기</dt>
                    <dd>{exhibit.dateLabel}</dd>
                  </div>
                )}
                {exhibit.holder && (
                  <div>
                    <dt>소장</dt>
                    <dd>{exhibit.holder}</dd>
                  </div>
                )}
                {credit && (
                  <div>
                    <dt>출처</dt>
                    <dd>
                      <CreditLine credit={credit} />
                    </dd>
                  </div>
                )}
              </dl>
              {exhibit.note && <p className={styles.note}>{exhibit.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
