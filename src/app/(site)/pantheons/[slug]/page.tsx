// 주소 `/pantheons/[slug]`의 화면입니다. 라우트 파일은 얇게 두고, 실제 화면은 `_pages` 슬라이스에 있습니다(FSD).
import { generatePantheonMetadata, generatePantheonParams, PantheonPage } from "@/_pages/pantheon";

/** 빌드할 때 미리 만들어 둘 주소 목록입니다. Next.js가 이 이름(generateStaticParams)을 찾아 부릅니다. */
export const generateStaticParams = generatePantheonParams;

/** 이 화면의 <head> 정보를 만듭니다. Next.js 16에서는 params가 Promise라 await로 꺼냅니다. */
export async function generateMetadata({ params }: PageProps<"/pantheons/[slug]">) {
  return generatePantheonMetadata((await params).slug);
}

/** 주소의 [대괄호] 자리에 온 값을 꺼내 화면 컴포넌트에 넘깁니다. `PageProps<"…">`는 Next.js가 주소별로 만들어 주는 타입입니다. */
export default async function Page({ params }: PageProps<"/pantheons/[slug]">) {
  return <PantheonPage slug={(await params).slug} />;
}
