/**
 * 비밀 전시실 캔버스의 배치 계산입니다. React도 DOM도 쓰지 않는 순수한 수학이라 단위 테스트로 검사합니다.
 * 모든 길이는 '열 폭' 단위입니다(화면에서는 열 폭 px을 곱함). 단위를 화면 크기와 떼어 두면
 * 창 크기가 바뀌어도 배치를 다시 계산할 필요 없이 곱하는 값만 바꾸면 됩니다.
 *
 * 타일을 차례로 열에 돌려 담아 열마다 높이가 다른 벽돌형 그리드를 만들고,
 * 끌어서 움직이면 가로는 세계 폭, 세로는 열 높이로 감아 끝없이 이어지게 합니다.
 */

/** 타일 사이 틈(열 폭에 대한 비율) */
export const CANVAS_GAP = 0.037;
/** 한 칸(열 폭 + 틈) */
export const CANVAS_PITCH = 1 + CANVAS_GAP;
/** 세계의 열 수. 화면에 보이는 열(최대 약 4.6열)보다 넉넉히 많아야 감아도 빈 곳이 없습니다. */
export const CANVAS_COLUMNS = 10;
/** 첫 화면의 왼쪽 열이 반쯤 잘려 보이도록 미는 거리 */
export const CANVAS_START_X = -0.53;

/** 타일 높이(열 폭 대비). 정사각형 가까이에서 조금씩 달라 열마다 위아래가 엇갈립니다. */
const HEIGHTS = [1, 1.04, 0.97, 1.1, 1, 0.94, 1.16, 1.02];

/** 타일 하나의 자리: 몇 번째 열인지, 그 열에서 위에서부터의 거리, 높이 */
export type CanvasCell = { col: number; top: number; height: number };

export type CanvasLayout = {
  cells: CanvasCell[];
  /** 열마다의 감는 높이(타일 높이와 틈의 합) */
  columnHeights: number[];
  /** 열마다 처음 어긋나게 둔 세로 위치 */
  phases: number[];
  /** 가로로 감는 폭 */
  width: number;
};

/** 타일 count개의 자리를 정합니다. 같은 입력에는 항상 같은 배치가 나옵니다(무작위 값을 쓰지 않습니다). */
export function layoutCanvas(count: number, columns = CANVAS_COLUMNS): CanvasLayout {
  // 열 수는 1 이상, 타일 수 이하로 둡니다(타일이 3개면 열도 3개).
  const cols = Math.max(1, Math.min(columns, count));
  // 열마다 "지금까지 쌓인 높이". 0으로 채운 배열에서 시작합니다.
  const tops = Array.from({ length: cols }, () => 0);
  const cells = Array.from({ length: count }, (_, index) => {
    // 타일을 0, 1, 2 … 열에 차례로 돌려 담습니다.
    const col = index % cols;
    // 높이를 목록에서 고릅니다. 5와 3을 곱해 섞어, 옆 타일과 같은 높이가 이어지지 않게 합니다.
    const height = HEIGHTS[(index * 5 + col * 3) % HEIGHTS.length] ?? 1;
    const top = tops[col] ?? 0;
    // 이 타일만큼 그 열의 높이를 늘립니다.
    tops[col] = top + height + CANVAS_GAP;
    return { col, top, height };
  });
  // 열마다 시작 위치를 조금씩 올려(0 ~ -0.8) 첫 줄이 가지런하지 않게 합니다.
  const phases = Array.from({ length: cols }, (_, col) => -(((col * 0.61) % 1) * 0.8));
  return { cells, columnHeights: tops, phases, width: cols * CANVAS_PITCH };
}

/**
 * 항상 0 이상 size 미만의 값을 돌려주는 나머지 연산입니다.
 * 자바스크립트의 %는 음수에서 음수를 돌려줍니다(-1 % 5 = -1). 한 번 더 더하고 나누면 4가 됩니다.
 */
const mod = (value: number, size: number) => ((value % size) + size) % size;

/**
 * 끌어 옮긴 거리(offsetX·offsetY, 열 폭 단위)만큼 움직인 뒤 "감은" 타일의 왼쪽 위 위치를 구합니다.
 * 감는다는 것: 오른쪽 끝으로 나간 타일이 왼쪽 끝에서 다시 나타나는 것입니다. 그래서 캔버스가 끝없이 이어져 보입니다.
 * 한 칸만큼 더했다가 빼는 이유는, 타일이 화면 왼쪽·위쪽 바깥(-한 칸)에서부터 나타나게 하려는 것입니다.
 */
export function placeCell(
  cell: CanvasCell,
  layout: CanvasLayout,
  offsetX: number,
  offsetY: number,
): { x: number; y: number } {
  const x = mod(cell.col * CANVAS_PITCH + offsetX + CANVAS_PITCH, layout.width) - CANVAS_PITCH;
  // 이 타일이 차지하는 세로 길이(높이 + 틈)
  const span = cell.height + CANVAS_GAP;
  const phase = layout.phases[cell.col] ?? 0;
  const columnHeight = layout.columnHeights[cell.col] ?? span;
  const y = mod(cell.top + phase + offsetY + span, columnHeight) - span;
  return { x, y };
}
