// 폼의 결과 상태를 다루므로 클라이언트 컴포넌트입니다.
"use client";

import { useActionState } from "react";
import { Button, Callout, Card, Flex, Grid, Heading, Text } from "@radix-ui/themes";

import {
  type ArchiveImage,
  fieldProps,
  formatCredit,
  INITIAL_FORM_STATE,
  useSubmitLock,
} from "@/shared/lib";
import {
  ConfirmDeleteButton,
  FileInput,
  FormStatus,
  TextAreaInput,
  TextInput,
} from "@/shared/ui/admin";
import { SafeImage } from "@/shared/ui/safe-image";

import { addWorkImageAction, removeWorkImageAction } from "../api/image-actions";

type WorkImagesProps = {
  slug: string;
  title: string;
  images: ArchiveImage[];
  /** 이미지 업로드를 쓸 수 있는지 (Supabase 연결 여부) */
  canUpload: boolean;
};

/** 작품 이미지 목록과 추가 폼입니다. 아카이브의 스와이프 갤러리에 나오는 이미지입니다. */
export function WorkImages({ slug, title, images, canUpload }: WorkImagesProps) {
  const [state, action, isPending] = useActionState(
    addWorkImageAction.bind(null, slug),
    INITIAL_FORM_STATE,
  );
  // 이 폼은 저장한 뒤에도 같은 화면에 머무릅니다. 성공해도 잠금을 풀어 다음 그림을 이어서 올릴 수 있게 합니다.
  const lock = useSubmitLock(state, { releaseOnSuccess: true });
  // 성공했으면 칸을 비우고, 실패했으면 방금 입력한 값을 다시 채웁니다.
  const field = fieldProps(state.status === "success" ? INITIAL_FORM_STATE : state, {});

  return (
    // asChild: Flex의 배치를 자식(<section>)에 입혀, 의미 있는 요소 하나로 만듭니다.
    <Flex direction="column" gap="4" asChild>
      <section aria-labelledby="work-images-title">
        <Heading as="h2" size="5" id="work-images-title">
          작품 이미지 <Text color="gray">{images.length}장</Text>
        </Heading>
        <Callout.Root color="orange" highContrast>
          <Callout.Text>
            작품 일러스트는 저작권자가 있습니다. 권리 표기와 출처를 함께 적고, 공개 전에 사용 허락을
            확인해 주세요. 아카이브는 기능 플래그를 켜기 전까지 공개 화면에 나오지 않습니다.
          </Callout.Text>
        </Callout.Root>

        {images.length > 0 && (
          <Grid columns={{ initial: "1", sm: "2", md: "3" }} gap="3" asChild>
            <ul>
              {images.map((image) => (
                <li key={image.src}>
                  <Card>
                    <Flex direction="column" gap="2">
                      <SafeImage
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        sizes="240px"
                        style={{ width: "100%", height: "auto" }}
                      />
                      <Text size="1" color="gray">
                        {formatCredit(image.credit)}
                      </Text>
                      {/* 어느 그림을 지울지(작품과 그림 주소)를 액션에 미리 채워 넘깁니다. */}
                      <ConfirmDeleteButton
                        name={`${title} 이미지`}
                        onDelete={removeWorkImageAction.bind(null, slug, image.src)}
                      />
                    </Flex>
                  </Card>
                </li>
              ))}
            </ul>
          </Grid>
        )}

        <FormStatus state={state} />
        <form action={action} onSubmit={lock} noValidate>
          {/* 제출할 때마다 다시 만들어 값을 새로 채웁니다(성공하면 빈 칸으로). */}
          <Flex key={state.submittedAt ?? "initial"} direction="column" gap="4">
            <FileInput
              name="image"
              label="이미지 추가"
              required
              disabled={!canUpload}
              error={state.fieldErrors?.image?.[0]}
              hint={
                canUpload
                  ? "JPG·PNG·WebP, 4MB 이하. 오류가 나면 파일을 다시 골라 주세요."
                  : "이미지 업로드는 Supabase를 연결해야 쓸 수 있습니다."
              }
            />
            <TextAreaInput {...field("alt")} label="대체 텍스트" required rows={2} />
            <Grid columns={{ initial: "1", sm: "3" }} gap="4">
              <TextInput {...field("artist")} label="작가" hint="모르면 비워 둡니다." />
              <TextInput
                {...field("license")}
                label="권리 표기"
                required
                hint="예) © 2004 TYPE-MOON"
              />
              <TextInput {...field("sourceUrl")} label="출처 주소" required type="url" />
            </Grid>
            <Flex>
              <Button type="submit" variant="soft" disabled={isPending || !canUpload}>
                {isPending ? "올리는 중…" : "이미지 추가"}
              </Button>
            </Flex>
          </Flex>
        </form>
      </section>
    </Flex>
  );
}
