export interface PosSession {
  userId: string;
  storeId: string;
  storeName: string;
  username: string;
  role: "admin" | "kasir";
}

declare global {
  var __pos_sessions: Map<string, PosSession> | undefined;
}
