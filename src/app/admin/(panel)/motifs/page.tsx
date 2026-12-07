import { AdminMotifsPage } from "@/_pages/admin-motifs";
import { firstParam } from "@/shared/lib";

/** 이 화면의 <title>입니다. 화면마다 다른 제목을 줍니다(KWCAG 6.4.2 제목 제공). */
export const metadata = { title: "원형 비교" };

/** 주소의 ?이름=값 을 꺼내 화면 컴포넌트에 넘깁니다. 같은 이름이 여러 번 올 수 있어 firstParam으로 첫 값만 씁니다. */
export default async function Page({ searchParams }: PageProps<"/admin/motifs">) {
  const { saved, deleted } = await searchParams;
  return <AdminMotifsPage saved={firstParam(saved)} deleted={firstParam(deleted)} />;
}
