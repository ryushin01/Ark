import { getExhibits } from "@/entities/exhibit/index.server";
import { getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { RELIC_KIND_LABEL } from "@/entities/relic";
import { getRelics } from "@/entities/relic/index.server";
import { monogram, toShown } from "@/shared/lib";
import { SiteFooter } from "@/widgets/site-footer";

import { groupByPantheon } from "../model/group";
import { relicNo } from "../model/relic-no";
import { separateSameImage } from "../model/separate";
import { type CanvasTile, VaultCanvas } from "./VaultCanvas";
import { VaultFooterInfo, VaultMasthead, VaultMenu } from "./VaultChrome";
import { VaultIndex } from "./VaultIndex";
import styles from "./VaultPage.module.css";

// 전시실 전용 어두운 바탕과 글꼴. 이 화면을 여는 사람만 받도록 여기서 가져옵니다.
import "./vault-theme.css";

/** 이 화면의 <head> 정보 */
export const vaultMetadata = {
  title: "비밀 전시실",
  alternates: { canonical: "/vault" },
  description:
    "묠니르, 아이기스, 구사나기의 검, 천부인, 성배처럼 신과 영웅이 쥐었던 신화 속 유물을, 그 힘과 그 힘이 치르게 한 대가와 함께 전시합니다.",
};

/**
 * 비밀 전시실: 유물 그림을 벽돌형으로 빽빽이 깐 무한 캔버스입니다. 끌어서 사방으로 둘러보고, 타일을 누르면 유물 상세로 갑니다.
 * 네 귀퉁이에 워드마크·메뉴(전시 목록)·위치와 시각·제작 정보를 고정합니다.
 */
export async function VaultPage() {
  // 네 가지를 동시에 읽습니다(워터폴 방지).
  const [relics, figures, exhibits, pantheons] = await Promise.all([
    getRelics(),
    getFigures(),
    getExhibits(),
    getPantheons(),
  ]);

  // 찾기용 표(Map)를 한 번씩 만들어 둡니다. 유물마다 목록을 훑지 않고 열쇠로 바로 찾습니다.
  /** 계열의 주소 이름 → 계열 */
  const pantheonBySlug = new Map(pantheons.map((pantheon) => [pantheon.slug, pantheon]));
  /** 신의 주소 이름 → 그 신의 계열 */
  const figurePantheon = new Map(
    figures.map((figure) => [figure.slug, pantheonBySlug.get(figure.pantheonSlug)]),
  );
  /** 자료 id → 화면에 보여 줄 그림 정보(출처를 뺀 것) */
  const imageOf = new Map(exhibits.map((exhibit) => [exhibit.id, toShown(exhibit.image)]));

  /** 신의 주소 이름 → 이름. 지닌 이의 이름("토르")으로 유물을 찾는 데 씁니다. */
  const figureName = new Map(figures.map((figure) => [figure.slug, figure.name]));

  // 유물을 대표 주인의 계열로 묶습니다. 전시 목록의 묶음 제목이자, 계열로 거르는 선택지입니다.
  const pantheonGroups = groupByPantheon(relics, (slug) => figurePantheon.get(slug));
  /** 유물의 주소 이름 → 그 유물이 든 묶음. flatMap으로 [유물, 묶음] 쌍을 한 줄로 펴서 Map을 만듭니다. */
  const groupOf = new Map(
    pantheonGroups.flatMap((group) => group.relics.map((relic) => [relic.slug, group] as const)),
  );

  // 캔버스 타일에 필요한 값만 골라 넘깁니다(브라우저로 전송되는 양을 줄입니다).
  // 전시 목록에는 번호 순서 그대로, 캔버스에는 같은 그림끼리 떼어 놓은 순서로 넘깁니다.
  // 타일 객체는 같은 참조라 React가 한 번만 실어 보냅니다.
  const tiles: CanvasTile[] = relics.flatMap((relic) => {
    const group = groupOf.get(relic.slug);
    // 모든 유물은 어느 묶음엔가 들어 있지만, 타입이 그것을 알도록 확인합니다.
    if (!group) return [];
    return {
      slug: relic.slug,
      name: relic.name,
      no: relicNo(relic.order),
      glyph: monogram(relic.nameEn),
      // 그림을 지정하지 않았거나 그 자료가 없으면 null(이름 첫 글자를 대신 보여 줍니다).
      image: relic.exhibitId ? (imageOf.get(relic.exhibitId) ?? null) : null,
      kind: relic.kind,
      pantheon: group.key,
      // 찾을 때 견줄 말들. 이름을 모르는 인물은 뺍니다(flatMap에서 빈 배열을 돌려주면 사라집니다).
      keywords: [
        relic.name,
        relic.nameEn,
        RELIC_KIND_LABEL[relic.kind],
        group.label,
        ...relic.figureSlugs.flatMap((slug) => figureName.get(slug) ?? []),
      ],
    };
  });
  // 전시 목록(모달)에는 묶음의 열쇠와 이름만 넘깁니다. 묶음에 든 유물은 타일의 pantheon 값으로 찾습니다.
  const groups = pantheonGroups.map(({ key, label }) => ({ key, label }));

  return (
    // vault-theme·theme-dark: 이 안쪽에만 전시실의 색과 글꼴을 적용합니다.
    <div className={`vault-theme theme-dark ${styles.vault}`}>
      <div className={styles.frame}>
        <header className={styles.top}>
          {/* heading: 이 화면에서는 워드마크가 페이지 제목(h1)입니다. */}
          <VaultMasthead count={relics.length} heading />
          <VaultMenu lead={<VaultIndex tiles={tiles} groups={groups} />} />
        </header>
        <p className={styles.hint} id="vault-hint">
          끌거나 휠·방향키로 사방을 둘러보고, 유물을 누르면 이야기를 엽니다.
        </p>
        <VaultCanvas tiles={separateSameImage(tiles)} />
        <div className={styles.bottom}>
          <VaultFooterInfo />
        </div>
      </div>
      {/* 움직임을 끄거나 자바스크립트가 없어 정적인 목록으로 보일 때만 나타나는 바닥글입니다(CSS가 정합니다). */}
      <div className={styles.staticFooter}>
        <SiteFooter />
      </div>
    </div>
  );
}
