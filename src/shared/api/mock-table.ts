/**
 * 메모리에 두는 목업 테이블
 * Supabase를 연결하지 않았을 때 쓰는 저장소입니다. 서버 프로세스가 다시 시작되면 시드 데이터로 돌아갑니다.
 */

/** 목업 테이블이 할 수 있는 일. 제네릭 `<T>`가 행 하나의 타입입니다. */
export type MockTable<T> = {
  list: () => T[];
  /** predicate: "이 행이 맞는가"를 판단하는 함수 */
  find: (predicate: (row: T) => boolean) => T | undefined;
  insert: (row: T) => T;
  update: (predicate: (row: T) => boolean, row: T) => T | undefined;
  remove: (predicate: (row: T) => boolean) => boolean;
  /** 테스트에서 시드 데이터로 되돌립니다. */
  reset: () => void;
};

/**
 * 모든 목업 테이블을 담아 두는 곳입니다. 모듈 변수가 아니라 globalThis에 둡니다.
 * 개발 서버는 파일을 고칠 때마다 모듈을 다시 불러오는데(HMR), 모듈 변수는 그때마다 초기화됩니다.
 * globalThis는 프로세스가 살아 있는 동안 유지되므로, 고쳐 가며 넣은 데이터가 사라지지 않습니다.
 * 타입에는 "__arkMockTables라는 속성이 있을 수 있다"는 것만 덧붙여 알려 줍니다.
 */
const registry: typeof globalThis & { __arkMockTables?: Map<string, unknown[]> } = globalThis;

export function createMockTable<T>(name: string, seed: readonly T[]): MockTable<T> {
  // `??=`: 아직 없을 때만 새 Map을 만들어 넣습니다.
  registry.__arkMockTables ??= new Map();
  const tables = registry.__arkMockTables;
  /** 시드를 깊은 복사한 새 행 목록. structuredClone은 중첩된 객체·배열까지 통째로 복사합니다. */
  const freshRows = () => structuredClone([...seed]);
  /** 이 테이블의 행 목록을 돌려줍니다. 처음 쓸 때 시드로 채웁니다(필요해질 때 만드는 "지연 초기화"). */
  const rows = () => {
    if (!tables.has(name)) tables.set(name, freshRows());
    // 저장소는 여러 테이블을 함께 담느라 unknown[]으로 되어 있습니다.
    // 이 이름으로는 항상 T만 넣으므로(위와 아래의 set·push) T[]로 다뤄도 안전합니다.
    return tables.get(name) as T[];
  };

  // 밖으로 내주는 값과 받는 값은 모두 복사본입니다.
  // 원본을 그대로 주면 받은 쪽이 객체를 고쳤을 때 "저장하지도 않았는데" 테이블이 바뀝니다.
  return {
    list: () => structuredClone(rows()),
    find: (predicate) => {
      const row = rows().find(predicate);
      // 찾았으면 복사본을, 못 찾았으면 undefined를 그대로 돌려줍니다.
      return row && structuredClone(row);
    },
    insert: (row) => {
      rows().push(structuredClone(row));
      return row;
    },
    update: (predicate, row) => {
      const table = rows();
      // 몇 번째 행인지 찾습니다. 없으면 -1입니다.
      const index = table.findIndex(predicate);
      if (index < 0) return undefined;
      table[index] = structuredClone(row);
      return row;
    },
    remove: (predicate) => {
      const table = rows();
      const index = table.findIndex(predicate);
      if (index < 0) return false;
      // 그 자리의 한 개를 빼냅니다.
      table.splice(index, 1);
      return true;
    },
    reset: () => {
      tables.set(name, freshRows());
    },
  };
}
