import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Link as RadixLink, Table } from "@radix-ui/themes";
import countBy from "lodash-es/countBy";

import { getExhibits } from "@/entities/exhibit/index.server";
import { getFigures } from "@/entities/figure/index.server";
import { getPantheon, getPantheons } from "@/entities/pantheon/index.server";
import { EditLinkCell, Notice, PageHeader } from "@/shared/ui/admin";

import { PantheonForm } from "./PantheonForm";

/** 신화 계열 목록 */
export async function AdminPantheonsPage({ saved, deleted }: { saved?: string; deleted?: string }) {
  const [pantheons, figures] = await Promise.all([getPantheons(), getFigures()]);
  /** 계열의 주소 이름 → 신의 수. 계열마다 신 목록 전체를 세지 않도록 한 번에 셉니다. */
  const figureCounts = countBy(figures, "pantheonSlug");

  return (
    <>
      <PageHeader
        title="신화 계열"
        description="연대기는 정렬용 연도 순서로 보입니다."
        actions={
          <Button asChild>
            <Link href="/admin/pantheons/new">새 계열 추가</Link>
          </Button>
        }
      />
      <Notice saved={saved} deleted={deleted} />
      <Table.Root variant="surface">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>이름</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>시기</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>가장 이른 문헌</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>신</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>
              <span className="sr-only">관리</span>
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {pantheons.map((pantheon) => (
            <Table.Row key={pantheon.slug} align="center">
              <Table.RowHeaderCell>{pantheon.name}</Table.RowHeaderCell>
              <Table.Cell>{pantheon.eraLabel}</Table.Cell>
              <Table.Cell>{pantheon.earliestSource}</Table.Cell>
              <Table.Cell>
                {/* 신의 수를 누르면 그 계열로 거른 신 목록으로 갑니다. */}
                <RadixLink asChild>
                  <Link href={`/admin/figures?pantheon=${pantheon.slug}`}>
                    {figureCounts[pantheon.slug] ?? 0}명
                  </Link>
                </RadixLink>
              </Table.Cell>
              <EditLinkCell href={`/admin/pantheons/${pantheon.slug}`} name={pantheon.name} />
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </>
  );
}

/** 신화 계열 만들기(slug 없음)·고치기 */
export async function AdminPantheonEditPage({ slug }: { slug?: string }) {
  const [pantheon, exhibits] = await Promise.all([slug ? getPantheon(slug) : null, getExhibits()]);
  if (slug && !pantheon) notFound();

  return (
    <>
      <PageHeader
        title={pantheon ? `${pantheon.name} 고치기` : "새 계열 추가"}
        description={
          pantheon
            ? `주소: /pantheons/${pantheon.slug}`
            : "대표 자료는 지금 있는 자료에서 고르고, 신과 자료를 추가한 뒤 바꿀 수 있습니다."
        }
      />
      <PantheonForm
        pantheon={pantheon ?? undefined}
        // 폼에는 고르기 목록에 필요한 두 값만 넘깁니다(자료 수백 점의 그림 정보까지 보내지 않습니다).
        exhibits={exhibits.map(({ id, title }) => ({ id, title }))}
      />
    </>
  );
}
