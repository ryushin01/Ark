/**
 * 어드민 레이아웃의 공개 API입니다. (FSD: 다른 층은 슬라이스 안의 파일을 직접 가져오지 않고 이 파일로만 가져옵니다)
 * index.ts와 따로 둔 이유: 어드민 레이아웃은 Radix Themes CSS(압축 전 약 680KB)를 가져옵니다.
 * 한 파일에 함께 두면 공개 사이트가 `@/_app`을 가져올 때 이 CSS까지 받게 됩니다.
 */
export { AdminLayout, adminMetadata } from "./layouts/AdminLayout";
export { AdminPanelLayout } from "./layouts/AdminPanelLayout";
