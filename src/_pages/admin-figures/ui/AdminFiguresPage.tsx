import Link from "next/link";
import { notFound } from "next/navigation";
// Radix에도 Link가 있어 이름이 겹칩니다. `as`로 다른 이름을 붙여 가져옵니다.
import { Button, Flex, Link as RadixLink, Table, Text } from "@radix-ui/themes";
import countBy from "lodash-es/countBy";

import { getExhibits } from "@/entities/exhibit/index.server";
import { getFigure, getFigures } from "@/entities/figure/index.server";
import { getPantheons } from "@/entities/pantheon/index.server";
import { EditLinkCell, Notice, PageHeader } from "@/shared/ui/admin";

import { sortByPantheon } from "../model/sort";
import { FigureForm } from "./FigureForm";

/** 주소의 값들: 거를 계열(?pantheon=), 방금 저장·삭제한 이름(?saved=, ?deleted=) */
type ListProps = { pantheon?: string; saved?: string; deleted?: string };

/** 신·인물 목록입니다. 계열로 거를 수 있습니다. 거르기는 상태가 아니라 주소(?pantheon=)로 하므로 서버 컴포넌트로 충분합니다. */
export async function AdminFiguresPage({ pantheon, saved, deleted }: ListProps) {
  const [figures, pantheons, exhibits] = await Promise.all([
    getFigures(),
    getPantheons(),
    getExhibits(),
  ]);
  // 찾기용 표를 한 번씩 만들어 둡니다(줄마다 목록을 훑지 않도록).
  /** 계열의 주소 이름 → 이름 */
  const pantheonNames = new Map(pantheons.map((item) => [item.slug, item.name]));
  const pantheonName = (slug: string) => pantheonNames.get(slug) ?? slug;
  /** 신의 주소 이름 → 자료 수. countBy는 { zeus: 4, athena: 2, … } 같은 객체를 만듭니다. */
  const exhibitCounts = countBy(exhibits, "figureSlug");
  // 고른 계열의 신만(고르지 않았으면 전부) 계열 순서대로
  const rows = sortByPantheon(
    figures.filter((figure) => !pantheon || figure.pantheonSlug === pantheon),
    pantheons,
  );

  return (
    <>
      <PageHeader
        title="신·인물"
        description={`${rows.length}명${pantheon ? ` · ${pantheonName(pantheon)}` : ""}`}
        actions={
          <Button asChild>
            <Link href="/admin/figures/new">새 신 추가</Link>
          </Button>
        }
      />
      <Notice saved={saved} deleted={deleted} />
      <nav aria-label="계열로 거르기">
        {/* asChild: Flex의 배치만 자식(<ul>)에 입힙니다. 목록의 의미는 그대로 남습니다. */}
        <Flex gap="3" wrap="wrap" mb="4" asChild>
          <ul>
            <li>
              <RadixLink asChild weight={pantheon ? "regular" : "bold"}>
                {/* 지금 고른 것은 굵기뿐 아니라 aria-current로도 알립니다. */}
                <Link href="/admin/figures" aria-current={pantheon ? undefined : "page"}>
                  전체
                </Link>
              </RadixLink>
            </li>
            {pantheons.map((item) => {
              const isCurrent = pantheon === item.slug;
              return (
                <li key={item.slug}>
                  <RadixLink asChild weight={isCurrent ? "bold" : "regular"}>
                    <Link
                      href={`/admin/figures?pantheon=${item.slug}`}
                      aria-current={isCurrent ? "page" : undefined}
                    >
                      {item.name}
                    </Link>
                  </RadixLink>
                </li>
              );
            })}
          </ul>
        </Flex>
      </nav>
      <Table.Root variant="surface">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>이름</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>계열</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>별칭</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>자료</Table.ColumnHeaderCell>
            {/* 눈에는 빈 칸이지만, 화면 낭독기에는 이 열이 무엇인지 알려 줍니다. */}
            <Table.ColumnHeaderCell>
              <span className="sr-only">관리</span>
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((figure) => (
            <Table.Row key={figure.slug} align="center">
              {/* RowHeaderCell: 이 칸이 줄의 제목이라는 뜻입니다. 화면 낭독기가 다른 칸을 읽을 때 함께 알려 줍니다. */}
              <Table.RowHeaderCell>
                <Flex direction="column">
                  <Text weight="medium">{figure.name}</Text>
                  <Text size="1" color="gray" lang="en">
                    {figure.nameEn}
                  </Text>
                </Flex>
              </Table.RowHeaderCell>
              <Table.Cell>{pantheonName(figure.pantheonSlug)}</Table.Cell>
              <Table.Cell>{figure.epithet}</Table.Cell>
              <Table.Cell>{exhibitCounts[figure.slug] ?? 0}점</Table.Cell>
              <EditLinkCell href={`/admin/figures/${figure.slug}`} name={figure.name} />
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </>
  );
}

/** 신·인물 만들기(slug 없음)·고치기(slug 있음). 두 화면이 같은 폼을 씁니다. */
export async function AdminFigureEditPage({ slug }: { slug?: string }) {
  const [figure, pantheons] = await Promise.all([
    // 만들기면 읽을 것이 없습니다. Promise.all에는 Promise가 아닌 값도 넣을 수 있습니다.
    slug ? getFigure(slug) : null,
    getPantheons(),
  ]);
  // 고치려는 신이 없으면 404
  if (slug && !figure) notFound();

  return (
    <>
      <PageHeader
        title={figure ? `${figure.name} 고치기` : "새 신 추가"}
        description={
          figure ? `주소: /figures/${figure.slug}` : "* 표시는 꼭 입력해야 하는 칸입니다."
        }
      />
      <FigureForm
        // null을 undefined로 바꿉니다(폼은 "없음"을 undefined로 받습니다).
        figure={figure ?? undefined}
        // 폼(클라이언트 컴포넌트)에는 필요한 두 값만 넘깁니다.
        pantheons={pantheons.map(({ slug: value, name }) => ({ slug: value, name }))}
      />
    </>
  );
}
