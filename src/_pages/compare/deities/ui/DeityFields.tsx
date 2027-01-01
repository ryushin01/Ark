// 정렬 방식(상태)이 있어 클라이언트 컴포넌트입니다.
"use client";

import { useState } from "react";
import Link from "next/link";

import { skipsOptimization, type ThumbImage, thumbRatio, tinySrc } from "@/shared/lib";
import { FilterGroup } from "@/shared/ui";
import { SafeImage } from "@/shared/ui/safe-image";

import styles from "./DeityFields.module.css";

/** 분야 하나와 그 일을 맡은 신들. 서버(DeitiesPage)가 필요한 값만 골라 넘깁니다. */
export type FieldGroup = {
  id: string;
  label: string;
  intro: string;
  images: ThumbImage[];
  gods: { slug: string; name: string; nameEn: string; epithet: string; pantheonName: string }[];
};

type Order = "era" | "name";

const ORDERS: { value: Order; label: string }[] = [
  { value: "era", label: "계열의 시대순" },
  { value: "name", label: "이름순" },
];

/** 한글 가나다순으로 견주는 도구. 만드는 비용이 커서 한 번만 만듭니다. */
const collator = new Intl.Collator("ko");

/**
 * 분야 차례와 분야마다의 신 목록입니다.
 * 모든 분야가 처음부터 문서(HTML)에 있어, 자바스크립트 없이도 차례의 링크로 오가며 읽을 수 있습니다.
 */
export function DeityFields({ groups }: { groups: FieldGroup[] }) {
  const [order, setOrder] = useState<Order>("era");

  return (
    <div className="px-global">
      <nav aria-label="분야 차례">
        <ol className={styles.index}>
          {groups.map((group) => (
            <li key={group.id}>
              <a href={`#${group.id}`} className={styles.indexLink}>
                {group.label} <span className={styles.count}>{group.gods.length}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className={styles.order}>
        <FilterGroup label="정렬" options={ORDERS} value={order} onChange={setOrder} />
      </div>

      {groups.map((group) => (
        <section
          key={group.id}
          id={group.id}
          className={styles.field}
          aria-labelledby={`${group.id}-title`}
        >
          <div className={styles.head}>
            <h2 id={`${group.id}-title`} className={styles.title}>
              {group.label} <span className={styles.titleCount}>{group.gods.length}명</span>
            </h2>
            <p className={styles.intro}>{group.intro}</p>
          </div>
          {/* 신의 이름이 아래에 글자로 있으므로 그림 줄은 장식입니다. */}
          <div className={styles.film} aria-hidden="true">
            {group.images.map((image) => (
              <span
                key={image.src}
                className={styles.thumb}
                style={{ aspectRatio: thumbRatio(image) }}
              >
                <SafeImage
                  src={tinySrc(image.src)}
                  unoptimized={skipsOptimization(image.src)}
                  alt=""
                  fill
                  sizes="160px"
                  className={styles.image}
                />
              </span>
            ))}
          </div>
          <ul className={styles.list}>
            {(order === "name"
              ? group.gods.toSorted((a, b) => collator.compare(a.name, b.name))
              : group.gods
            ).map((god) => (
              <li key={god.slug}>
                <Link href={`/figures/${god.slug}`} className={styles.row}>
                  <span className={styles.name}>{god.name}</span>
                  <span className={styles.meta}>{god.pantheonName}</span>
                  <span className={styles.epithet}>
                    <span lang="en">{god.nameEn}</span> · {god.epithet}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
