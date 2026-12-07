import { Callout } from "@radix-ui/themes";

/**
 * 저장·삭제 뒤 목록 위에 보여 주는 안내입니다.
 * 저장 액션이 `/admin/figures?saved=odin`처럼 주소에 결과를 실어 보내면, 목록 화면이 그 값을 읽어 여기로 넘깁니다.
 */
export function Notice({ saved, deleted }: { saved?: string; deleted?: string }) {
  // 둘 다 없으면(그냥 목록을 연 경우) 아무것도 그리지 않습니다.
  if (!saved && !deleted) return null;
  return (
    // role="status": 화면 낭독기가 결과를 읽어 줍니다.
    <Callout.Root color="green" role="status" mb="4">
      <Callout.Text>
        {saved ? `'${saved}'을(를) 저장했습니다.` : `'${deleted}'을(를) 삭제했습니다.`}
      </Callout.Text>
    </Callout.Root>
  );
}
