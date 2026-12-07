import { AdminMotifEditPage } from "@/_pages/admin-motifs";

/** 이 화면의 <title>입니다. 화면마다 다른 제목을 줍니다(KWCAG 6.4.2 제목 제공). */
export const metadata = { title: "모티프 고치기" };

/** 주소의 [대괄호] 자리에 온 값을 꺼내 화면 컴포넌트에 넘깁니다. `PageProps<"…">`는 Next.js가 주소별로 만들어 주는 타입입니다. */
export default async function Page({ params }: PageProps<"/admin/motifs/[slug]">) {
  return <AdminMotifEditPage slug={(await params).slug} />;
}
