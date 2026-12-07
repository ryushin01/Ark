// 주소 `/admin/figures`의 화면입니다. 라우트 파일은 얇게 두고, 실제 화면은 `_pages` 슬라이스에 있습니다(FSD).
// `(panel)`처럼 괄호로 감싼 폴더는 주소에 나타나지 않는 "묶음"입니다. 로그인한 뒤의 화면들이 같은 레이아웃을 쓰게 합니다.
import { AdminFiguresPage } from "@/_pages/admin-figures";
import { firstParam } from "@/shared/lib";

/** 이 화면의 <title>입니다. 화면마다 다른 제목을 줍니다(KWCAG 6.4.2 제목 제공). */
export const metadata = { title: "신·인물" };

/** 주소의 ?이름=값 을 꺼내 화면 컴포넌트에 넘깁니다. 같은 이름이 여러 번 올 수 있어 firstParam으로 첫 값만 씁니다. */
export default async function Page({ searchParams }: PageProps<"/admin/figures">) {
  const { pantheon, saved, deleted } = await searchParams;
  return (
    <AdminFiguresPage
      pantheon={firstParam(pantheon)}
      saved={firstParam(saved)}
      deleted={firstParam(deleted)}
    />
  );
}
