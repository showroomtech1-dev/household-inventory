import { APP_NAME } from "../../config/constants";

/** Email building blocks (Backend Guide §22). The only file with inline email styles. */
const C = { dark: "#3d1226", brand: "#8a1f4b", text: "#4d4146", muted: "#85767c", border: "#eadfe2", surface: "#faf6f6" };
const FONT = "font-family:Figtree,Segoe UI,Helvetica,Arial,sans-serif";

export const escapeHtml = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const emailSubject = (purpose: string) => `${purpose.replace(/[\r\n]+/g, " ").trim()} — ${APP_NAME}`;
export const heading = (t: string) => `<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${C.dark}">${escapeHtml(t)}</h1>`;
export const paragraph = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${C.text}">${escapeHtml(t).replace(/\n/g, "<br>")}</p>`;
export const codeBox = (code: string) =>
  `<p style="margin:0 0 16px;padding:18px;background:${C.surface};border:1px solid ${C.border};border-radius:12px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:${C.dark}">${escapeHtml(code)}</p>`;
export const button = (label: string, url: string) =>
  /^https?:\/\//.test(url)
    ? `<p style="margin:24px 0"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;background:${C.brand};color:#fff;border-radius:10px;font-size:15px;font-weight:600;text-decoration:none">${escapeHtml(label)}</a></p>`
    : "";
export const footnote = (t: string) => `<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:${C.muted}">${escapeHtml(t)}</p>`;

export function emailLayout(body: string, preheader = ""): string {
  return `<!doctype html><html><body style="margin:0;padding:24px 12px;background:${C.surface};${FONT}"><span style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</span><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border:1px solid ${C.border};border-radius:16px;overflow:hidden"><tr><td style="padding:18px 28px;background:${C.dark};color:#fff;font-size:18px;font-weight:700">${APP_NAME}</td></tr><tr><td style="padding:28px">${body}</td></tr></table><p style="margin:16px 0 0;font-size:12px;color:${C.muted}">© ${new Date().getFullYear()} ${APP_NAME}</p></td></tr></table></body></html>`;
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}
