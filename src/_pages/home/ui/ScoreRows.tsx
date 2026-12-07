// 대륙 거르기(상태)가 있어 클라이언트 컴포넌트입니다.
"use client";

import { useState } from "react";
import Link from "next/link";

import { type Continent, CONTINENT_LABEL, CONTINENTS } from "@/entities/pantheon";
import { cssVars, pad2, skipsOptimization, type ThumbImage, tinySrc } from "@/shared/lib";
import { FilterGroup, HandNote, RevealText } from "@/shared/ui";
import { SafeImage } from "@/shared/ui/safe-image";

import { thumbRatio } from "../lib/thumb-ratio";
import styles from "./ScoreRows.module.css";

/** 목록의 한 줄(계열 하나)에 필요한 값 */
export type ScoreRow = {
  slug: string;
  name: string;
  nameEn: string;
  eraLabel: string;
  continent: Continent;
  earliestSource: string;
  figureCount: number;
  images: ThumbImage[];
};

/**
 * 신화 계열 목록입니다.
 * 한 계열이 오선 한 줄입니다. 오래된 기록부터 놓고, 시간이 흐를수록 자료 필름이 오른쪽으로 옮겨 갑니다.
 */
export function ScoreRows({ items }: { items: ScoreRow[] }) {
  // 고른 대륙. "all"은 거르지 않음. 타입에 유니온을 적어 다른 글자가 들어가지 못하게 합니다.
  const [continent, setContinent] = useState<Continent | "all">("all");
  // 보여 줄 줄. state에서 계산할 수 있는 값은 state로 따로 두지 않고 렌더할 때 계산합니다.
  const shown = continent === "all" ? items : items.filter((item) => item.continent === continent);
  // 거르기 버튼들: "전체" + 계열이 하나라도 있는 대륙만
  const options = [
    // `as const`: "all"을 그냥 string이 아니라 정확히 "all"로 알려 줘 FilterGroup의 타입과 맞춥니다.
    { value: "all" as const, label: "전체", count: items.length },
    ...CONTINENTS.map((value) => ({
      value,
      label: CONTINENT_LABEL[value],
      count: items.filter((item) => item.continent === value).length,
    })).filter((option) => option.count > 0),
  ];

  return (
    <section id="pantheons" className="px-global" aria-labelledby="pantheons-title">
      <div className={styles.head}>
        <HandNote className={styles.note}>오래된 순서로</HandNote>
        <RevealText
          as="h2"
          id="pantheons-title"
          mode="words"
          text="신화의 계열"
          className={styles.title}
        />
        <p className={styles.lead}>
          가장 오래된 기록이 남은 순서대로 {items.length}개 계열의 신화를 모았습니다.
        </p>
      </div>

      <FilterGroup
        label="대륙으로 거르기"
        options={options}
        value={continent}
        // setContinent를 그대로 넘깁니다. 받는 값의 타입이 같아 감쌀 필요가 없습니다.
        onChange={setContinent}
      />
      {/* 걸러진 결과를 화면 낭독기에 알립니다. 눈에는 보이지 않습니다(목록이 바뀌는 것이 보이므로). */}
      <p className="sr-only" role="status">
        {continent === "all" ? "전체" : CONTINENT_LABEL[continent]} {shown.length}개 계열
      </p>

      <ol className={styles.list}>
        {shown.map((item, index) => (
          <li key={item.slug}>
            <Link
              href={`/pantheons/${item.slug}`}
              className={styles.row}
              // --offset: 0(첫 줄)~1(마지막 줄). CSS가 이 값만큼 필름을 오른쪽으로 옮깁니다.
              // 줄이 하나뿐이면 0으로 나누게 되므로 0으로 둡니다.
              style={cssVars({ "--offset": shown.length > 1 ? index / (shown.length - 1) : 0 })}
            >
              {/* 눈으로 보는 번호. 목록(<ol>)이 순서를 알려 주므로 화면 낭독기에는 숨깁니다. */}
              <span className={styles.number} aria-hidden="true">
                ({pad2(index + 1)})
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.meta}>
                  {item.eraLabel} · {item.earliestSource} · 신 {item.figureCount}명
                </span>
              </span>
              <span className={styles.film}>
                {item.images.map((image) => (
                  <span
                    key={image.src}
                    className={styles.thumb}
                    style={{ aspectRatio: thumbRatio(image) }}
                  >
                    <SafeImage
                      // 160px 안팎으로 작게 보이므로 가장 작은 그림을 받습니다.
                      src={tinySrc(image.src)}
                      unoptimized={skipsOptimization(image.src)}
                      // 줄의 이름이 글자로 있으므로 그림은 장식입니다.
                      alt=""
                      fill
                      sizes="160px"
                      className={styles.image}
                    />
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
