// FileInput이 상태(고르자마자 검사한 결과)를 가지므로 클라이언트 모듈입니다.
"use client";

import { type ComponentProps, useState } from "react";
import { Select, TextArea, TextField } from "@radix-ui/themes";

import { describeUploadProblem, UPLOAD } from "@/shared/config";

import { FormField } from "./FormField";

/** 모든 입력 칸이 함께 받는 속성 */
type BaseProps = {
  /** 폼으로 보낼 때의 이름. 이 값을 id로도 씁니다. */
  name: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  /** 처음 채워 둘 값. value가 아니라 defaultValue를 쓰는 "비제어" 입력이라, 값은 브라우저(DOM)가 갖고 있습니다. */
  defaultValue?: string;
};

/**
 * 한 줄 입력입니다. 레이블·안내·오류가 연결되어 있습니다.
 * 속성 타입: BaseProps에 Radix TextField의 나머지 속성(type, placeholder 등)을 더하되,
 * 겹치는 이름과 id는 `Omit`으로 뺐습니다(우리가 정하므로).
 */
export function TextInput({
  name,
  label,
  hint,
  error,
  required,
  defaultValue,
  // 위에서 꺼내지 않은 나머지 속성을 rest에 모읍니다.
  ...rest
}: BaseProps & Omit<ComponentProps<typeof TextField.Root>, keyof BaseProps | "id">) {
  return (
    <FormField id={name} label={label} hint={hint} error={error} required={required}>
      {/* FormField가 안내·오류 id와 오류 여부를 넘겨줍니다. */}
      {(describedBy, invalid) => (
        <TextField.Root
          {...rest}
          id={name}
          name={name}
          defaultValue={defaultValue}
          aria-describedby={describedBy}
          // false일 때 aria-invalid="false"를 붙이지 않으려고 undefined로 바꿉니다.
          aria-invalid={invalid || undefined}
        />
      )}
    </FormField>
  );
}

/** 여러 줄 입력 */
export function TextAreaInput({
  name,
  label,
  hint,
  error,
  required,
  defaultValue,
  rows = 6,
}: BaseProps & { rows?: number }) {
  return (
    <FormField id={name} label={label} hint={hint} error={error} required={required}>
      {(describedBy, invalid) => (
        <TextArea
          id={name}
          name={name}
          rows={rows}
          defaultValue={defaultValue}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
        />
      )}
    </FormField>
  );
}

/** 목록에서 고르기(Radix Select). name을 주면 Radix가 숨은 입력을 만들어 폼에 값을 실어 줍니다. */
export function SelectInput({
  name,
  label,
  hint,
  error,
  required,
  defaultValue,
  placeholder = "고르세요",
  options,
}: BaseProps & { placeholder?: string; options: { value: string; label: string }[] }) {
  return (
    <FormField id={name} label={label} hint={hint} error={error} required={required}>
      {(describedBy, invalid) => (
        // 빈 글자("")를 주면 Radix가 오류를 내므로 undefined로 바꿔 "고르지 않음" 상태로 둡니다.
        <Select.Root name={name} defaultValue={defaultValue || undefined}>
          {/* 레이블과 이어지는 것은 눌러서 여는 Trigger입니다. */}
          <Select.Trigger
            id={name}
            placeholder={placeholder}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
          />
          <Select.Content>
            {options.map((option) => (
              <Select.Item key={option.value} value={option.value}>
                {option.label}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      )}
    </FormField>
  );
}

/**
 * 이미지 파일 고르기
 * 고르는 즉시 형식과 크기(4MB)를 확인해, 서버로 보내기 전에 알려 줍니다. 문제가 있는 파일은 칸에서 비웁니다.
 * 서버 오류가 나면 파일은 다시 골라야 합니다. (보안상 브라우저가 파일 칸을 코드로 다시 채우지 못합니다)
 */
export function FileInput({
  name,
  label,
  hint,
  error,
  required,
  disabled,
}: Omit<BaseProps, "defaultValue"> & { disabled?: boolean }) {
  // 브라우저에서 바로 찾아낸 문제. 서버가 준 오류(error)보다 먼저 보여 줍니다.
  const [clientError, setClientError] = useState<string | null>(null);

  return (
    // `??`: 왼쪽이 null·undefined일 때만 오른쪽을 씁니다.
    <FormField id={name} label={label} hint={hint} error={clientError ?? error} required={required}>
      {(describedBy, invalid) => (
        <input
          id={name}
          name={name}
          type="file"
          // 파일 고르기 창이 받는 형식만 보여 주게 합니다. (그래도 다른 파일을 고를 수 있어 아래에서 다시 검사합니다)
          accept={UPLOAD.types.join(",")}
          disabled={disabled}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className="ark-file-input"
          onChange={(event) => {
            // 고른 파일(하나만 받으므로 첫 번째)
            const file = event.currentTarget.files?.[0];
            // 문제가 있으면 안내 문장, 없으면 null
            const problem = file ? describeUploadProblem(file) : null;
            setClientError(problem);
            // 문제가 있는 파일은 칸에서 비워, 그대로 보내지 못하게 합니다.
            if (problem) event.currentTarget.value = "";
          }}
        />
      )}
    </FormField>
  );
}
