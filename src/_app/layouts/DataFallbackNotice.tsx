// "이 서버가 내장 데이터로 대신 보여 주는 중인가"를 알려 주는 서버 전용 함수입니다.
import { isUsingFallbackData } from "@/shared/api/index.server";

// CSS 모듈: 클래스 이름이 파일마다 고유하게 바뀌어 다른 화면과 충돌하지 않습니다.
import styles from "./DataFallbackNotice.module.css";

/**
 * Supabase를 읽지 못해 내장 데이터로 대신 보여 줄 때의 안내입니다(공개 사이트).
 * - 이 컴포넌트는 데이터를 직접 읽지 않고, 이 서버에서 앞서 읽기가 실패했는지만 봅니다.
 * - 일부러 async로 만들지 않았습니다. 레이아웃이 데이터를 기다리면, 어드민에서 저장한 뒤 공개 화면을 다시 그릴 때
 *   정적 생성이 깨집니다(usePathname 오류).
 */
export function DataFallbackNotice() {
  // 평소(정상 연결·메모리 목업)에는 아무것도 그리지 않습니다. null을 돌려주면 "그릴 것 없음"입니다.
  if (!isUsingFallbackData()) return null;
  return (
    // role="status": 급하지 않은 상태 안내. 화면 낭독기가 하던 말을 끊지 않고 읽어 줍니다.
    <p role="status" className={styles.notice}>
      데이터베이스에 연결하지 못해 저장소에 든 오프라인 데이터로 표시 중입니다.
    </p>
  );
}
