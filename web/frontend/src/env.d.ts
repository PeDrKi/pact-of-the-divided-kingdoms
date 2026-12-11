/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SERVER?: string;   // địa chỉ backend khi trang và máy chủ đặt ở hai nơi khác nhau
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
