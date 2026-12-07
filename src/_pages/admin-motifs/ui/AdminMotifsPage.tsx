import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Table, Text } from "@radix-ui/themes";

import { getMotif, getMotifs } from "@/entities/motif/index.server";
import { EditLinkCell, Notice, PageHeader } from "@/shared/ui/admin";

import { MotifForm } from "./MotifForm";

/** 원형 비교의 모티프 목록 */
export async function AdminMotifsPage({ saved, deleted }: { saved?: string; deleted?: string }) {
  const motifs = await getMotifs();

  return (
    <>
      <PageHeader
        title="원형 비교"
        description="여러 신화 전통을 나란히 견주는 모티프. 화면에 놓이는 순서대로 보입니다."
        actions={
          <Button asChild>
            <Link href="/admin/motifs/new">새 모티프 추가</Link>
          </Button>
        }
      />
      <Notice saved={saved} deleted={deleted} />
      <Table.Root variant="surface">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>순서</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>모티프</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>공통 원형</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>이야기</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>
              {/* 눈에는 안 보이지만 화면 낭독기가 열 이름으로 읽습니다. */}
              <span className="sr-only">관리</span>
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {motifs.map((motif) => (
            <Table.Row key={motif.slug} align="center">
              <Table.Cell>{motif.order}</Table.Cell>
              <Table.RowHeaderCell>
                <Text weight="medium">{motif.label}</Text>
              </Table.RowHeaderCell>
              <Table.Cell>{motif.archetype}</Table.Cell>
              <Table.Cell>{motif.entries.length}편</Table.Cell>
              <EditLinkCell href={`/admin/motifs/${motif.slug}`} name={motif.label} />
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </>
  );
}

/** 모티프 만들기(slug 없음)·고치기 */
export async function AdminMotifEditPage({ slug }: { slug?: string }) {
  // 고칠 모티프와, 새 모티프의 기본 순서를 정하는 데 쓸 전체 목록을 함께 읽습니다.
  const [motif, motifs] = await Promise.all([slug ? getMotif(slug) : null, getMotifs()]);
  // 주소에 적힌 모티프가 없으면 404 화면을 보여 줍니다.
  if (slug && !motif) notFound();
  /** 새 모티프의 기본 순서: 지금 가장 큰 순서 + 1 */
  const nextOrder = Math.max(0, ...motifs.map((item) => item.order)) + 1;

  return (
    <>
      <PageHeader
        title={motif ? `${motif.label} 고치기` : "새 모티프 추가"}
        description="줄거리는 널리 알려진 판본의 큰 줄기만 적고, 전하는 글(출처 문헌)을 함께 적습니다."
      />
      <MotifForm motif={motif ?? undefined} nextOrder={nextOrder} />
    </>
  );
}
