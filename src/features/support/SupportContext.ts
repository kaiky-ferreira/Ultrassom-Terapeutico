export type SupportMessage = {
  id: string;
  from: "visitor" | "admin";
  author?: string;
  text: string;
  ts: number;
};
