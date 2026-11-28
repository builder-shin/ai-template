export type Frontend = "web" | "mobile";
export function frontendTemplate(app: Frontend): "nextjs" | "expo" {
  return ({ web: "nextjs", mobile: "expo" } as const)[app];
}
