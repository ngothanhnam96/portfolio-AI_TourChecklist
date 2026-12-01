// Interface wording. Kept apart from the engine so the core stays language
// free and a client can ship the same engine under another vocabulary.

export const WHO = {
  solo: "Đi một mình",
  couple: "Hai người",
  "family-young": "Gia đình có trẻ nhỏ",
  "family-teen": "Gia đình có con lớn",
  older: "Khách lớn tuổi",
  business: "Công tác",
  group: "Đoàn",
};

export const BUDGET = { low: "Tiết kiệm", mid: "Vừa", high: "Thoải mái" };

export const MOBILITY = {
  none: "Đi lại bình thường",
  limited: "Đi lại hạn chế",
  wheelchair: "Dùng xe lăn",
};

export const DIET = {
  vegetarian: "Ăn chay",
  vegan: "Thuần chay",
  halal: "Halal",
  "allergy-nuts": "Dị ứng hạt",
  "allergy-shellfish": "Dị ứng hải sản có vỏ",
  "gluten-free": "Không gluten",
};

export const INTEREST = {
  food: "Ăn uống",
  history: "Lịch sử",
  nature: "Thiên nhiên",
  beaches: "Biển",
  nightlife: "Về đêm",
  photography: "Chụp ảnh",
  religious: "Đền chùa",
  markets: "Chợ",
  diving: "Lặn",
  trekking: "Trekking",
};

export const SOURCE = {
  rule: "quy tắc",
  dataset: "dữ liệu điểm đến",
  default: "thực hành chung",
};

export const WATER = {
  safe: "Nước máy uống được",
  caution: "Nước máy nên cẩn thận",
  unsafe: "Không uống nước máy",
};

export const CARDS = {
  widely: "Thẻ dùng rộng rãi",
  mixed: "Thẻ và tiền mặt lẫn nhau",
  "cash-first": "Chủ yếu tiền mặt",
};

export const ENGLISH = {
  widely: "Tiếng Anh dùng rộng rãi",
  common: "Tiếng Anh khá phổ biến",
  limited: "Tiếng Anh hạn chế",
};

export const DRIVE = { left: "đi bên trái", right: "đi bên phải" };

/** Common origin countries, as a list for the profile form. */
export const ORIGINS = [
  ["VN", "Việt Nam"], ["TH", "Thái Lan"], ["SG", "Singapore"], ["MY", "Malaysia"],
  ["ID", "Indonesia"], ["PH", "Philippines"], ["JP", "Nhật Bản"], ["KR", "Hàn Quốc"],
  ["CN", "Trung Quốc"], ["IN", "Ấn Độ"], ["AE", "UAE"], ["TR", "Thổ Nhĩ Kỳ"],
  ["GB", "Anh"], ["IE", "Ireland"], ["FR", "Pháp"], ["DE", "Đức"], ["NL", "Hà Lan"],
  ["ES", "Tây Ban Nha"], ["IT", "Ý"], ["PT", "Bồ Đào Nha"], ["CZ", "Séc"],
  ["SE", "Thuỵ Điển"], ["US", "Hoa Kỳ"], ["CA", "Canada"], ["MX", "Mexico"],
  ["BR", "Brazil"], ["AU", "Úc"], ["NZ", "New Zealand"], ["ZA", "Nam Phi"],
];

/** Month labels for the season strip axis. */
export const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

/** Full month names, for prose. */
export const MONTH_NAMES = [
  "tháng một", "tháng hai", "tháng ba", "tháng tư", "tháng năm", "tháng sáu",
  "tháng bảy", "tháng tám", "tháng chín", "tháng mười", "tháng mười một", "tháng mười hai",
];

/**
 * Format an ISO date as the day and month people actually write.
 * @param {string} iso A date as `YYYY-MM-DD`.
 * @returns {string} For example `"02/04/2026"`.
 * @example
 * formatDate("2026-04-02"); // "02/04/2026"
 */
export function formatDate(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
