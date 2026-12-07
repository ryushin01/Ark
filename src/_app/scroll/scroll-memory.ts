/**
 * 주소별 스크롤 위치 기억
 * 뒤로·앞으로 가거나 새로고침한 뒤 뒤로 갔을 때 보던 자리로 돌아가도록 세션 저장소(sessionStorage)에 남깁니다.
 * 이 파일은 React를 전혀 쓰지 않는 순수 함수 모음이라, 브라우저 없이도(단위 테스트에서) 검사할 수 있습니다.
 */

/** 세션 저장소에 쓸 이름표입니다. 다른 기능의 값과 섞이지 않게 `ark:` 접두사를 붙입니다. */
export const STORAGE_KEY = "ark:scroll";
/** 기억해 둘 주소의 최대 개수입니다. 넘으면 오래된 것부터 지웁니다. */
export const MAX_ENTRIES = 50;

/** 저장하는 모양: { "/figures?q=천둥": 1280, ... } 처럼 "주소 → 세로 스크롤 위치(px)" */
type Memory = Record<string, number>;

/**
 * 주소를 기억용 열쇠로 바꿉니다. 경로와 검색어(?q=…)만 쓰고 해시(#…)는 뺍니다.
 * 매개변수 타입을 `Pick<Location, ...>`으로 좁혀 두면 window.location과 new URL(...) 둘 다 넘길 수 있습니다.
 */
export const scrollKey = (location: Pick<Location, "pathname" | "search">) =>
  `${location.pathname}${location.search}`;

/** 값이 "주소 → 숫자" 객체처럼 생겼는지 확인합니다. 통과하면 TypeScript도 Memory로 알아봅니다(타입 가드). */
const isMemory = (value: unknown): value is Memory =>
  // null도 typeof가 "object"라서 함께 걸러야 합니다.
  typeof value === "object" && value !== null;

/** 저장소에서 기억을 읽어 옵니다. 어떤 이유로든 읽지 못하면 빈 기억을 돌려줍니다. */
function read(storage: Storage | undefined): Memory {
  // 저장소 접근과 JSON 해석은 모두 예외를 던질 수 있어 try로 감쌉니다.
  try {
    // 저장소가 없으면(undefined) `?.` 덕분에 오류 없이 undefined가 됩니다.
    const raw = storage?.getItem(STORAGE_KEY);
    // 저장된 글자가 있으면 객체로 되돌리고, 없으면 빈 객체로 시작합니다.
    // JSON.parse의 결과는 무엇이든 될 수 있으니 unknown으로 받아 아래에서 확인합니다.
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    // 객체가 맞을 때만 쓰고, 아니면(누가 값을 망가뜨렸으면) 빈 기억으로 대신합니다.
    return isMemory(parsed) ? parsed : {};
  } catch {
    // 사생활 보호 모드나 깨진 JSON 등. 기억이 없는 것으로 칩니다.
    return {};
  }
}

/** 그 주소에서 보던 세로 위치를 돌려줍니다. 기억이 없거나 값이 이상하면 undefined입니다. */
export function loadScroll(storage: Storage | undefined, key: string): number | undefined {
  // 기억 전체에서 이 주소의 값을 꺼냅니다.
  const y = read(storage)[key];
  // 저장소는 누구나 고칠 수 있으니 "0 이상의 유한한 숫자"일 때만 믿습니다.
  return typeof y === "number" && Number.isFinite(y) && y >= 0 ? y : undefined;
}

/** 그 주소의 세로 위치를 기억합니다. */
export function saveScroll(storage: Storage | undefined, key: string, y: number) {
  // 지금까지의 기억을 읽어 옵니다.
  const memory = read(storage);
  // 같은 주소가 이미 있으면 지웠다가 다시 넣어 "가장 최근 항목"으로 옮깁니다.
  // (객체의 문자열 키는 넣은 순서를 지키므로, 맨 앞이 가장 오래된 항목이 됩니다.)
  delete memory[key];
  // 음수는 0으로, 소수는 반올림해 저장합니다.
  memory[key] = Math.max(0, Math.round(y));
  // 넣은 순서대로의 주소 목록입니다.
  const keys = Object.keys(memory);
  // 한도를 넘은 만큼 앞(오래된 것)에서부터 지웁니다. 넘지 않았으면 slice(0, 0)이라 아무것도 지우지 않습니다.
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) delete memory[old];
  // 저장도 실패할 수 있습니다(용량 초과, 저장소 차단).
  try {
    // 객체를 글자로 바꿔 저장합니다. 저장소는 글자만 담을 수 있습니다.
    storage?.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // 저장소를 쓸 수 없으면 기억하지 않을 뿐, 화면은 그대로 동작합니다.
  }
}

/**
 * 이 문서를 처음 불러왔을 때의 탐색 기록 한 건을 꺼냅니다.
 * perf를 매개변수로 받는 이유: 테스트에서 가짜 performance를 넣어 볼 수 있게 하려는 것입니다.
 */
function navigationEntry(perf: Performance | undefined) {
  // 오래된 환경에는 getEntriesByType이 없을 수 있어 `?.`로 부릅니다.
  const [entry] = perf?.getEntriesByType?.("navigation") ?? [];
  // 탐색 기록이 맞을 때만 돌려줍니다. instanceof로 확인하면 타입 단언(as) 없이 type 같은 속성을 읽을 수 있습니다.
  if (
    typeof PerformanceNavigationTiming !== "undefined" &&
    entry instanceof PerformanceNavigationTiming
  ) {
    return entry;
  }
  // 테스트의 가짜 값처럼 평범한 객체면 이름·종류만 골라 돌려줍니다.
  return entry ? { name: entry.name, type: "type" in entry ? entry.type : undefined } : undefined;
}

/**
 * 이 문서를 처음 불러온 주소(경로+검색어)입니다. 화면을 넘겨받기(hydration) 전에 뒤로·앞으로 가면 지금 주소와 달라집니다.
 * (넘겨받기 전에는 링크가 문서를 새로 불러오므로, 같은 문서에서 주소가 바뀌는 것은 기록 이동뿐입니다.)
 */
export function loadedKey(perf: Performance | undefined = globalThis.performance) {
  // 탐색 기록의 name이 문서 주소 전체입니다.
  const entry = navigationEntry(perf);
  // 기록이 없으면 알 수 없습니다.
  if (!entry?.name) return undefined;
  // 주소 글자를 URL 객체로 바꿔 경로·검색어만 뽑아냅니다.
  return scrollKey(new URL(entry.name));
}

/** 뒤로·앞으로 가기로 문서를 새로 불러왔는지 알려 줍니다(새로고침 뒤 뒤로 가기 등). */
export function isBackForwardLoad(perf: Performance | undefined = globalThis.performance) {
  // 탐색 종류는 "navigate" | "reload" | "back_forward" | "prerender" 가운데 하나입니다.
  return navigationEntry(perf)?.type === "back_forward";
}
