// Suspense: 안쪽이 준비될 때까지 fallback을 먼저 보여 주는 React 컴포넌트입니다.
import { type ReactNode, Suspense } from "react";
// redirect: 서버에서 다른 주소로 보내는 Next.js 함수입니다. 부르는 순간 그리기를 멈춥니다.
import { redirect } from "next/navigation";
// Radix의 안내 상자, 가로·세로 배치, 돌아가는 표시입니다.
import { Callout, Flex, Spinner } from "@radix-ui/themes";

// 서버 전용 데이터 읽기 함수는 index.server.ts로만 내보냅니다(브라우저 번들에 섞이지 않게).
import { getPantheons } from "@/entities/pantheon/index.server";
import { isUsingFallbackData } from "@/shared/api/index.server";
import { getAdminSession } from "@/shared/auth/index.server";
// 어드민의 머리글·메뉴 틀입니다.
import { AdminShell } from "@/widgets/admin-shell";

/**
 * 로그인 확인 → 틀 그리기를 하는 비동기 서버 컴포넌트입니다.
 * 서버 컴포넌트는 async 함수로 만들 수 있어, 그리기 전에 필요한 값을 await로 기다릴 수 있습니다.
 */
async function Panel({ children }: { children: ReactNode }) {
  // 쿠키에서 로그인 정보를 읽습니다. 없거나 만료됐으면 null입니다.
  const session = await getAdminSession();
  // 로그인하지 않았으면 로그인 화면으로 보냅니다. redirect는 예외를 던져 여기서 함수가 끝납니다.
  if (!session) redirect("/admin/login");
  // 데이터를 한 번 읽어 봅니다. 값을 쓰려는 것이 아니라, Supabase에 닿는지 확인하려는 것입니다.
  // (읽기가 실패하면 내장 데이터로 대신하면서 "대체 중" 표시가 켜집니다)
  await getPantheons();
  // 위 읽기가 내장 데이터로 대신됐는지 봅니다.
  const usingFallback = isUsingFallbackData();
  return (
    // role(관리자 / 데모)을 넘겨 틀이 데모 안내를 보여 줄 수 있게 합니다.
    <AdminShell role={session.role}>
      {/* 조건이 참일 때만 그립니다. role="status"라 화면 낭독기가 바뀐 안내를 읽어 줍니다. */}
      {usingFallback && (
        <Callout.Root role="status" color="amber" highContrast mb="4">
          <Callout.Text>
            데이터베이스에 연결하지 못해 오프라인 데이터로 표시 중입니다. 지금은 저장할 수 없습니다.
          </Callout.Text>
        </Callout.Root>
      )}
      {children}
    </AdminShell>
  );
}

/**
 * 로그인한 뒤의 어드민 화면 레이아웃입니다.
 * Panel은 쿠키를 읽으므로 요청마다 그려야 합니다. `cacheComponents`를 켠 Next.js에서는 이런 부분을
 * Suspense로 감싸야 하고, 그 바깥(정적인 껍데기)은 미리 만들어 바로 보냅니다.
 */
export function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      // Panel이 준비되기 전까지 가운데에 돌아가는 표시를 보여 줍니다.
      fallback={
        <Flex justify="center" p="9">
          <Spinner size="3" />
        </Flex>
      }
    >
      <Panel>{children}</Panel>
    </Suspense>
  );
}
