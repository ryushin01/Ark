import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Table } from "@radix-ui/themes";
import keyBy from "lodash-es/keyBy";

import { countPeople } from "@/entities/genealogy";
import { getGenealogies } from "@/entities/genealogy/index.server";
import { getPantheon, getPantheons } from "@/entities/pantheon/index.server";
import { Notice, PageHeader } from "@/shared/ui/admin";

import { GenealogyForm } from "./GenealogyForm";

/** 계열별 계보 목록입니다. 계보가 없는 계열도 줄로 보여 주고 "만들기"로 이어 줍니다. */
export async function AdminGenealogiesPage({ saved }: { saved?: string }) {
  const [pantheons, genealogies] = await Promise.all([getPantheons(), getGenealogies()]);
  /** 계열의 주소 이름 → 계보. keyBy는 배열을 "열쇠 → 항목" 객체로 바꿉니다. */
  const genealogyByPantheon = keyBy(genealogies, "pantheonSlug");

  return (
    <>
      <PageHeader
        title="계보"
        description="계열 화면의 ‘신들의 계보’와 신 화면의 ‘가족’에 쓰입니다."
      />
      <Notice saved={saved} />
      <Table.Root variant="surface">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>계열</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>따른 문헌</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>사람</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>
              <span className="sr-only">관리</span>
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {pantheons.map((pantheon) => {
            const genealogy = genealogyByPantheon[pantheon.slug];
            const people = genealogy ? countPeople(genealogy.roots) : 0;
            // 계보가 있으면 "고치기", 없으면 "만들기". 보이는 글자와 링크 이름에 함께 씁니다.
            const actionLabel = people > 0 ? "고치기" : "만들기";
            return (
              <Table.Row key={pantheon.slug} align="center">
                <Table.RowHeaderCell>{pantheon.name}</Table.RowHeaderCell>
                <Table.Cell>{genealogy?.source ?? "—"}</Table.Cell>
                <Table.Cell>
                  {people > 0 ? (
                    `${people}명`
                  ) : (
                    <Badge color="gray" highContrast>
                      아직 없음
                    </Badge>
                  )}
                </Table.Cell>
                <Table.Cell justify="end">
                  <Button asChild size="1" variant="soft">
                    {/* 같은 글자의 링크가 줄마다 있어, 이름에 계열을 넣어 구별합니다. 예) "그리스 신화 계보 고치기" */}
                    <Link
                      href={`/admin/genealogies/${pantheon.slug}`}
                      aria-label={`${pantheon.name} 계보 ${actionLabel}`}
                    >
                      {actionLabel}
                    </Link>
                  </Button>
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
    </>
  );
}

/** 계열의 계보 고치기(없으면 여기서 처음 만듭니다) */
export async function AdminGenealogyEditPage({ slug }: { slug: string }) {
  const [pantheon, genealogies] = await Promise.all([getPantheon(slug), getGenealogies()]);
  if (!pantheon) notFound();
  // 계보가 아직 없는 계열이면 null을 넘겨 빈 폼으로 시작합니다.
  const genealogy = genealogies.find((item) => item.pantheonSlug === slug) ?? null;

  return (
    <>
      <PageHeader
        title={`${pantheon.name} 계보`}
        description={`공개 화면: /pantheons/${pantheon.slug}`}
      />
      <GenealogyForm pantheonSlug={slug} genealogy={genealogy} />
    </>
  );
}
