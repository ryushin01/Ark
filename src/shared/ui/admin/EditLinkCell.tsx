// Next.js의 링크. 화면 전체를 새로 받지 않고 필요한 부분만 바꿔 이동합니다.
import Link from "next/link";
import { Button, Table } from "@radix-ui/themes";

/**
 * 목록 표 끝의 "고치기" 칸입니다. 같은 글자의 링크가 줄마다 있으므로 링크 이름에 대상 이름을 넣어 구별합니다.
 * 보이는 글자("고치기")가 이름에 그대로 들어가게 합니다. (KWCAG 6.4.3 적절한 링크 텍스트, 6.5.3 레이블과 네임)
 */
export function EditLinkCell({ href, name }: { href: string; name: string }) {
  return (
    <Table.Cell justify="end">
      {/* asChild: Button이 자기 <button>을 그리지 않고, 모양만 자식(<a>)에게 입힙니다. "버튼처럼 보이는 링크"가 됩니다. */}
      <Button asChild size="1" variant="soft">
        {/* 화면 낭독기는 "제우스 고치기"로 읽습니다. */}
        <Link href={href} aria-label={`${name} 고치기`}>
          고치기
        </Link>
      </Button>
    </Table.Cell>
  );
}
