import { AdminMotifEditPage } from "@/_pages/admin-motifs";

/** 이 화면의 <title>입니다. 화면마다 다른 제목을 줍니다(KWCAG 6.4.2 제목 제공). */
export const metadata = { title: "새 모티프 추가" };

/** 값을 넘기지 않으면 "새로 만들기" 화면이 됩니다(고치기 화면과 같은 컴포넌트). */
export default function Page() {
  return <AdminMotifEditPage />;
}
