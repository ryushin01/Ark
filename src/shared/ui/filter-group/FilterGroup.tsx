import { HandCircle } from "../hand";
import styles from "./FilterGroup.module.css";

/**
 * 고를 수 있는 항목 하나입니다.
 * 제네릭 `<T extends string>`: value의 타입을 쓰는 쪽이 정합니다. 예) "all" | "europe" | "asia"
 * 그러면 onChange가 돌려주는 값도 그 타입이라, 엉뚱한 글자가 들어갈 수 없습니다.
 */
export type FilterOption<T extends string> = {
  value: T;
  label: string;
  /** 이 항목을 고르면 나올 개수. 개수가 뜻이 없는 묶음(보기 방식 고르기 등)에서는 뺍니다. */
  count?: number;
};

type FilterGroupProps<T extends string> = {
  /** 묶음의 이름 (화면 낭독기가 "대륙으로 거르기, 그룹"처럼 읽습니다) */
  label: string;
  options: FilterOption<T>[];
  /** 지금 고른 값 */
  value: T;
  /** 다른 값을 골랐을 때 불립니다. 상태는 이 컴포넌트가 아니라 부모가 갖습니다(제어 컴포넌트). */
  onChange: (value: T) => void;
};

/** 하나를 고르는 버튼 묶음입니다. 고른 버튼은 aria-pressed로 알리고, 색이 아니라 손으로 그린 타원으로 표시합니다. */
export function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterGroupProps<T>) {
  return (
    // role="group" + aria-label: 버튼들이 한 묶음이라는 것과 그 이름을 보조기기에 알립니다.
    <div role="group" aria-label={label} className={styles.group}>
      {options.map((option) => {
        // 이 버튼이 지금 고른 것인지. 두 군데서 쓰므로 한 번만 계산합니다.
        const isSelected = value === option.value;
        return (
          <button
            // key: 목록을 그릴 때 React가 항목을 구분하는 이름표. 순서(index)가 아니라 고유한 값을 씁니다.
            key={option.value}
            // type을 적지 않으면 form 안에서 submit으로 동작하므로 항상 적습니다.
            type="button"
            className={styles.button}
            // 눌린(고른) 상태를 화면 낭독기에 알립니다.
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
          >
            {/* 고른 버튼에만 타원을 그립니다. 색에만 기대지 않는 표시입니다(KWCAG 5.3.1). */}
            {isSelected && <HandCircle className={styles.circle} />}
            {option.label}
            {/* 개수를 준 항목에만 숫자를 붙입니다. 0도 보여 줘야 하므로 "값이 있는지"로 확인합니다. */}
            {option.count !== undefined && <span className={styles.count}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
