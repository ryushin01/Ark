import { notFound } from "next/navigation";
import { Flex, Table, Text } from "@radix-ui/themes";

import { EXHIBIT_KIND_LABEL } from "@/entities/exhibit";
import { getExhibit, getExhibits } from "@/entities/exhibit/index.server";
import { getFigures } from "@/entities/figure/index.server";
import { isSupabaseEnabled } from "@/shared/api/index.server";
import { EditLinkCell, Notice, PageHeader } from "@/shared/ui/admin";
import { SafeImage } from "@/shared/ui/safe-image";

import { ExhibitForm } from "./ExhibitForm";

/** 목록의 작은 미리보기 그림의 폭(px) */
const THUMB_WIDTH = 48;

/** 소장 자료 목록 */
export async function AdminExhibitsPage({ saved, deleted }: { saved?: string; deleted?: string }) {
  const [exhibits, figures] = await Promise.all([getExhibits(), getFigures()]);
  // "신의 주소 이름 → 이름" 표. 자료 수백 줄마다 신 목록을 훑지 않도록 한 번 만들어 둡니다.
  const figureNames = new Map(figures.map((figure) => [figure.slug, figure.name]));

  return (
    <>
      <PageHeader
        title="소장 자료"
        description={`${exhibits.length}점 · 이미지 업로드는 Supabase 연결 후 사용할 수 있습니다.`}
      />
      <Notice saved={saved} deleted={deleted} />
      <Table.Root variant="surface">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>
              <span className="sr-only">미리보기</span>
            </Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>자료</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>신</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>라이선스</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>
              <span className="sr-only">관리</span>
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {exhibits.map((exhibit) => (
            <Table.Row key={exhibit.id} align="center">
              <Table.Cell>
                <SafeImage
                  src={exhibit.image.src}
                  // 옆 칸에 자료 이름이 있으므로 미리보기는 장식입니다.
                  alt=""
                  width={THUMB_WIDTH}
                  // 원본 비율에 맞춘 높이를 알려 줘, 그림이 뜨기 전에도 자리를 잡아 둡니다(레이아웃 밀림 방지).
                  height={Math.round((THUMB_WIDTH * exhibit.image.height) / exhibit.image.width)}
                  style={{ maxHeight: 64, width: THUMB_WIDTH, objectFit: "cover" }}
                />
              </Table.Cell>
              <Table.RowHeaderCell>
                <Flex direction="column">
                  <Text weight="medium">{exhibit.title}</Text>
                  <Text size="1" color="gray">
                    {EXHIBIT_KIND_LABEL[exhibit.kind]}
                    {exhibit.dateLabel && ` · ${exhibit.dateLabel}`}
                  </Text>
                </Flex>
              </Table.RowHeaderCell>
              <Table.Cell>{figureNames.get(exhibit.figureSlug) ?? exhibit.figureSlug}</Table.Cell>
              <Table.Cell>{exhibit.image.credit.license}</Table.Cell>
              <EditLinkCell href={`/admin/exhibits/${exhibit.id}`} name={exhibit.title} />
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </>
  );
}

/** 자료 만들기(id 없음)·고치기 */
export async function AdminExhibitEditPage({ id }: { id?: string }) {
  const [exhibit, figures] = await Promise.all([id ? getExhibit(id) : null, getFigures()]);
  if (id && !exhibit) notFound();
  // 두 화면이 같은 폼을 쓰므로 변수에 담아 둡니다(JSX도 값입니다).
  const form = (
    <ExhibitForm
      exhibit={exhibit ?? undefined}
      figures={figures.map(({ slug, name }) => ({ slug, name }))}
      // 업로드는 Supabase가 있어야 됩니다. 서버만 아는 값이라 여기서 확인해 넘깁니다.
      canUpload={isSupabaseEnabled()}
    />
  );

  // 새로 만들기: 폼만
  if (!exhibit) {
    return (
      <>
        <PageHeader title="새 자료 추가" description="* 표시는 꼭 입력해야 하는 칸입니다." />
        {form}
      </>
    );
  }

  // 고치기: 왼쪽에 지금 이미지, 오른쪽에 폼
  return (
    <>
      <PageHeader title={`${exhibit.title} 고치기`} />
      {/* 좁은 화면은 위아래로, 넓은 화면은 좌우로 놓습니다. */}
      <Flex gap="6" direction={{ initial: "column", md: "row" }} align="start">
        <figure style={{ margin: 0, flex: "0 0 240px" }}>
          <SafeImage
            src={exhibit.image.src}
            alt={exhibit.image.alt}
            width={exhibit.image.width}
            height={exhibit.image.height}
            sizes="240px"
            style={{ width: 240, height: "auto" }}
          />
          <Text as="p" size="1" color="gray" mt="2">
            지금 이미지
          </Text>
        </figure>
        {/* minWidth: 0 → flex 안에서 긴 내용이 칸을 밀어내지 않게 합니다. */}
        <div style={{ flex: 1, minWidth: 0, width: "100%" }}>{form}</div>
      </Flex>
    </>
  );
}
