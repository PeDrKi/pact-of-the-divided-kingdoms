// Game Truy kích do người tạo game gửi 28/12/2026, giữ nguyên trong truy-kich.js.
export function createTruyKich(container: HTMLElement, opts?: { onGameOver?: (r: { score: number; hits: number }) => void }): { start(): void; destroy(): void };
