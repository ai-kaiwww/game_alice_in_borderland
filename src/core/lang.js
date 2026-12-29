// Hai thứ tiếng. Trong mã viết tiếng Việt: $t('câu') hoặc $t`câu có ${biến}`; bản Anh tra ở en.js, khoá là chính câu tiếng Việt với {0}, {1}… thay cho biến.
import { EN } from './en.js';
const pick = () => { let o; try { o = JSON.parse(localStorage.getItem('vang.opt.1') || '{}').lang; } catch { /* bộ nhớ bị khoá */ } const q = new URLSearchParams(location.search).get('lang') || o; if (q) return q === 'en' ? 'en' : 'vi'; return (navigator.languages || [navigator.language || '']).some((l) => /^vi/i.test(l)) ? 'vi' : 'en'; };
/** 'vi' hoặc 'en'. Chọn theo ?lang=, rồi cài đặt đã lưu, rồi ngôn ngữ trình duyệt. Đổi tiếng thì tải lại trang. */
export const LANG = pick(), isEN = LANG === 'en';
export function $t(s, ...v) { if (typeof s === 'string') return isEN ? EN[s] ?? s : s; if (!isEN) return s.reduce((a, p, i) => a + v[i - 1] + p); const k = s.reduce((a, p, i) => a + `{${i - 1}}` + p), t = EN[k]; return t === undefined ? s.reduce((a, p, i) => a + v[i - 1] + p) : t.replace(/\{(\d+)\}/g, (_, i) => v[i]); }
/** Tên người: bản Anh bỏ dấu cho dễ đọc. */
export const ten = (s) => (isEN ? EN[s] ?? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D') : s);
