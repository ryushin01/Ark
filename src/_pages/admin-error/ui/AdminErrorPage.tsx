// 오류 경계가 그리는 화면은 클라이언트 컴포넌트여야 합니다.
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, Callout, Flex, Heading, Text } from "@radix-ui/themes";

import { errorDigest, reportError } from "@/shared/lib";

/** error: 잡힌 오류, retry: 실패한 부분을 다시 그려 보는 함수 */
type ErrorPageProps = { error: unknown; retry: () => void };

/** 어드민 오류 화면입니다(Radix Themes). 저장 중이던 내용은 사라질 수 있음을 알립니다. */
export function AdminErrorPage({ error, retry }: ErrorPageProps) {
  const digest = errorDigest(error);

  // 오류를 콘솔에 찍고 오류 수집으로 보냅니다(그린 뒤에 하는 바깥일).
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);

  return (
    <Flex direction="column" gap="4" align="start" p="4" maxWidth="720px" mx="auto" mt="6">
      <Heading as="h1" size="7">
        화면을 불러오지 못했습니다
      </Heading>
      {/* role="alert": 나타나는 즉시 화면 낭독기가 읽습니다. */}
      <Callout.Root color="red" role="alert" highContrast>
        <Callout.Text>
          데이터베이스나 저장소가 잠시 응답하지 않았을 수 있습니다. 다시 시도해도 같으면 잠시 뒤에
          들어와 주세요.
          {digest && ` (오류 식별자: ${digest})`}
        </Callout.Text>
      </Callout.Root>
      <Text as="p" size="2" color="gray">
        저장하던 중이었다면 저장되지 않았을 수 있습니다. 목록에서 결과를 확인해 주세요.
      </Text>
      <Flex gap="3">
        <Button onClick={() => retry()}>다시 시도</Button>
        {/* asChild: 버튼 모양을 링크(<a>)에 입힙니다. */}
        <Button asChild variant="soft" color="gray">
          <Link href="/admin">대시보드로 가기</Link>
        </Button>
      </Flex>
    </Flex>
  );
}
