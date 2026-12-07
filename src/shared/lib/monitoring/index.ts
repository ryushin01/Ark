// web-vitals가 알려 주는 지표 하나의 타입입니다(타입만 가져오므로 번들에 들어가지 않습니다).
import type { Metric } from "web-vitals";

/** `./sentry` 모듈 전체의 타입. 나중에 import()로 받을 모듈의 모양을 미리 알려 줍니다. */
type SentryModule = typeof import("./sentry");

/** Sentry 프로젝트 주소. 없으면 모니터링을 끕니다. NEXT_PUBLIC_이라 빌드할 때 값이 코드에 박힙니다. */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** Sentry를 받기 전에 모아 둘 오류 수. 오류가 반복돼도 메모리를 계속 쓰지 않게 합니다. */
const MAX_EARLY_ERRORS = 20;

/** 켜지 않을 수집 기능: 방문 기록(세션), 이동·클릭 기록(브레드크럼), 콘솔 기록은 모으지 않습니다. */
const OFF_INTEGRATIONS = new Set(["BrowserSession", "Breadcrumbs", "Console"]);

/**
 * 받는 중이거나 다 받은 Sentry 모듈입니다. Promise 자체를 담아 두면, 아직 받는 중에 온 보고도
 * `sentry.then(...)`으로 "준비되면 보내기"를 예약할 수 있습니다. 받지 못했으면 undefined로 풀립니다.
 */
let sentry: Promise<SentryModule | undefined> | undefined;

/**
 * 브라우저의 오류·성능 모니터링을 켭니다. `instrumentation-client.ts`가 화면을 그리기 전에 부릅니다.
 * 첫 화면을 무겁게 하지 않도록 Sentry와 web-vitals는 나중에 따로 받습니다(동적 import).
 * - NEXT_PUBLIC_SENTRY_DSN이 있으면 처리하지 못한 오류와 나쁜(poor) Web Vitals를 Sentry로 보냅니다.
 * - 없으면 Sentry를 번들에 넣지 않고, 개발 모드에서만 Web Vitals를 콘솔에 찍습니다.
 */
export function initMonitoring() {
  // 서버에서 불리면 아무것도 하지 않습니다.
  if (typeof window === "undefined") return;

  if (dsn) {
    // Sentry를 받는 동안 난 오류(첫 화면 그리기 등)를 모아 두었다가, 준비되면 보냅니다.
    const early: { error: unknown; type: string }[] = [];
    const keep = (error: unknown, type: string) => {
      if (early.length < MAX_EARLY_ERRORS) early.push({ error, type });
    };
    // 잡히지 않은 오류: error 객체가 없으면(다른 출처의 스크립트 등) 메시지라도 남깁니다.
    const onError = (event: ErrorEvent) => keep(event.error ?? event.message, "onerror");
    // 아무도 catch하지 않은 Promise 실패
    const onRejection = (event: PromiseRejectionEvent) =>
      keep(event.reason, "onunhandledrejection");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    /** 모으기를 그만둡니다(Sentry가 준비되면 Sentry가 직접 듣습니다). 붙일 때와 같은 함수를 넘겨야 떼어집니다. */
    const stopBuffering = () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };

    sentry = afterFirstPaint()
      // import("…")는 그 파일을 별도 묶음으로 나눠, 이 줄에 도달했을 때 네트워크로 받습니다.
      .then(() => import("./sentry"))
      .then((Sentry) => {
        Sentry.init({
          dsn,
          // 같은 출처로 보내 서버가 Sentry로 넘깁니다(src/app/api/monitoring). CSP는 connect-src 'self' 그대로입니다.
          tunnel: "/api/monitoring",
          environment: process.env.NODE_ENV,
          release: process.env.NEXT_PUBLIC_RELEASE,
          // 오류 내용만 남깁니다. 사용자 정보·쿠키·헤더·쿼리 문자열은 모으지 않습니다.
          dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: false,
            httpBodies: [],
            urlQueryParams: false,
            stackFrameVariables: false,
          },
          // 기본 수집 기능 가운데 끄기로 한 것만 뺍니다. ({ name }): 매개변수에서 name만 꺼내는 구조 분해
          integrations: (defaults) => defaults.filter(({ name }) => !OFF_INTEGRATIONS.has(name)),
          // 보내기 직전에 불립니다. 오류 내용이 아닌 것은 지웁니다.
          beforeSend(event) {
            if (event.extra) {
              // 감싼 콜백이 던진 오류에는 그 콜백의 인수(입력 이벤트 등)가 extra.arguments로 붙습니다.
              delete event.extra.arguments;
              // Error가 아닌 일반 객체로 거부된 Promise는 그 필드 값(이메일·토큰 등)이 여기에 담깁니다.
              delete event.extra.__serialized__;
            }
            // 주소의 # 뒤(로그인 토큰 등)는 보내지 않습니다.
            if (event.request?.url) event.request.url = event.request.url.split("#")[0];
            return event;
          },
        });
        stopBuffering();
        // splice(0)은 배열을 비우면서 들어 있던 것을 돌려줍니다. 모아 둔 오류를 이제 보냅니다.
        for (const { error, type } of early.splice(0)) captureUnhandled(Sentry, error, type);
        return Sentry;
      })
      // Sentry를 받지 못해도(광고 차단, 네트워크 문제) 앱은 그대로 돕니다.
      .catch(() => {
        stopBuffering();
        return undefined;
      });
  }

  // 보낼 곳도 찍을 곳도 없으면(DSN 없는 배포) 지표 관찰기를 달지 않습니다.
  if (!dsn && process.env.NODE_ENV !== "development") return;

  // void: "이 Promise의 결과를 기다리지 않는다"는 것을 분명히 하는 표시입니다(린트 경고도 막습니다).
  void import("web-vitals")
    .then(({ onCLS, onINP, onLCP, onFCP, onTTFB }) => {
      // 다섯 지표 모두 같은 보고 함수를 등록합니다.
      for (const subscribe of [onCLS, onINP, onLCP, onFCP, onTTFB]) subscribe(reportMetric);
    })
    // 지표를 받지 못해도 앱은 그대로 돕니다.
    .catch(() => undefined);
}

/** Web Vitals 지표 하나를 처리합니다. 개발 중에는 콘솔에 찍고, 나쁜 값만 Sentry로 보냅니다. */
export function reportMetric(metric: Metric) {
  if (process.env.NODE_ENV === "development") {
    console.debug(`[web-vitals] ${metric.name} ${metric.value.toFixed(1)} (${metric.rating})`);
  }
  // Sentry가 없거나 값이 나쁘지 않으면(good, needs-improvement) 보내지 않습니다.
  if (!sentry || metric.rating !== "poor") return;
  // CLS·INP는 다른 화면으로 옮긴 뒤에 알려질 수 있어, 지표가 속한 쪽의 주소를 씁니다.
  const path = metric.navigationURL
    ? new URL(metric.navigationURL, location.origin).pathname
    : location.pathname;
  void sentry.then((Sentry) =>
    Sentry?.captureMessage(`Web Vitals 나쁨: ${metric.name}`, {
      level: "warning",
      tags: { metric: metric.name, rating: metric.rating, path },
      extra: { value: metric.value, id: metric.id, navigationType: metric.navigationType },
    }),
  );
}

/** 오류 경계(error.tsx)에서 잡은 오류를 보냅니다. */
export function reportError(error: unknown) {
  if (!sentry) return;
  void sentry.then((Sentry) => Sentry?.captureException(error));
}

/**
 * 전역 오류 처리기가 잡은 것처럼 '처리되지 않은 오류'로 표시해 보냅니다.
 * captureException은 기본으로 handled: true를 붙이므로, 이 보고에만 적용되는 범위(scope) 안에서 그 표시를 바꿉니다.
 */
function captureUnhandled(Sentry: SentryModule, error: unknown, type: string) {
  Sentry.withScope((scope) => {
    scope.addEventProcessor((event) => {
      // 이벤트 안의 예외마다 "어디서 잡혔고, 처리되지 않았다"고 적습니다.
      for (const value of event.exception?.values ?? []) value.mechanism = { type, handled: false };
      return event;
    });
    Sentry.captureException(error);
  });
}

/**
 * 페이지를 다 받은 뒤(load) 브라우저가 한가할 때 풀리는 Promise를 만듭니다.
 * 첫 화면을 그리는 동안 Sentry를 받느라 대역폭을 나눠 쓰지 않게 합니다.
 * requestIdleCallback이 없는 브라우저(Safari 등)는 바로 다음 차례에 풉니다. 그 사이 오류는 위의 버퍼가 모읍니다.
 * load가 10초 안에 오지 않으면 그때 바로 받기 시작합니다.
 */
function afterFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    /** 한가할 때 resolve를 부릅니다. 한가해지지 않아도 3초 뒤에는 부릅니다. */
    const idle = () =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(() => resolve(), { timeout: 3000 })
        : setTimeout(resolve, 0);
    // 이미 다 받았으면 바로 한가할 때를 기다립니다.
    if (document.readyState === "complete") idle();
    else {
      // 끝나지 않는 요청(스트림, 멈춘 이미지 등)이 load를 붙잡아도 10초가 지나면 바로 받기 시작합니다.
      const deadline = setTimeout(resolve, 10_000);
      // load가 먼저 오면 이 기한을 거두고 한가할 때를 기다립니다.
      const onLoad = () => {
        clearTimeout(deadline);
        idle();
      };
      window.addEventListener("load", onLoad, { once: true });
    }
  });
}
