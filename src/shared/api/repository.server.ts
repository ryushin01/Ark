import { isTableFallback, markFallback, markLive } from "./data-source.server";
import { createMockTable } from "./mock-table";
import { getSupabase } from "./supabase.server";

import type { Database } from "./database.types";

import "server-only";

// ── 타입 ─────────────────────────────────────────────────────────────

/** 데이터베이스의 public 스키마에 있는 테이블들 */
type Tables = Database["public"]["Tables"];
/** 테이블 이름의 유니온. 예) "figures" | "pantheons" | … (`keyof`는 객체 타입의 키들을 뽑습니다) */
export type TableName = keyof Tables;
/** Supabase 테이블의 행 (pnpm db:types로 만든 타입) */
export type TableRow<T extends TableName> = Tables[T]["Row"];
/** 넣을 때의 모양. 기본값이 있는 컬럼은 생략할 수 있어 Row와 조금 다릅니다. */
export type TableInsert<T extends TableName> = Tables[T]["Insert"];

/**
 * 엔티티 저장소가 할 수 있는 일입니다. `<M>`은 앱에서 쓰는 모델(예: Figure)입니다.
 * 화면과 액션은 이 인터페이스만 알고, 뒤가 Supabase인지 메모리인지는 모릅니다.
 */
export type Repository<M> = {
  list: () => Promise<M[]>;
  find: (key: string) => Promise<M | null>;
  /** 같은 키가 이미 있으면 "duplicate" */
  insert: (model: M) => Promise<M | "duplicate">;
  /** 고칠 행이 없으면 null */
  update: (key: string, model: M) => Promise<M | null>;
  /** 지웠으면 true, 지울 행이 없었으면 false */
  remove: (key: string) => Promise<boolean>;
  /** 마지막 읽기를 Supabase 대신 내장 데이터로 돌려줬는지. 캐시를 짧게 잡는 데 씁니다. */
  servingFallback: () => boolean;
};

type RepositoryConfig<T extends TableName, M> = {
  /** Supabase 테이블 이름 */
  table: T;
  /** 목업 테이블 이름. 기본값은 table입니다. (테스트에서 따로 씀) */
  mockKey?: string;
  /** 기본 키 컬럼 (Supabase). 그 테이블에 실제로 있는 컬럼 이름만 받습니다. */
  keyColumn: keyof TableRow<T> & string;
  /** 모델에서 기본 키 값을 꺼내는 함수 */
  keyOf: (model: M) => string;
  /** Supabase를 쓰지 않을 때의 시드 데이터 */
  seed: readonly M[];
  /** 모델 → 행. 생성된 DB 타입으로 컬럼 이름과 필수 값을 검사합니다. */
  toRow: (model: M) => TableInsert<T>;
  /**
   * 행 → 모델. 값이 정해진 모양이 아니면 예외를 던집니다(zod의 parse).
   * 읽을 때는 그 행만 건너뛰고 기록을 남깁니다.
   */
  fromRow: (row: TableRow<T>) => M;
};

/** supabase-js 쿼리의 결과 모양. await하면 { data, error }가 나옵니다. */
type Result<D> = PromiseLike<{ data: D; error: { code?: string; message: string } | null }>;
type Filtered = { select: (columns: string) => Result<unknown[]> };

/**
 * 제네릭 테이블을 다루기 위한 최소한의 쿼리 타입입니다.
 * 테이블 이름이 제네릭(T)이면 supabase-js가 "어느 테이블인지" 몰라 행 타입을 좁히지 못합니다.
 * 그래서 쿼리는 이 넓은 타입으로 다루고, 행의 모양은 config의 toRow·fromRow에서 검사합니다.
 */
type LooseQuery = {
  select: (columns: string) => Result<unknown[]> & {
    eq: (column: string, value: string) => { maybeSingle: () => Result<unknown> };
  };
  insert: (row: unknown) => Result<null>;
  update: (row: unknown) => { eq: (column: string, value: string) => Filtered };
  delete: () => { eq: (column: string, value: string) => Filtered };
};

/** Postgres의 고유 키 위반 오류 번호(같은 기본 키가 이미 있음) */
const UNIQUE_VIOLATION = "23505";

// ── 구현 ─────────────────────────────────────────────────────────────

/**
 * 엔티티 저장소를 만듭니다.
 * Supabase 환경 변수가 있으면 Supabase 테이블을, 없으면 메모리 목업 테이블을 씁니다.
 * (CI·E2E는 목업으로 외부 의존 없이 돕니다)
 */
export function createRepository<T extends TableName, M>(
  config: RepositoryConfig<T, M>,
): Repository<M> {
  const { table, keyColumn, keyOf, seed, toRow, fromRow } = config;
  // 메모리 목업. Supabase를 쓰지 않을 때의 저장소이자, 읽기가 실패했을 때의 대체 데이터입니다.
  const mock = createMockTable<M>(config.mockKey ?? table, seed);
  /** "기본 키가 key인 모델인가"를 판단하는 함수를 만들어 줍니다(함수를 돌려주는 함수). */
  const is = (key: string) => (model: M) => keyOf(model) === key;

  /**
   * 읽기는 Supabase가 응답하지 않거나(오프라인·시간 초과) 오류를 내면 내장 시드 데이터로 대신 보여 줍니다.
   * 공개 화면이 외부 서비스 때문에 비지 않게 하려는 것이며, 쓰기는 대신하지 않고 그대로 실패합니다.
   * (쓰기를 메모리에 대신 넣으면 "저장됐다"고 보이지만 실제로는 사라지기 때문입니다.)
   */
  const readOrFallback = async <R>(read: () => Promise<R>, fallback: () => R): Promise<R> => {
    try {
      const result = await read();
      // 성공했으니 "대체 중" 표시를 지웁니다.
      markLive(table);
      return result;
    } catch (error) {
      // 실패했으니 표시를 남기고 내장 데이터를 돌려줍니다.
      markFallback(table, error);
      return fallback();
    }
  };

  /**
   * 읽은 행을 모델로 바꿉니다. 모양이 맞지 않는 행이면 null을 돌려주고 서버 기록에 남깁니다.
   * 잘못된 행 하나 때문에 목록 전체가 실패하지 않게 하려는 것입니다. 나머지 행은 정상으로 보입니다.
   */
  const readRow = (row: TableRow<T>): M | null => {
    try {
      return fromRow(row);
    } catch (error) {
      console.error(
        `[data] ${table}: 모양이 맞지 않는 행을 건너뜁니다. (${String(row[keyColumn])}: ${
          error instanceof Error ? error.message : String(error)
        })`,
      );
      return null;
    }
  };

  /** Supabase 쿼리를 시작합니다. 연결하지 않았으면 null입니다. */
  const query = (): LooseQuery | null => {
    const supabase = getSupabase();
    // 이 파일에서 유일하게 타입을 강제로 바꾸는 곳입니다. 이유는 위 LooseQuery 설명에 있습니다.
    return supabase ? (supabase.from(table) as unknown as LooseQuery) : null;
  };

  return {
    servingFallback: () => isTableFallback(table),

    async list() {
      const from = query();
      // Supabase를 쓰지 않으면 메모리에서 바로 돌려줍니다.
      if (!from) return mock.list();
      return readOrFallback(
        async () => {
          const { data, error } = await from.select("*");
          // supabase-js는 실패를 error로 돌려주므로, 직접 예외로 바꿔 readOrFallback이 잡게 합니다.
          if (error) throw new Error(`${table} 목록을 읽지 못했습니다: ${error.message}`);
          // 행(DB의 snake_case)을 모델(앱의 camelCase)로 바꿉니다.
          // flatMap: 바꾼 것이 null이면 빈 배열을 돌려줘 결과에서 빠지게 합니다.
          return (data as TableRow<T>[]).flatMap((row) => readRow(row) ?? []);
        },
        () => mock.list(),
      );
    },

    async find(key) {
      const from = query();
      if (!from) return mock.find(is(key)) ?? null;
      return readOrFallback(
        async () => {
          // maybeSingle: 행이 없으면 오류가 아니라 null을 줍니다.
          const { data, error } = await from.select("*").eq(keyColumn, key).maybeSingle();
          if (error) throw new Error(`${table}에서 ${key}를 읽지 못했습니다: ${error.message}`);
          return data ? readRow(data as TableRow<T>) : null;
        },
        () => mock.find(is(key)) ?? null,
      );
    },

    async insert(model) {
      const from = query();
      if (!from) {
        // 목업에서도 같은 키를 두 번 넣지 못하게 합니다(DB의 고유 키 제약과 같은 동작).
        if (mock.find(is(keyOf(model)))) return "duplicate";
        return mock.insert(model);
      }
      const { error } = await from.insert(toRow(model));
      // 중복은 사용자가 고칠 수 있는 문제라 예외가 아니라 값으로 알려 줍니다.
      if (error?.code === UNIQUE_VIOLATION) return "duplicate";
      if (error) throw new Error(`${table}에 저장하지 못했습니다: ${error.message}`);
      return model;
    },

    async update(key, model) {
      const from = query();
      if (!from) return mock.update(is(key), model) ?? null;
      // 뒤에 select를 붙이면 "실제로 고쳐진 행"이 돌아옵니다. 그 개수로 대상이 있었는지 압니다.
      const { data, error } = await from.update(toRow(model)).eq(keyColumn, key).select(keyColumn);
      if (error) throw new Error(`${table}의 ${key}를 고치지 못했습니다: ${error.message}`);
      return data.length > 0 ? model : null;
    },

    async remove(key) {
      const from = query();
      if (!from) return mock.remove(is(key));
      const { data, error } = await from.delete().eq(keyColumn, key).select(keyColumn);
      if (error) throw new Error(`${table}의 ${key}를 지우지 못했습니다: ${error.message}`);
      return data.length > 0;
    },
  };
}
