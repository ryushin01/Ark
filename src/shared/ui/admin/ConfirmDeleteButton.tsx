// 눌렀을 때의 동작과 상태가 있으므로 클라이언트 컴포넌트입니다.
"use client";

// useTransition: 오래 걸리는 일을 "전환"으로 돌리고, 진행 중인지(isPending)를 알려 주는 훅입니다.
import { useRef, useState, useTransition } from "react";
import { AlertDialog, Button, Callout, Flex } from "@radix-ui/themes";

import type { FormState } from "@/shared/lib";

type ConfirmDeleteButtonProps = {
  /** 지울 대상 이름 (예: "제우스") */
  name: string;
  /** 삭제 Server Action. 실패하면 오류 상태를 돌려주고, 성공하면 목록으로 이동합니다(돌아오지 않음). */
  onDelete: () => Promise<FormState | void>;
};

/**
 * 확인 대화상자를 거쳐 삭제합니다.
 * 두 번 보내지 않도록 누르는 순간 `useRef`로 잠급니다(`isPending`은 다음 렌더에야 바뀜).
 * 성공하면 목록으로 떠나므로 실패했을 때만 풉니다.
 */
export function ConfirmDeleteButton({ name, onDelete }: ConfirmDeleteButtonProps) {
  // isPending: 삭제가 진행 중이면 true. startTransition: 그 안의 일을 전환으로 실행합니다.
  const [isPending, startTransition] = useTransition();
  // 실패했을 때 보여 줄 문장
  const [error, setError] = useState<string | null>(null);
  // 즉시 반영되는 잠금
  const locked = useRef(false);

  const remove = () => {
    // 이미 보내는 중이면 무시합니다.
    if (locked.current) return;
    locked.current = true;
    // React 19에서는 startTransition에 async 함수를 넘길 수 있습니다. 끝날 때까지 isPending이 true입니다.
    startTransition(async () => {
      const result = await onDelete();
      // 성공하면 redirect로 화면을 떠나 여기까지 오지 않습니다. 돌아왔다면 결과를 확인합니다.
      if (result?.status === "error") {
        // 실패했으니 다시 누를 수 있게 풀고, 이유를 보여 줍니다.
        locked.current = false;
        setError(result.message ?? "삭제하지 못했습니다.");
      } else setError(null);
    });
  };

  return (
    <Flex direction="column" gap="2" align="start">
      {/* AlertDialog: "정말 할까요?"를 묻는 모달. 초점 가두기, Esc로 닫기, 닫힌 뒤 초점 복귀를 Radix가 처리합니다. */}
      <AlertDialog.Root>
        {/* Trigger 안의 버튼을 누르면 대화상자가 열립니다. */}
        <AlertDialog.Trigger>
          <Button type="button" color="red" variant="soft" disabled={isPending}>
            삭제
          </Button>
        </AlertDialog.Trigger>
        <AlertDialog.Content maxWidth="420px">
          {/* Title·Description은 대화상자의 이름과 설명으로 화면 낭독기에 읽힙니다. */}
          <AlertDialog.Title>{name}을(를) 삭제할까요?</AlertDialog.Title>
          <AlertDialog.Description size="2">
            삭제하면 공개 사이트에서도 바로 사라지고 되돌릴 수 없습니다.
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            {/* Cancel·Action으로 감싼 버튼은 누르면 대화상자를 닫습니다. */}
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray">
                취소
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button color="red" disabled={isPending} onClick={remove}>
                삭제
              </Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
      {/* 실패 안내. role="alert"라 나타나는 즉시 읽힙니다. */}
      {error && (
        <Callout.Root color="red" role="alert">
          <Callout.Text>{error}</Callout.Text>
        </Callout.Root>
      )}
    </Flex>
  );
}
