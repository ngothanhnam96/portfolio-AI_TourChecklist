// Cẩm Nang Điểm Đến — the destination dataset.
//
// A curated, hand-written, built-in dataset. Nothing here is fetched at
// runtime; there are no network calls anywhere in this project. Facts were
// chosen to be things that are stable (plug type, currency, emergency number,
// climate shape, which dish a city is known for). Everything that moves —
// prices, visa rules, opening hours, festival dates on a lunar calendar — is
// expressed as a band or a qualitative note, carries `asOf`, and the engine
// marks the items it produces from them as indicative.
//
// Slug contract: `<city-or-area>-<iso2>`, lowercase ASCII, diacritics
// stripped, spaces to hyphens. The companion tool portfolio-AI_GeoLens links
// in with the same slugs.

/** The date this dataset was last reviewed. Shown next to every indicative figure. */
export const DATASET_AS_OF = "2026-12-01";

/** How many destinations the dataset holds. Filled in at the bottom of the file. */
export const DATASET_NOTE =
  "Dữ liệu tuyển chọn thủ công, không lấy từ mạng. Giá, thị thực và giờ mở cửa chỉ mang tính tham khảo.";

/**
 * Origin regions the visa notes are bucketed by. A trip profile's origin
 * country is mapped onto one of these by {@link originRegionOf}.
 * @type {readonly string[]}
 */
export const ORIGIN_REGIONS = ["vn", "asean", "eu", "uk", "us", "anz", "other"];

const ORIGIN_MAP = {
  vn: "vn",
  th: "asean", kh: "asean", la: "asean", mm: "asean", my: "asean",
  sg: "asean", id: "asean", ph: "asean", bn: "asean",
  at: "eu", be: "eu", bg: "eu", hr: "eu", cy: "eu", cz: "eu", dk: "eu",
  ee: "eu", fi: "eu", fr: "eu", de: "eu", gr: "eu", hu: "eu", ie: "eu",
  it: "eu", lv: "eu", lt: "eu", lu: "eu", mt: "eu", nl: "eu", pl: "eu",
  pt: "eu", ro: "eu", sk: "eu", si: "eu", es: "eu", se: "eu",
  ch: "eu", no: "eu", is: "eu",
  gb: "uk",
  us: "us", ca: "us",
  au: "anz", nz: "anz",
};

/**
 * Map an ISO-3166 alpha-2 country code to the origin region used by the visa
 * notes. Unknown or malformed codes fall back to `"other"`, which is the
 * most conservative bucket.
 * @param {string} iso2 Country code, any case, e.g. `"VN"`.
 * @returns {string} One of {@link ORIGIN_REGIONS}.
 * @example
 * originRegionOf("DE"); // "eu"
 * originRegionOf("ZZ"); // "other"
 */
export function originRegionOf(iso2) {
  if (typeof iso2 !== "string") return "other";
  return ORIGIN_MAP[iso2.trim().toLowerCase()] ?? "other";
}

/** Interest tags an attraction or dish can be matched on. */
export const INTERESTS = [
  "food", "history", "nature", "beaches", "nightlife",
  "photography", "religious", "markets", "diving", "trekking",
];

/** Attraction kinds, used for pacing and for the bad-weather alternative. */
export const KINDS = [
  "museum", "temple", "palace", "ruin", "street", "market", "park",
  "viewpoint", "beach", "water", "trail", "gallery", "workshop", "show",
];

// --- helpers -------------------------------------------------------------

/**
 * Build an attraction record. Positional so the dataset stays readable.
 * @param {string} name Display name, in Vietnamese or the local name.
 * @param {string} kind One of {@link KINDS}.
 * @param {number} minutes Typical visit length, a round number.
 * @param {number} cost Cost band 0–3 (0 free, 3 expensive for that city).
 * @param {string} best `"sáng" | "trưa" | "chiều" | "tối"` — best time of day.
 * @param {boolean} indoor True when it still works in heavy rain.
 * @param {number|null} closed Weekday it is usually closed (0 Sun … 6 Sat), or null.
 * @param {[number, number]} pos Rough position in km from the city centre, for travel time.
 * @param {string[]} tags Interest tags from {@link INTERESTS}.
 * @returns {object} An attraction record.
 */
function a(name, kind, minutes, cost, best, indoor, closed, pos, tags) {
  return { id: slugify(name), name, kind, minutes, cost, best, indoor, closed, pos, tags };
}

/**
 * Build a dish record.
 * @param {string} name Dish name.
 * @param {string} note One line on what it is.
 * @param {string|null} [careful] What to watch out for, or null.
 * @param {string[]} [tags] Dietary tags: `veg`, `vegan-able`, `pork`, `beef`, `shellfish`, `raw`, `nuts`, `spicy`.
 * @returns {object} A dish record.
 */
function f(name, note, careful = null, tags = []) {
  return { name, note, careful, tags };
}

/**
 * Strip diacritics and punctuation to the slug form used across both tools.
 * @param {string} text Any text.
 * @returns {string} Lowercase ASCII with single hyphens, no leading or trailing hyphen.
 * @example
 * slugify("Hội An"); // "hoi-an"
 */
export function slugify(text) {
  if (typeof text !== "string") return "";
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// --- the dataset ---------------------------------------------------------

/**
 * The destinations. Each entry is a plain object; the engine never mutates it.
 * `climate.high` / `climate.low` are typical monthly air temperatures in °C
 * (January first). `climate.rain` is a 0–4 wetness band, not millimetres,
 * because a band is what a packing decision actually needs.
 * @type {readonly object[]}
 */
export const DESTINATIONS = Object.freeze([
  {
    slug: "hanoi-vn", name: "Hà Nội", country: "Việt Nam", iso2: "VN",
    lat: 21.03, lon: 105.85, region: "Đông Nam Á", tz: "UTC+7",
    blurb: "Phố cổ chật hẹp, hồ nước giữa trung tâm, bốn mùa rõ rệt và một nền ăn đường phố dày.",
    languages: ["Tiếng Việt"], english: "limited",
    currency: { code: "VND", name: "đồng" }, cards: "mixed",
    costs: { street: [1.5, 4], restaurant: [7, 18], transportDay: [1, 4], airportIn: [8, 18], hotelMid: [25, 65] },
    plugs: ["A", "C"], voltage: "220 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Giao thông đông, xe máy đi sát; thuê xe tự lái cần giấy phép quốc tế và sự tự tin.",
    climate: {
      high: [20, 21, 24, 28, 32, 33, 33, 33, 32, 29, 25, 21],
      low: [14, 15, 18, 21, 24, 26, 26, 26, 25, 22, 18, 15],
      rain: [1, 1, 1, 2, 3, 3, 4, 4, 3, 2, 1, 1],
    },
    seasons: { best: [10, 11, 12, 3, 4], note: "Tháng 10–12 khô và mát là đẹp nhất. Tháng 6–8 nóng ẩm và mưa rào buổi chiều." },
    arrival: [
      { mode: "Xe buýt công cộng từ sân bay", minutes: 60, cost: "rất thấp", note: "Chậm nhưng rẻ nhất; có tuyến vào gần phố cổ." },
      { mode: "Xe buýt nhanh của hãng bay", minutes: 45, cost: "thấp", note: "Dừng ở vài điểm trung tâm, đi thẳng hơn xe công cộng." },
      { mode: "Taxi hoặc xe gọi qua ứng dụng", minutes: 40, cost: "trung bình", note: "Gọi qua ứng dụng cho giá biết trước; quãng đường khoảng 27 km." },
    ],
    taxiScam: "Xe mời khách ngay cửa ga đến, đồng hồ chạy nhanh hoặc nói là đồng hồ hỏng nên tính giá trọn gói. Chỉ lên xe ở quầy xếp hàng chính thức, hoặc gọi ứng dụng rồi ra điểm hẹn.",
    pass: { name: "Thẻ xe buýt tháng", note: "Chỉ đáng mua nếu ở trên một tuần và dùng xe buýt hằng ngày; khách ngắn ngày trả từng chuyến tiện hơn." },
    transport: [
      { name: "Xe gọi qua ứng dụng (xe máy và xe hơi)", note: "Phổ biến nhất, giá hiện trước, không phải mặc cả." },
      { name: "Đi bộ trong phố cổ", note: "Bán kính 1,5 km quanh hồ đi bộ được hết; vỉa hè hay bị chiếm nên phải đi xuống lòng đường." },
      { name: "Đường sắt đô thị", note: "Một vài tuyến đã chạy, không phủ hết các điểm tham quan." },
    ],
    attractions: [
      a("Hồ Hoàn Kiếm và phố cổ", "street", 150, 0, "sáng", false, null, [0, 0], ["history", "photography", "food", "markets"]),
      a("Khu di tích Hoàng thành Thăng Long", "ruin", 90, 1, "sáng", false, 1, [1.8, 1.2], ["history", "photography"]),
      a("Văn Miếu – Quốc Tử Giám", "temple", 75, 1, "sáng", false, null, [2.2, -0.9], ["history", "religious", "photography"]),
      a("Bảo tàng Dân tộc học", "museum", 120, 1, "chiều", true, 1, [7.5, -1.5], ["history"]),
      a("Chợ Đồng Xuân", "market", 60, 0, "sáng", true, null, [0.9, 0.8], ["markets", "food"]),
      a("Nhà hát lớn và khu phố Pháp", "street", 90, 0, "chiều", false, null, [0.7, -0.6], ["history", "photography"]),
      a("Làng gốm Bát Tràng", "workshop", 180, 1, "sáng", true, null, [13, -5], ["markets", "photography"]),
      a("Phố ăn đêm Tạ Hiện", "street", 120, 1, "tối", false, null, [0.3, 0.4], ["nightlife", "food"]),
    ],
    dishes: [
      f("Phở bò", "Nước dùng xương trong, bánh phở tươi; ăn sáng là đúng giờ.", "Rau sống và giá ăn kèm chưa chần — bỏ ra nếu bụng yếu.", ["beef"]),
      f("Bún chả nướng", "Thịt nướng than, nước chấm chua ngọt, ăn trưa.", null, ["pork"]),
      f("Bánh cuốn", "Bột gạo tráng mỏng, nhân thịt băm và nấm.", null, ["pork"]),
      f("Cà phê trứng", "Lòng đỏ đánh bông trên cà phê đặc; ngọt và rất béo.", "Trứng đánh không nấu chín — trẻ nhỏ và người đang mang thai nên bỏ qua.", ["veg", "raw"]),
      f("Chè và hoa quả dầm", "Món ngọt mát buổi chiều.", "Hỏi đá làm từ nước lọc; phần lớn quán trong phố cổ dùng đá công nghiệp sạch.", ["veg"]),
    ],
    etiquette: [
      "Bỏ mũ và đi nhẹ trong đền chùa; không chỉ chân về phía tượng.",
      "Trả tiền bằng hai tay hoặc đưa thẳng, không tung lên bàn.",
      "Mặc cả ở chợ là bình thường nhưng giữ giọng vui; to tiếng làm mất mặt người bán.",
      "Ở quán nhỏ, gọi món trước rồi mới ngồi; chỗ ngồi tính theo lượt.",
    ],
    scams: [
      "Xe ôm hoặc taxi dạo nhận đi một giá rồi đổi giá khi tới.",
      "Người mời đánh giày hoặc bán quạt quanh hồ, chốt giá sau khi đã làm.",
      "Hàng ăn không niêm yết giá trong phố cổ, tính thêm khăn lạnh và trà.",
    ],
    laws: [
      "Thuốc lá điện tử bị cấm mang vào Việt Nam theo quy định hiện hành — để lại ở nhà.",
      "Đi xe máy bắt buộc đội mũ bảo hiểm, kể cả người ngồi sau.",
      "Chụp ảnh khu vực quân sự và một số cơ quan là không được phép; để ý biển báo.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "113", fire: "114", ambulance: "115", note: "Tổng đài nói tiếng Việt; nhờ lễ tân khách sạn gọi hộ sẽ nhanh hơn." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại"], malaria: false, altitude: 20,
      hospital: "Có bệnh viện quốc tế ở trung tâm với khoa cấp cứu nói tiếng Anh.",
      note: "Không uống nước máy. Sốt xuất huyết có vào mùa mưa — dùng thuốc chống muỗi.",
    },
    visa: {
      vn: "Công dân Việt Nam không cần thị thực.",
      asean: "Phần lớn hộ chiếu ASEAN được miễn thị thực ngắn hạn.",
      eu: "Một số nước châu Âu được miễn thị thực ngắn hạn; các nước còn lại xin e-visa trước.",
      uk: "Thường được miễn thị thực ngắn hạn; kiểm tra lại trước khi bay.",
      us: "Xin e-visa trước qua cổng chính thức.",
      anz: "Xin e-visa trước qua cổng chính thức.",
      other: "Nhiều quốc tịch xin được e-visa; một số phải xin tại cơ quan đại diện.",
    },
    festivals: [
      { name: "Tết Nguyên đán", from: [1, 20], to: [2, 20], lunar: true, note: "Ngày thay đổi theo âm lịch. Nhiều hàng quán đóng 3–5 ngày, tàu xe kín chỗ." },
      { name: "Tết Trung thu", from: [9, 5], to: [9, 30], lunar: true, note: "Phố Hàng Mã treo đèn, rất đông vào buổi tối." },
      { name: "Quốc khánh 2 tháng 9", from: [8, 31], to: [9, 3], lunar: false, note: "Ngày lễ dài, điểm tham quan đông khách trong nước." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng ở sân bay quốc tế cho hoá đơn đủ điều kiện; phải xin hoá đơn tại cửa hàng có đăng ký.",
      prohibited: ["đồ cổ và tượng thờ không có giấy tờ", "sản phẩm từ động vật hoang dã", "hạt giống và đất"],
      souvenirs: [{ name: "Cà phê rang mộc", where: "Cửa hàng rang xay trong phố cổ" }, { name: "Lụa và vải thêu", where: "Phố Hàng Gai" }, { name: "Gốm Bát Tràng", where: "Làng gốm hoặc chợ Đồng Xuân" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "hoi-an-vn", name: "Hội An", country: "Việt Nam", iso2: "VN",
    lat: 15.88, lon: 108.33, region: "Đông Nam Á", tz: "UTC+7",
    blurb: "Phố cổ thương cảng đi bộ được hết, đèn lồng buổi tối, bãi biển và đồng lúa cách mười phút đạp xe.",
    languages: ["Tiếng Việt"], english: "common",
    currency: { code: "VND", name: "đồng" }, cards: "mixed",
    costs: { street: [1.5, 4], restaurant: [8, 20], transportDay: [1, 6], airportIn: [12, 22], hotelMid: [25, 70] },
    plugs: ["A", "C"], voltage: "220 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Phố cổ cấm xe theo giờ; xe đạp là cách đi hợp lý nhất.",
    climate: {
      high: [24, 25, 28, 31, 33, 34, 34, 34, 32, 29, 27, 24],
      low: [19, 20, 21, 23, 25, 26, 26, 26, 25, 23, 22, 20],
      rain: [2, 1, 1, 1, 2, 2, 2, 3, 4, 4, 4, 3],
    },
    seasons: { best: [2, 3, 4, 5, 6, 7], note: "Tháng 2–7 khô và nắng. Tháng 9–11 là mùa mưa bão, phố cổ có năm ngập nước." },
    arrival: [
      { mode: "Xe gọi qua ứng dụng từ sân bay Đà Nẵng", minutes: 45, cost: "trung bình", note: "Khoảng 30 km, đường ven biển dễ đi." },
      { mode: "Xe ghép hoặc xe đưa đón của nơi lưu trú", minutes: 55, cost: "thấp", note: "Đặt trước, có dừng thêm vài điểm." },
      { mode: "Xe buýt công cộng Đà Nẵng – Hội An", minutes: 75, cost: "rất thấp", note: "Không vào tận sân bay, phải ra bến ở trung tâm Đà Nẵng." },
    ],
    taxiScam: "Tài xế chờ ở sảnh đến báo giá trọn gói cao gấp đôi, hoặc đổi điểm đến sang khách sạn quen của họ. Gọi ứng dụng, hoặc đặt xe qua nơi lưu trú.",
    pass: { name: "Vé vào khu phố cổ", note: "Một vé gồm quyền vào một số di tích trong phố cổ; mua ở quầy chính thức, giữ lại cuống." },
    transport: [
      { name: "Xe đạp", note: "Nhiều nơi lưu trú cho thuê hoặc cho dùng không mất tiền; ra biển mất 15–20 phút." },
      { name: "Đi bộ", note: "Toàn bộ phố cổ nằm trong 1 km." },
      { name: "Xe gọi qua ứng dụng", note: "Có nhưng ít xe hơn thành phố lớn, giờ cao điểm phải chờ." },
    ],
    attractions: [
      a("Phố cổ và Chùa Cầu", "street", 150, 1, "chiều", false, null, [0, 0], ["history", "photography", "markets"]),
      a("Nhà cổ và hội quán", "palace", 90, 1, "sáng", true, null, [0.3, 0.2], ["history", "religious"]),
      a("Chợ Hội An và khu ăn sáng", "market", 60, 0, "sáng", true, null, [0.4, -0.2], ["markets", "food"]),
      a("Bãi biển An Bàng", "beach", 180, 0, "sáng", false, null, [5.5, 3.5], ["beaches", "nature"]),
      a("Thánh địa Mỹ Sơn", "ruin", 210, 2, "sáng", false, null, [40, -12], ["history", "photography", "religious"]),
      a("Rừng dừa Bảy Mẫu bằng thuyền thúng", "water", 120, 1, "chiều", false, null, [4, 1.5], ["nature", "photography"]),
      a("Lớp nấu ăn ở làng rau Trà Quế", "workshop", 180, 2, "sáng", true, null, [3, 2], ["food", "nature"]),
      a("Đèn lồng và hoa đăng trên sông Hoài", "show", 90, 0, "tối", false, null, [0.2, -0.3], ["photography", "nightlife"]),
    ],
    dishes: [
      f("Cao lầu", "Mì sợi dày riêng của Hội An, rất ít nước dùng.", null, ["pork"]),
      f("Mì Quảng", "Mì vàng, nước dùng đậm, ăn kèm bánh đa nướng.", null, ["pork"]),
      f("Bánh mì", "Bánh giòn kẹp pa-tê và thịt nguội; vài quán trong phố nổi tiếng từ lâu.", null, ["pork"]),
      f("Hoành thánh chiên", "Vỏ giòn, nhân tôm thịt, sốt cà chua.", null, ["shellfish", "pork"]),
      f("Bánh bao bánh vạc", "Bột gạo mỏng, nhân tôm, rắc hành phi.", null, ["shellfish"]),
    ],
    etiquette: [
      "Xin phép trước khi chụp chân dung người bán hàng trong phố cổ.",
      "Nhà cổ vẫn là nhà của người dân — chỉ vào phần mở cho khách.",
      "Không leo lên thuyền thúng của người khác để chụp ảnh.",
    ],
    scams: [
      "Thuyền thả hoa đăng báo giá một người rồi tính theo thuyền.",
      "Tiệm may hứa xong trong một đêm, chất vải khác với mẫu đã chọn.",
      "Người bán vé phố cổ không chính thức ở các đầu ngõ.",
    ],
    laws: [
      "Thuốc lá điện tử bị cấm mang vào Việt Nam theo quy định hiện hành.",
      "Khu phố cổ cấm xe cơ giới theo giờ; đi vào sẽ bị nhắc hoặc xử phạt.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "113", fire: "114", ambulance: "115", note: "Ca nặng thường chuyển về bệnh viện ở Đà Nẵng, cách 30 km." },
    health: {
      vaccines: ["viêm gan A", "thương hàn"], malaria: false, altitude: 5,
      hospital: "Phòng khám quốc tế nhỏ tại Hội An; bệnh viện lớn ở Đà Nẵng.",
      note: "Không uống nước máy. Dòng chảy xa bờ ở An Bàng vào mùa gió — để ý cờ cảnh báo.",
    },
    visa: {
      vn: "Công dân Việt Nam không cần thị thực.",
      asean: "Phần lớn hộ chiếu ASEAN được miễn thị thực ngắn hạn.",
      eu: "Một số nước châu Âu được miễn thị thực ngắn hạn; các nước còn lại xin e-visa trước.",
      uk: "Thường được miễn thị thực ngắn hạn; kiểm tra lại trước khi bay.",
      us: "Xin e-visa trước qua cổng chính thức.",
      anz: "Xin e-visa trước qua cổng chính thức.",
      other: "Nhiều quốc tịch xin được e-visa; một số phải xin tại cơ quan đại diện.",
    },
    festivals: [
      { name: "Tết Nguyên đán", from: [1, 20], to: [2, 20], lunar: true, note: "Ngày thay đổi theo âm lịch; nhiều quán nghỉ vài ngày." },
      { name: "Đêm phố cổ rằm hằng tháng", from: [1, 1], to: [12, 31], lunar: true, note: "Đêm rằm phố tắt điện và thắp đèn lồng; rất đông." },
    ],
    departure: {
      taxRefund: "Hoàn thuế làm ở sân bay Đà Nẵng, không làm ở Hội An; xin hoá đơn đủ điều kiện tại cửa hàng.",
      prohibited: ["đồ cổ không giấy tờ", "sản phẩm từ động vật hoang dã", "san hô và vỏ sò lấy từ biển"],
      souvenirs: [{ name: "Đồ may đo", where: "Tiệm may có xưởng riêng, đặt từ ngày đầu" }, { name: "Đèn lồng gấp gọn", where: "Xưởng ở bờ nam sông Hoài" }, { name: "Đồ da thủ công", where: "Các tiệm nhỏ phố Trần Phú" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "bangkok-th", name: "Bangkok", country: "Thái Lan", iso2: "TH",
    lat: 13.75, lon: 100.5, region: "Đông Nam Á", tz: "UTC+7",
    blurb: "Thành phố lớn nóng ẩm với tàu trên cao hiệu quả, đền vàng, chợ đêm và ăn đường phố mọi giờ.",
    languages: ["Tiếng Thái"], english: "common",
    currency: { code: "THB", name: "baht" }, cards: "widely",
    costs: { street: [1.5, 4], restaurant: [10, 25], transportDay: [2, 6], airportIn: [2, 15], hotelMid: [35, 90] },
    plugs: ["A", "B", "C"], voltage: "220 V / 50 Hz",
    water: "unsafe", drive: "left", driveNote: "Đi bên trái, tắc đường nặng; không nên thuê xe tự lái trong thành phố.",
    climate: {
      high: [32, 33, 34, 35, 34, 33, 33, 33, 32, 32, 32, 31],
      low: [22, 24, 26, 27, 26, 26, 26, 26, 25, 25, 23, 21],
      rain: [0, 1, 1, 2, 3, 3, 3, 4, 4, 4, 2, 1],
    },
    seasons: { best: [11, 12, 1, 2], note: "Tháng 11–2 khô và dễ chịu nhất. Tháng 4 nóng đỉnh điểm, tháng 8–10 mưa nhiều." },
    arrival: [
      { mode: "Tàu nối sân bay", minutes: 30, cost: "rất thấp", note: "Vào trung tâm rồi đổi sang tàu đô thị ở điểm cuối." },
      { mode: "Taxi theo đồng hồ từ quầy chính thức", minutes: 50, cost: "thấp", note: "Lấy phiếu ở quầy taxi tầng đến; có phụ phí sân bay và phí đường cao tốc." },
      { mode: "Xe gọi qua ứng dụng", minutes: 50, cost: "trung bình", note: "Điểm đón riêng ở tầng trên, giá biết trước." },
    ],
    taxiScam: "Tài xế ở sảnh đến từ chối bật đồng hồ và báo giá trọn gói. Luôn xuống quầy taxi chính thức và yêu cầu bật đồng hồ, hoặc gọi ứng dụng.",
    pass: { name: "Thẻ nạp tiền tàu đô thị", note: "Đáng mua nếu đi tàu từ ba chuyến một ngày; có tiền cọc thẻ." },
    transport: [
      { name: "Tàu trên cao và tàu điện ngầm", note: "Nhanh và có máy lạnh, nhưng không phủ khu đền ven sông." },
      { name: "Thuyền dọc sông", note: "Cách tốt nhất tới khu đền; có tuyến cho khách tham quan và tuyến dân đi làm." },
      { name: "Xe gọi qua ứng dụng", note: "Phổ biến; giờ cao điểm thì tàu nhanh hơn nhiều." },
    ],
    attractions: [
      a("Cung điện Hoàng gia và chùa Phật Ngọc", "palace", 150, 3, "sáng", false, null, [3.5, 1.5], ["history", "religious", "photography"]),
      a("Chùa Pho và tượng Phật nằm", "temple", 75, 1, "sáng", true, null, [3.8, 0.9], ["religious", "history"]),
      a("Chùa Arun bên bờ tây", "temple", 60, 1, "chiều", false, null, [4.3, 0.4], ["religious", "photography"]),
      a("Chợ cuối tuần Chatuchak", "market", 180, 0, "sáng", false, 1, [8, 9], ["markets", "photography"]),
      a("Bảo tàng Quốc gia", "museum", 120, 1, "chiều", true, 1, [3.4, 2], ["history"]),
      a("Phố ăn đêm Yaowarat", "street", 120, 1, "tối", false, null, [2.6, 0.2], ["food", "nightlife", "photography"]),
      a("Công viên Lumphini lúc sáng sớm", "park", 75, 0, "sáng", false, null, [0.6, -1.2], ["nature", "photography"]),
      a("Nhà gỗ teak và vườn ven kênh", "museum", 90, 1, "sáng", true, 0, [1.4, 2.4], ["history", "nature"]),
    ],
    dishes: [
      f("Pad thai", "Mì xào me, đậu phộng, giá; có bản chay.", null, ["nuts", "shellfish", "vegan-able"]),
      f("Som tam", "Nộm đu đủ xanh giã, rất cay và mặn.", "Mặc định cay nặng; nói rõ mức cay. Có thể có cua muối chưa nấu.", ["spicy", "shellfish"]),
      f("Tom yum", "Canh chua cay sả, lá chanh, ớt.", null, ["spicy", "shellfish"]),
      f("Khao soi", "Mì cà ri nước cốt dừa, gốc miền bắc Thái.", null, ["pork", "nuts"]),
      f("Xôi xoài", "Xôi nếp nước cốt dừa với xoài chín.", null, ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Che vai và đầu gối ở mọi đền chùa; nơi đông khách sẽ không cho vào nếu mặc hở.",
      "Không chỉ chân hoặc hướng chân về phía tượng Phật và người khác.",
      "Không chạm vào đầu người khác, kể cả trẻ con.",
      "Hình ảnh hoàng gia được tôn trọng cao; không bình luận hay tạo dáng cạnh ảnh.",
    ],
    scams: [
      "Người lạ nói đền hôm nay đóng cửa rồi đưa đi tiệm đá quý hoặc tiệm may.",
      "Tuk-tuk nhận chở cả ngày với giá rẻ bất thường, thực chất đi vòng các cửa hàng hoa hồng.",
      "Thuê xe máy hoặc mô tô nước bị đòi tiền hỏng hóc có sẵn; chụp ảnh xe trước khi nhận.",
    ],
    laws: [
      "Thuốc lá điện tử bị cấm nhập và bán ở Thái Lan; có thể bị tịch thu và xử phạt.",
      "Hút thuốc ở nhiều bãi biển và nơi công cộng bị phạt.",
      "Luật về xúc phạm hoàng gia rất nghiêm.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "191", fire: "199", ambulance: "1669", note: "Có tổng đài hỗ trợ khách du lịch nói tiếng Anh: 1155." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại"], malaria: false, altitude: 2,
      hospital: "Nhiều bệnh viện quốc tế chất lượng cao ở trung tâm, quen làm việc với khách nước ngoài.",
      note: "Không uống nước máy; nước đóng bình rất rẻ. Sốt xuất huyết có vào mùa mưa.",
    },
    visa: {
      vn: "Hộ chiếu Việt Nam được miễn thị thực ngắn hạn cho mục đích du lịch.",
      asean: "Miễn thị thực ngắn hạn cho phần lớn hộ chiếu ASEAN.",
      eu: "Miễn thị thực ngắn hạn cho nhiều nước châu Âu.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Một số quốc tịch xin thị thực tại cửa khẩu hoặc e-visa trước.",
    },
    festivals: [
      { name: "Songkran", from: [4, 13], to: [4, 15], lunar: false, note: "Tết nước, cả nước tạt nước ba ngày; tàu xe kín, nhiều cơ quan đóng. Bọc kín điện thoại." },
      { name: "Loy Krathong", from: [11, 1], to: [11, 30], lunar: true, note: "Thả đèn hoa trên sông; ngày theo âm lịch." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế cho khách nước ngoài tại sân bay; xin mẫu tại cửa hàng tham gia và đến quầy trước khi gửi hành lý.",
      prohibited: ["tượng Phật nguyên khối kích thước lớn không có giấy phép", "sản phẩm từ động vật hoang dã", "đồ cổ không giấy tờ"],
      souvenirs: [{ name: "Lụa dệt tay", where: "Cửa hàng có xưởng, không mua ở tiệm do tài xế dẫn tới" }, { name: "Gia vị và cà ri khô", where: "Chợ thực phẩm, không mua ở sân bay" }, { name: "Gốm men rạn", where: "Chợ cuối tuần" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "siem-reap-kh", name: "Siem Reap", country: "Campuchia", iso2: "KH",
    lat: 13.36, lon: 103.86, region: "Đông Nam Á", tz: "UTC+7",
    blurb: "Thị trấn nhỏ bên cạnh một quần thể đền đá rộng hàng chục ki-lô-mét; nóng, rẻ, đi tuk-tuk là chính.",
    languages: ["Tiếng Khmer"], english: "common",
    currency: { code: "KHR", name: "riel" }, cards: "mixed",
    costs: { street: [1, 3], restaurant: [6, 16], transportDay: [10, 20], airportIn: [8, 16], hotelMid: [25, 70] },
    plugs: ["A", "C", "G"], voltage: "230 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Khách nước ngoài không được tự lái mô tô ở một số khu; thuê xe có tài xế là chuẩn mực.",
    climate: {
      high: [32, 34, 35, 36, 35, 34, 33, 33, 32, 31, 31, 31],
      low: [21, 22, 24, 26, 26, 26, 26, 26, 25, 24, 23, 21],
      rain: [0, 0, 1, 2, 3, 3, 3, 4, 4, 3, 1, 0],
    },
    seasons: { best: [11, 12, 1, 2], note: "Tháng 11–2 khô và mát hơn. Tháng 3–5 rất nóng; tháng 8–10 mưa nhưng hào nước đầy và ảnh đẹp." },
    arrival: [
      { mode: "Taxi hoặc xe đặt trước từ sân bay", minutes: 45, cost: "trung bình", note: "Sân bay mới cách thị trấn khá xa; hỏi giá trước khi lên xe." },
      { mode: "Xe đưa đón của nơi lưu trú", minutes: 45, cost: "thấp", note: "Nhiều khách sạn đón không mất tiền nếu báo trước." },
    ],
    taxiScam: "Tài xế nhận chở về khách sạn rồi nói khách sạn đã đóng hoặc hết phòng và đưa sang nơi khác. Đặt xe qua nơi lưu trú và tự gọi điện xác nhận.",
    pass: { name: "Vé quần thể đền", note: "Vé một, ba hoặc bảy ngày, mua tại quầy chính thức có chụp ảnh. Vé ba ngày hợp với phần lớn chuyến đi." },
    transport: [
      { name: "Tuk-tuk thuê theo ngày", note: "Cách phổ biến nhất để đi vòng đền; thống nhất lộ trình và giá từ sáng." },
      { name: "Xe đạp", note: "Được, nhưng đường tới đền dài và rất nắng." },
      { name: "Đi bộ trong trung tâm", note: "Khu chợ đêm và nhà hàng nằm gọn trong 1 km." },
    ],
    attractions: [
      a("Angkor Wat lúc bình minh", "ruin", 180, 3, "sáng", false, null, [6, 1], ["history", "photography", "religious"]),
      a("Angkor Thom và đền Bayon", "ruin", 150, 3, "sáng", false, null, [8, 2], ["history", "photography"]),
      a("Ta Prohm với rễ cây ôm đá", "ruin", 90, 3, "chiều", false, null, [10, 0.5], ["history", "photography"]),
      a("Banteay Srei chạm đá hồng", "ruin", 120, 3, "chiều", false, null, [28, 6], ["history", "photography"]),
      a("Làng nổi trên Biển Hồ", "water", 180, 2, "chiều", false, null, [15, -12], ["nature", "photography"]),
      a("Chợ đêm và chợ cũ", "market", 90, 0, "tối", false, null, [0.3, 0.1], ["markets", "food"]),
      a("Bảo tàng về bom mìn và rà phá", "museum", 90, 1, "chiều", true, null, [7, 3], ["history"]),
      a("Lớp nấu ăn Khmer", "workshop", 180, 2, "sáng", true, null, [0.8, -0.4], ["food"]),
    ],
    dishes: [
      f("Amok cá", "Cá hấp lá chuối với nước cốt dừa và nghệ.", null, []),
      f("Lok lak", "Thịt bò xào xốt tiêu, ăn với cơm và trứng ốp.", null, ["beef"]),
      f("Nom banh chok", "Bún cá nước cà ri ăn buổi sáng.", null, []),
      f("Kuy teav", "Phở nước dùng heo, món sáng phổ biến.", null, ["pork"]),
      f("Thốt nốt và kẹo thốt nốt", "Đường và nước từ cây thốt nốt, bán dọc đường tới đền.", null, ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Che vai và đầu gối ở mọi đền, kể cả đền đã thành phế tích.",
      "Không leo lên tượng hoặc phần tường đã rào.",
      "Không cho tiền trẻ em bán hàng ở cổng đền; nhiều tổ chức địa phương khuyên như vậy.",
    ],
    scams: [
      "Người bán vé đền ở ngoài quầy chính thức.",
      "Tài xế tuk-tuk đổi lộ trình giữa ngày rồi đòi thêm tiền.",
      "Quầy đổi tiền ở chợ đưa tỉ giá kém và tính phí ẩn.",
    ],
    laws: [
      "Mang đồ chạm khắc hoặc mảnh đá từ khu đền ra khỏi nước là tội hình sự.",
      "Bay thiết bị không người lái trong quần thể đền cần giấy phép.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "117", fire: "118", ambulance: "119", note: "Ca nặng thường được chuyển sang Bangkok; bảo hiểm có khoản cấp cứu di chuyển là cần thiết." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại"], malaria: true, altitude: 20,
      hospital: "Bệnh viện quốc tế nhỏ tại Siem Reap; dịch vụ hạn chế so với thủ đô.",
      note: "Không uống nước máy. Nguy cơ sốt rét thấp ở thị trấn nhưng có ở vùng rừng — hỏi bác sĩ. Nắng và mất nước là rủi ro lớn nhất.",
    },
    visa: {
      vn: "Công dân Việt Nam được miễn thị thực ngắn hạn.",
      asean: "Phần lớn hộ chiếu ASEAN được miễn thị thực ngắn hạn.",
      eu: "Cần thị thực; có e-visa xin trước hoặc thị thực tại cửa khẩu.",
      uk: "Cần thị thực; có e-visa xin trước hoặc thị thực tại cửa khẩu.",
      us: "Cần thị thực; có e-visa xin trước hoặc thị thực tại cửa khẩu.",
      anz: "Cần thị thực; có e-visa xin trước hoặc thị thực tại cửa khẩu.",
      other: "Phần lớn quốc tịch xin được thị thực tại cửa khẩu; mang ảnh thẻ và tiền mặt đô-la Mỹ mới.",
    },
    festivals: [
      { name: "Chaul Chnam Thmey", from: [4, 13], to: [4, 16], lunar: false, note: "Tết Khmer; nhiều cơ quan đóng, đền rất đông người địa phương." },
      { name: "Bon Om Touk", from: [11, 1], to: [11, 30], lunar: true, note: "Lễ đua thuyền, ngày theo âm lịch; Phnom Penh đông nhất." },
    ],
    departure: {
      taxRefund: "Không có hoàn thuế cho khách tham quan.",
      prohibited: ["mảnh đá, tượng và phù điêu từ khu đền", "đồ cổ không giấy tờ", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Khăn krama dệt tay", where: "Cửa hàng hợp tác xã trong trung tâm" }, { name: "Hạt tiêu Kampot", where: "Cửa hàng gia vị có nhãn nguồn gốc" }, { name: "Tranh in và đồ bạc thủ công", where: "Chợ cũ" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "luang-prabang-la", name: "Luang Prabang", country: "Lào", iso2: "LA",
    lat: 19.89, lon: 102.14, region: "Đông Nam Á", tz: "UTC+7",
    blurb: "Phố nhỏ giữa hai con sông, hơn ba mươi chùa còn sinh hoạt, nhịp sống chậm và rất sớm.",
    languages: ["Tiếng Lào"], english: "common",
    currency: { code: "LAK", name: "kip" }, cards: "cash-first",
    costs: { street: [1, 3], restaurant: [6, 15], transportDay: [5, 12], airportIn: [5, 10], hotelMid: [25, 65] },
    plugs: ["A", "B", "C", "E", "F"], voltage: "230 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Đường đồi quanh co, ít đèn; không nên lái đêm.",
    climate: {
      high: [28, 31, 34, 35, 34, 33, 32, 32, 32, 31, 29, 27],
      low: [15, 16, 19, 22, 24, 25, 25, 24, 24, 22, 18, 15],
      rain: [0, 0, 1, 2, 3, 3, 4, 4, 3, 2, 1, 0],
    },
    seasons: { best: [11, 12, 1, 2], note: "Tháng 11–2 khô, trời trong. Tháng 3–4 có khói đốt đồng, tầm nhìn kém. Tháng 7–9 mưa nhiều." },
    arrival: [
      { mode: "Taxi dùng chung từ sân bay", minutes: 15, cost: "rất thấp", note: "Quầy giá cố định ở sảnh đến, chia theo số khách." },
      { mode: "Xe đưa đón của nơi lưu trú", minutes: 15, cost: "thấp", note: "Đặt trước; sân bay chỉ cách trung tâm vài ki-lô-mét." },
    ],
    taxiScam: "Ít gặp ở đây; rủi ro thật là quầy đổi tiền đưa tỉ giá kém và thuê xe máy bị giữ hộ chiếu. Đừng đưa hộ chiếu làm vật cầm.",
    pass: null,
    transport: [
      { name: "Đi bộ", note: "Bán đảo trung tâm đi bộ hết trong một buổi." },
      { name: "Xe đạp", note: "Thuê rẻ, đường bằng trong phố." },
      { name: "Tuk-tuk", note: "Thống nhất giá trước; đi xa như thác thì thuê cả chuyến." },
    ],
    attractions: [
      a("Chùa Xieng Thong", "temple", 60, 1, "sáng", false, null, [1.2, 0.3], ["religious", "history", "photography"]),
      a("Đồi Phou Si lúc hoàng hôn", "viewpoint", 75, 1, "chiều", false, null, [0.5, 0], ["photography", "nature"]),
      a("Lễ khất thực buổi sớm", "show", 45, 0, "sáng", false, null, [0.8, 0.1], ["religious", "photography"]),
      a("Thác Kuang Si", "water", 240, 1, "sáng", false, null, [29, -8], ["nature", "photography", "trekking"]),
      a("Bảo tàng Cung điện cũ", "museum", 90, 1, "sáng", true, null, [0.4, 0.2], ["history"]),
      a("Chợ đêm thủ công", "market", 75, 0, "tối", false, null, [0.3, 0.1], ["markets"]),
      a("Trung tâm dệt và nhuộm tự nhiên", "workshop", 120, 1, "chiều", true, null, [2.4, -1], ["markets", "food"]),
      a("Hang Pak Ou bằng thuyền sông", "water", 210, 2, "sáng", false, null, [24, 4], ["religious", "nature"]),
    ],
    dishes: [
      f("Khao soi Lào", "Mì nước dùng cà chua và thịt băm, khác bản Thái.", null, ["pork"]),
      f("Or lam", "Món hầm rau rừng với sả và tiêu mac khen, hơi tê.", null, []),
      f("Xôi nếp", "Ăn bằng tay, nắm thành viên; món chính mọi bữa.", null, ["veg", "vegan-able"]),
      f("Jaew bong", "Tương ớt ngọt có da trâu, ăn với xôi.", "Có thành phần từ thịt — không phù hợp người ăn chay.", ["spicy"]),
      f("Rong biển sông Mekong rán", "Rau sông phơi khô rán giòn, ăn kèm tương.", null, ["veg"]),
    ],
    etiquette: [
      "Lễ khất thực buổi sớm là việc thờ tự, không phải màn trình diễn: đứng xa, không dùng đèn flash, không chặn đường.",
      "Không chạm vào hoặc đứng cao hơn nhà sư; phụ nữ không trao vật trực tiếp cho nhà sư.",
      "Bỏ giày trước khi vào chánh điện và nhà ở.",
      "Thành phố có lệnh giữ yên tĩnh buổi đêm; nhạc lớn sau khuya là không hợp.",
    ],
    scams: [
      "Người bán đồ cúng cho khách để dự lễ khất thực, đồ ăn không đảm bảo.",
      "Thuê xe máy bị đòi tiền hỏng hóc; chụp ảnh xe và không để lại hộ chiếu.",
      "Xe đưa đón thác nước ghép thêm khách và rút ngắn thời gian ở điểm.",
    ],
    laws: [
      "Quan hệ ngoài hôn nhân giữa người nước ngoài và người Lào bị xử lý theo luật địa phương.",
      "Rời khỏi lộ trình ở vùng còn bom sót lại là nguy hiểm; chỉ đi đường mòn có đánh dấu.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "191", fire: "190", ambulance: "195", note: "Năng lực y tế hạn chế; ca nặng chuyển sang Thái Lan bằng đường bộ hoặc bay." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại", "bệnh dại nếu đi vùng xa"], malaria: true, altitude: 300,
      hospital: "Bệnh viện tỉnh và một phòng khám quốc tế nhỏ; không có khoa chuyên sâu.",
      note: "Không uống nước máy. Bảo hiểm phải có khoản di chuyển cấp cứu ra nước ngoài.",
    },
    visa: {
      vn: "Công dân Việt Nam được miễn thị thực ngắn hạn.",
      asean: "Phần lớn hộ chiếu ASEAN được miễn thị thực ngắn hạn.",
      eu: "Cần thị thực; có thị thực tại cửa khẩu hoặc e-visa.",
      uk: "Cần thị thực; có thị thực tại cửa khẩu hoặc e-visa.",
      us: "Cần thị thực; có thị thực tại cửa khẩu hoặc e-visa.",
      anz: "Cần thị thực; có thị thực tại cửa khẩu hoặc e-visa.",
      other: "Phần lớn quốc tịch xin được thị thực tại cửa khẩu; mang ảnh thẻ và tiền đô-la Mỹ mới.",
    },
    festivals: [
      { name: "Pi Mai Lao", from: [4, 14], to: [4, 16], lunar: false, note: "Tết Lào; tạt nước, cả thành phố nghỉ, đặt phòng từ sớm." },
      { name: "Boun Ok Phansa", from: [10, 1], to: [10, 31], lunar: true, note: "Kết thúc mùa an cư, thả thuyền đèn trên sông; ngày theo âm lịch." },
    ],
    departure: {
      taxRefund: "Không có hoàn thuế cho khách tham quan.",
      prohibited: ["tượng Phật cổ và đồ thờ", "sản phẩm từ động vật hoang dã", "gỗ quý chưa có giấy tờ"],
      souvenirs: [{ name: "Lụa dệt tay nhuộm tự nhiên", where: "Trung tâm dệt bên bờ sông" }, { name: "Giấy dâu và đèn giấy", where: "Chợ đêm, hỏi xưởng nào làm" }, { name: "Cà phê cao nguyên Bolaven", where: "Quán rang xay trong phố" }],
      airportBuffer: 120,
    },
  },
  {
    slug: "singapore-sg", name: "Singapore", country: "Singapore", iso2: "SG",
    lat: 1.35, lon: 103.82, region: "Đông Nam Á", tz: "UTC+8",
    blurb: "Đảo quốc nhỏ, nóng ẩm quanh năm, tàu điện phủ khắp, bốn nền văn hoá ăn chung một khu hàng quán.",
    languages: ["Tiếng Anh", "Tiếng Quan Thoại", "Tiếng Mã Lai", "Tiếng Tamil"], english: "widely",
    currency: { code: "SGD", name: "đô-la Singapore" }, cards: "widely",
    costs: { street: [4, 8], restaurant: [20, 45], transportDay: [3, 7], airportIn: [2, 25], hotelMid: [90, 180] },
    plugs: ["G"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "left", driveNote: "Đi bên trái; phí vào trung tâm và phí đỗ cao, tàu điện tiện hơn hẳn.",
    climate: {
      high: [30, 31, 32, 32, 32, 32, 31, 31, 31, 31, 31, 30],
      low: [24, 24, 25, 25, 26, 26, 26, 26, 25, 25, 24, 24],
      rain: [3, 2, 2, 3, 3, 2, 2, 2, 2, 3, 4, 4],
    },
    seasons: { best: [2, 3, 4, 6, 7, 8], note: "Nóng ẩm cả năm. Tháng 11–1 mưa nhiều nhất; mưa thường là cơn rào ngắn buổi chiều." },
    arrival: [
      { mode: "Tàu điện từ sân bay", minutes: 45, cost: "rất thấp", note: "Đổi tàu một lần; rẻ và đúng giờ." },
      { mode: "Taxi theo đồng hồ", minutes: 25, cost: "trung bình", note: "Hàng chờ có trật tự, có phụ phí sân bay và phụ phí đêm." },
      { mode: "Xe gọi qua ứng dụng", minutes: 25, cost: "trung bình", note: "Giá biết trước, tăng vào giờ cao điểm." },
    ],
    taxiScam: "Gần như không có taxi gian ở đây; taxi chạy đồng hồ và có hoá đơn. Rủi ro thật là phụ phí giờ cao điểm làm giá gấp đôi mà không ai nói trước.",
    pass: { name: "Thẻ giao thông nạp tiền hoặc thẻ ngân hàng không tiếp xúc", note: "Thẻ ngân hàng quốc tế quẹt được trực tiếp ở cửa soát; không cần mua thẻ riêng nếu thẻ của bạn hỗ trợ." },
    transport: [
      { name: "Tàu điện", note: "Phủ gần hết điểm tham quan, có máy lạnh, biển chỉ dẫn bằng tiếng Anh." },
      { name: "Xe buýt", note: "Đi tới những khu tàu không tới; quẹt cùng thẻ." },
      { name: "Đi bộ trong hành lang có mái", note: "Nhiều tuyến nối ngầm và có mái che giúp tránh mưa và nắng." },
    ],
    attractions: [
      a("Vườn ven vịnh và nhà kính", "park", 180, 2, "chiều", true, null, [2.5, 0.5], ["nature", "photography"]),
      a("Khu phố người Hoa và đền Ấn giáo", "street", 120, 0, "sáng", false, null, [1.2, -0.3], ["history", "religious", "food"]),
      a("Tiểu Ấn và chợ ướt", "street", 120, 0, "sáng", false, null, [1.8, 1.6], ["markets", "food", "photography"]),
      a("Bảo tàng Quốc gia", "museum", 120, 2, "chiều", true, null, [1.3, 0.9], ["history"]),
      a("Vườn thực vật và vườn lan", "park", 150, 1, "sáng", false, null, [5.5, 1.2], ["nature", "photography"]),
      a("Khu hàng quán Lao Pa Sat buổi tối", "street", 90, 1, "tối", true, null, [1.6, -0.2], ["food"]),
      a("Bảo tàng Di sản Mã Lai ở Kampong Glam", "museum", 90, 1, "chiều", true, 1, [2, 1.1], ["history", "religious"]),
      a("Khu bảo tồn đầm lầy ngập mặn Sungei Buloh", "trail", 180, 0, "sáng", false, null, [22, 9], ["nature", "trekking", "photography"]),
    ],
    dishes: [
      f("Cơm gà Hải Nam", "Cơm nấu nước luộc gà, ăn với tương ớt và gừng.", null, []),
      f("Laksa", "Bún nước cốt dừa cay với tôm.", null, ["spicy", "shellfish"]),
      f("Char kway teow", "Phở xào lửa to với lạp xưởng và hẹ.", null, ["pork", "shellfish"]),
      f("Roti prata", "Bánh rán nhiều lớp ăn với cà ri; có bản chay.", null, ["veg", "vegan-able"]),
      f("Chili crab", "Cua sốt ớt ngọt, món đắt nhưng đáng một lần.", "Giá tính theo cân — hỏi trọng lượng con cua trước khi gọi.", ["shellfish"]),
    ],
    etiquette: [
      "Không tự ý ngồi vào bàn đã có gói khăn giấy đặt sẵn — đó là cách giữ chỗ.",
      "Trả khay sau khi ăn ở khu hàng quán là bắt buộc.",
      "Che vai và đầu gối ở đền Ấn giáo và nhà thờ Hồi giáo; nhiều nơi cho mượn khăn.",
    ],
    scams: [
      "Cửa hàng điện tử ở khu du lịch bán kèm phụ kiện bắt buộc và không cho hoàn.",
      "Tour trên vịnh nói giá một người rồi tính phụ thu bến.",
    ],
    laws: [
      "Mang kẹo cao su vào để bán là bị cấm; mang lượng nhỏ dùng riêng thì không phải vấn đề.",
      "Vứt rác, hút thuốc sai nơi và ăn uống trên tàu đều bị phạt thật.",
      "Thuốc lá điện tử bị cấm sở hữu và sử dụng, mức phạt cao.",
      "Hình phạt về ma tuý ở Singapore rất nặng, kể cả lượng nhỏ.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "999", fire: "995", ambulance: "995", note: "Tổng đài nói tiếng Anh, phản ứng nhanh." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 15,
      hospital: "Hệ thống y tế rất tốt nhưng đắt cho người nước ngoài — bảo hiểm là bắt buộc trên thực tế.",
      note: "Nước máy uống được. Sốt xuất huyết có theo đợt; dùng thuốc chống muỗi khi ở khu nhiều cây.",
    },
    visa: {
      vn: "Công dân Việt Nam được miễn thị thực ngắn hạn.",
      asean: "Miễn thị thực ngắn hạn.",
      eu: "Miễn thị thực ngắn hạn.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Nhiều quốc tịch được miễn; một số phải xin trước. Có khai báo nhập cảnh điện tử phải làm trước khi tới.",
    },
    festivals: [
      { name: "Tết Nguyên đán", from: [1, 20], to: [2, 20], lunar: true, note: "Khu phố người Hoa trang trí; nhiều cửa hàng gia đình đóng hai ngày." },
      { name: "Hari Raya", from: [3, 1], to: [4, 30], lunar: true, note: "Theo lịch Hồi giáo; Kampong Glam sáng đèn, chợ đêm đông." },
      { name: "Deepavali", from: [10, 15], to: [11, 15], lunar: true, note: "Tiểu Ấn trang hoàng, đông vào buổi tối." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế hàng hoá và dịch vụ cho khách nước ngoài tại sân bay, làm bằng máy tự động; cần hoá đơn đủ điều kiện và hàng còn nguyên.",
      prohibited: ["thuốc lá điện tử", "kẹo cao su để bán", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Trà và cà phê rang kiểu địa phương", where: "Cửa hàng trong khu phố người Hoa" }, { name: "Đồ gốm peranakan", where: "Cửa hàng ở Katong hoặc Kampong Glam" }, { name: "Sốt ớt đóng lọ", where: "Siêu thị, rẻ hơn cửa hàng sân bay" }],
      airportBuffer: 150,
    },
  },
  {
    slug: "bali-id", name: "Bali", country: "Indonesia", iso2: "ID",
    lat: -8.5, lon: 115.19, region: "Đông Nam Á", tz: "UTC+8",
    blurb: "Đảo núi lửa với ruộng bậc thang, đền trên biển và một nền văn hoá Hindu riêng giữa Indonesia.",
    languages: ["Tiếng Indonesia", "Tiếng Bali"], english: "common",
    currency: { code: "IDR", name: "rupiah" }, cards: "mixed",
    costs: { street: [2, 5], restaurant: [8, 25], transportDay: [15, 35], airportIn: [10, 25], hotelMid: [30, 90] },
    plugs: ["C", "F"], voltage: "230 V / 50 Hz",
    water: "unsafe", drive: "left", driveNote: "Đi bên trái; đường hẹp, nhiều xe máy. Thuê xe máy bắt buộc có giấy phép quốc tế và mũ bảo hiểm.",
    climate: {
      high: [31, 31, 31, 32, 31, 30, 30, 30, 31, 31, 31, 31],
      low: [24, 24, 24, 24, 23, 23, 22, 22, 23, 24, 24, 24],
      rain: [4, 4, 3, 2, 1, 1, 0, 0, 1, 2, 3, 4],
    },
    seasons: { best: [5, 6, 7, 8, 9], note: "Tháng 5–9 là mùa khô. Tháng 12–3 mưa nhiều, biển nhiều rác dạt vào bờ phía nam." },
    arrival: [
      { mode: "Taxi sân bay giá cố định", minutes: 45, cost: "trung bình", note: "Quầy trong sảnh đến báo giá theo khu; tới Ubud đi lâu hơn nhiều." },
      { mode: "Xe gọi qua ứng dụng", minutes: 45, cost: "thấp", note: "Hoạt động nhưng bị hạn chế ở một số khu; điểm đón riêng ngoài nhà ga." },
      { mode: "Xe đưa đón của nơi lưu trú", minutes: 50, cost: "trung bình", note: "Hợp lý nếu tới Ubud hoặc bờ đông, đường xa và tắc." },
    ],
    taxiScam: "Tài xế nhất quyết không bật đồng hồ, hoặc bên ngoài sân bay có nhóm chặn xe gọi qua ứng dụng. Đặt xe tại quầy chính thức, hoặc để nơi lưu trú đón.",
    pass: null,
    transport: [
      { name: "Thuê tài xế theo ngày", note: "Cách phổ biến và an toàn nhất để đi xa; thống nhất lộ trình và giờ từ sáng." },
      { name: "Xe gọi qua ứng dụng", note: "Rẻ nhưng không vào được một số khu do quy định địa phương." },
      { name: "Xe máy", note: "Linh hoạt nhưng đây là nơi khách nước ngoài gặp tai nạn nhiều; cần giấy phép đúng loại để bảo hiểm có hiệu lực." },
    ],
    attractions: [
      a("Ruộng bậc thang Tegallalang", "viewpoint", 120, 1, "sáng", false, null, [12, 14], ["nature", "photography"]),
      a("Đền Tanah Lot trên biển", "temple", 90, 1, "chiều", false, null, [25, -8], ["religious", "photography"]),
      a("Rừng khỉ và trung tâm Ubud", "park", 120, 1, "sáng", false, null, [20, 16], ["nature", "photography"]),
      a("Đền nước Tirta Empul", "temple", 90, 1, "sáng", false, null, [24, 20], ["religious", "history"]),
      a("Bãi Sanur lúc bình minh", "beach", 120, 0, "sáng", false, null, [8, 2], ["beaches", "photography"]),
      a("Lặn ống thở ở Nusa Lembongan", "water", 300, 3, "sáng", false, null, [20, -12], ["diving", "beaches", "nature"]),
      a("Thác Tegenungan", "water", 90, 1, "sáng", false, null, [16, 12], ["nature", "photography"]),
      a("Múa kecak lúc hoàng hôn ở Uluwatu", "show", 120, 2, "tối", false, null, [16, -18], ["religious", "photography"]),
    ],
    dishes: [
      f("Nasi campur", "Cơm với vài món nhỏ chọn sẵn; bản chay rất dễ tìm.", null, ["vegan-able"]),
      f("Babi guling", "Heo nướng nguyên con, món lễ của người Bali.", "Có thịt heo — không phù hợp khách ăn halal.", ["pork"]),
      f("Sate lilit", "Chả cá hoặc thịt quết vào que sả, nướng than.", null, ["nuts"]),
      f("Gado-gado", "Rau luộc trộn xốt đậu phộng.", "Xốt làm từ đậu phộng — hỏi rõ nếu dị ứng hạt.", ["veg", "nuts"]),
      f("Bubur injin", "Chè nếp than nước cốt dừa, món ngọt buổi sáng.", null, ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Che vai và đầu gối ở đền; nhiều đền cho thuê sarong tại cổng.",
      "Không bước qua đồ cúng đặt trên mặt đất trước cửa nhà và cửa hàng.",
      "Phụ nữ trong kỳ kinh theo tục lệ không vào khu nội đền; biển ở cổng có ghi.",
      "Không chụp ảnh người đang cầu nguyện ở cự ly gần.",
    ],
    scams: [
      "Thuê xe máy bị đòi tiền hỏng hóc có sẵn; chụp ảnh và quay video xe trước khi nhận.",
      "Người giữ xe tự phát thu phí ở điểm tham quan không có bãi chính thức.",
      "Quầy đổi tiền trả thiếu bằng cách đếm nhanh; đếm lại trước khi rời quầy.",
    ],
    laws: [
      "Khách nước ngoài phải có giấy phép lái xe quốc tế để điều khiển xe máy; không có là bị phạt và bảo hiểm mất hiệu lực.",
      "Hình phạt về ma tuý ở Indonesia rất nặng.",
      "Cư xử không tôn trọng tại đền, kể cả chụp ảnh không phù hợp, đã có trường hợp bị trục xuất.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "110", fire: "113", ambulance: "118", note: "Có đường dây hỗ trợ khách du lịch; phòng khám quốc tế thường phản ứng nhanh hơn xe cấp cứu công." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại", "bệnh dại nếu đi vùng xa"], malaria: false, altitude: 30,
      hospital: "Phòng khám quốc tế ở khu Kuta và Denpasar; ca nặng chuyển sang Singapore hoặc Jakarta.",
      note: "Không uống nước máy. Bệnh dại có ở đảo — không chạm vào khỉ và chó lạ. Bảo hiểm nên có khoản mô tô nếu định đi xe máy.",
    },
    visa: {
      vn: "Công dân Việt Nam được miễn thị thực ngắn hạn.",
      asean: "Miễn thị thực ngắn hạn cho phần lớn hộ chiếu ASEAN.",
      eu: "Có thị thực tại cửa khẩu hoặc e-visa xin trước, có thu phí.",
      uk: "Có thị thực tại cửa khẩu hoặc e-visa xin trước, có thu phí.",
      us: "Có thị thực tại cửa khẩu hoặc e-visa xin trước, có thu phí.",
      anz: "Có thị thực tại cửa khẩu hoặc e-visa xin trước, có thu phí.",
      other: "Phần lớn quốc tịch xin được thị thực tại cửa khẩu. Thường phải khai hải quan điện tử trước khi tới.",
    },
    festivals: [
      { name: "Nyepi", from: [3, 1], to: [3, 31], lunar: true, note: "Ngày tĩnh lặng: sân bay đóng, không ai ra đường, khách phải ở trong nơi lưu trú. Ngày theo lịch Bali — tra trước khi đặt vé." },
      { name: "Galungan và Kuningan", from: [1, 1], to: [12, 31], lunar: true, note: "Lễ lớn mười ngày, làng dựng cột tre penjor; ngày theo lịch Bali, hai lần mỗi năm." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng ở sân bay cho hoá đơn đủ điều kiện từ cửa hàng tham gia.",
      prohibited: ["san hô, vỏ sò và cát lấy từ biển", "đồ cổ và tượng đền", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Vải batik và ikat dệt tay", where: "Xưởng ở Ubud, xem công đoạn trước khi mua" }, { name: "Cà phê và hạt tiêu Bali", where: "Chợ nông sản, tránh tour cà phê bán giá khách" }, { name: "Đồ gỗ chạm nhỏ", where: "Làng Mas gần Ubud" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "kyoto-jp", name: "Kyoto", country: "Nhật Bản", iso2: "JP",
    lat: 35.01, lon: 135.77, region: "Đông Á", tz: "UTC+9",
    blurb: "Cố đô với hàng nghìn đền chùa, bốn mùa rất rõ, tàu và xe buýt đúng giờ đến từng phút.",
    languages: ["Tiếng Nhật"], english: "limited",
    currency: { code: "JPY", name: "yên" }, cards: "mixed",
    costs: { street: [5, 10], restaurant: [15, 45], transportDay: [5, 9], airportIn: [12, 25], hotelMid: [70, 160] },
    plugs: ["A", "B"], voltage: "100 V / 60 Hz",
    water: "safe", drive: "left", driveNote: "Đi bên trái; trong Kyoto thì tàu và xe buýt tiện hơn, đỗ xe rất đắt.",
    climate: {
      high: [9, 10, 14, 20, 25, 28, 32, 33, 29, 23, 17, 12],
      low: [1, 1, 4, 9, 14, 19, 23, 24, 20, 14, 8, 3],
      rain: [1, 1, 2, 2, 2, 4, 4, 3, 3, 2, 1, 1],
    },
    seasons: { best: [4, 5, 10, 11], note: "Hoa anh đào cuối tháng 3 đến đầu tháng 4, lá đỏ tháng 11. Tháng 6 là mùa mưa, tháng 7–8 nóng ẩm nặng." },
    arrival: [
      { mode: "Tàu nhanh từ sân bay Kansai", minutes: 80, cost: "trung bình", note: "Một chuyến thẳng tới nhà ga trung tâm, có chỗ để hành lý lớn." },
      { mode: "Xe buýt sân bay", minutes: 100, cost: "thấp", note: "Chậm hơn nhưng không phải đổi tàu, tốt khi mang nhiều hành lý." },
      { mode: "Tàu thường kết hợp đổi tuyến", minutes: 110, cost: "thấp", note: "Rẻ nhất nhưng phải đổi hai lần, không tiện với vali to." },
    ],
    taxiScam: "Hầu như không có; taxi chạy đồng hồ và cực kỳ nghiêm túc. Rủi ro thật là giá taxi cao hơn nhiều so với tàu, và cửa xe tự mở nên đừng tự kéo.",
    pass: { name: "Thẻ giao thông nạp tiền toàn quốc", note: "Dùng cho tàu, xe buýt và cả cửa hàng tiện lợi. Vé ngày xe buýt Kyoto chỉ đáng mua nếu đi từ bốn chặng trở lên." },
    transport: [
      { name: "Xe buýt thành phố", note: "Phủ các đền ở sườn đồi mà tàu không tới; đông vào mùa cao điểm." },
      { name: "Tàu địa phương", note: "Nhanh và đúng giờ cho các trục chính; ít tuyến hơn Tokyo." },
      { name: "Xe đạp", note: "Kyoto bằng phẳng và rất hợp đạp xe; chú ý quy định đỗ xe đạp." },
    ],
    attractions: [
      a("Đền Fushimi Inari và cổng torii", "temple", 150, 0, "sáng", false, null, [3.5, -4], ["religious", "photography", "trekking"]),
      a("Chùa Kiyomizu và phố Higashiyama", "temple", 150, 1, "sáng", false, null, [2.4, 0.4], ["religious", "history", "photography"]),
      a("Rừng tre Arashiyama", "park", 120, 0, "sáng", false, null, [-7, 1.5], ["nature", "photography"]),
      a("Chùa Vàng Kinkaku", "temple", 75, 1, "sáng", false, null, [-3.5, 4.5], ["religious", "photography"]),
      a("Thành Nijo", "palace", 105, 1, "chiều", true, 2, [-0.8, 1.6], ["history"]),
      a("Chợ Nishiki", "market", 75, 0, "trưa", true, null, [0.4, 0.2], ["markets", "food"]),
      a("Bảo tàng Quốc gia Kyoto", "museum", 120, 1, "chiều", true, 1, [1.6, -0.6], ["history", "nature"]),
      a("Vườn thiền chùa Ryoan", "temple", 60, 1, "chiều", false, null, [-4.4, 4.2], ["religious", "nature"]),
    ],
    dishes: [
      f("Kaiseki", "Bữa nhiều món theo mùa, cần đặt trước, rất đắt.", "Phải đặt trước nhiều ngày; hỏi trước nếu ăn chay hoặc dị ứng.", []),
      f("Yudofu", "Đậu phụ nấu nước dùng nhẹ, món của khu đền.", null, ["veg", "vegan-able"]),
      f("Nishin soba", "Mì soba với cá trích khô ninh ngọt.", null, []),
      f("Obanzai", "Các món rau nhà làm theo mùa, bán theo phần nhỏ.", null, ["veg"]),
      f("Matcha và bánh wagashi", "Trà bột đánh và bánh ngọt theo mùa.", null, ["veg"]),
    ],
    etiquette: [
      "Bỏ giày khi bước lên sàn gỗ hoặc tatami; để ý nơi đặt giày.",
      "Không ăn uống khi đang đi trên phố ở khu Gion.",
      "Không chặn đường hoặc chụp ảnh sát mặt người mặc kimono đi làm trong khu Gion — một số ngõ đã cấm chụp.",
      "Giữ yên lặng trên tàu, không nói điện thoại.",
      "Không có tục tiền tip; để tiền lại có thể bị coi là lạ.",
    ],
    scams: [
      "Rất ít gặp. Rủi ro thật là tiệm nhỏ chỉ nhận tiền mặt, và phụ phí chỗ ngồi ở izakaya không ghi trên thực đơn.",
      "Tour trải nghiệm mặc kimono có phụ phí trả muộn và phí hỏng đồ.",
    ],
    laws: [
      "Nhiều loại thuốc cảm và thuốc dị ứng thông thường bị cấm ở Nhật; tra danh mục trước khi mang thuốc theo đơn.",
      "Hút thuốc trên phố bị cấm ở nhiều khu trung tâm; có khu riêng để hút.",
      "Luật về ma tuý rất nghiêm, kể cả lượng nhỏ.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "110", fire: "119", ambulance: "119", note: "Tổng đài chủ yếu tiếng Nhật; có đường dây du lịch nói tiếng Anh của cơ quan du lịch quốc gia." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 50,
      hospital: "Y tế chất lượng cao nhưng ít nơi nói tiếng Anh; bệnh viện có thể yêu cầu trả trước.",
      note: "Nước máy uống được. Tháng 7–8 say nóng là rủi ro thật; tháng 6–10 có bão.",
    },
    visa: {
      vn: "Cần thị thực; xin qua cơ quan đại diện hoặc đại lý được chỉ định, nộp sớm.",
      asean: "Một số nước ASEAN được miễn hoặc miễn có đăng ký trước; các nước còn lại phải xin thị thực.",
      eu: "Miễn thị thực ngắn hạn.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Nhiều quốc tịch được miễn thị thực ngắn hạn; số còn lại phải xin trước. Có khai báo nhập cảnh và hải quan điện tử.",
    },
    festivals: [
      { name: "Gion Matsuri", from: [7, 1], to: [7, 31], lunar: false, note: "Lễ lớn nhất của Kyoto, cao điểm là các ngày diễu xe giữa tháng; phòng kín và giá tăng mạnh." },
      { name: "Mùa hoa anh đào", from: [3, 25], to: [4, 10], lunar: false, note: "Ngày nở thay đổi theo thời tiết từng năm. Đặt phòng rất sớm." },
      { name: "Tuần lễ Vàng", from: [4, 29], to: [5, 5], lunar: false, note: "Người Nhật đi du lịch trong nước; tàu và khách sạn kín, giá cao." },
      { name: "Mùa lá đỏ", from: [11, 10], to: [12, 5], lunar: false, note: "Đền mở thêm buổi tối có chiếu sáng; rất đông." },
    ],
    departure: {
      taxRefund: "Có miễn thuế tiêu dùng ngay tại cửa hàng cho khách nước ngoài khi xuất trình hộ chiếu, với hoá đơn đủ mức; giữ hàng chưa dùng.",
      prohibited: ["một số loại thực phẩm tươi và thịt", "hàng giả nhãn hiệu"],
      souvenirs: [{ name: "Dao bếp rèn", where: "Cửa hàng dao có mài tại chỗ gần chợ Nishiki" }, { name: "Trà matcha loại uống", where: "Hiệu trà lâu năm, mua loại dùng pha chứ không phải loại làm bánh" }, { name: "Giấy washi và đồ văn phòng", where: "Hiệu giấy trong khu trung tâm" }],
      airportBuffer: 240,
    },
  },
  {
    slug: "seoul-kr", name: "Seoul", country: "Hàn Quốc", iso2: "KR",
    lat: 37.57, lon: 126.98, region: "Đông Á", tz: "UTC+9",
    blurb: "Thủ đô lớn giữa núi, tàu điện ngầm phủ dày, cung điện cũ nằm giữa các khu cao tầng.",
    languages: ["Tiếng Hàn"], english: "limited",
    currency: { code: "KRW", name: "won" }, cards: "widely",
    costs: { street: [4, 9], restaurant: [12, 35], transportDay: [3, 7], airportIn: [8, 20], hotelMid: [60, 130] },
    plugs: ["C", "F"], voltage: "220 V / 60 Hz",
    water: "safe", drive: "right", driveNote: "Đi bên phải; tắc đường nặng, tàu điện ngầm nhanh hơn nhiều.",
    climate: {
      high: [2, 5, 11, 18, 23, 27, 29, 30, 26, 20, 12, 4],
      low: [-6, -3, 2, 8, 13, 18, 22, 23, 18, 11, 4, -3],
      rain: [0, 0, 1, 2, 2, 3, 4, 4, 2, 1, 1, 0],
    },
    seasons: { best: [4, 5, 9, 10], note: "Tháng 4–5 và 9–10 là đẹp nhất. Tháng 12–2 rất lạnh và khô, tháng 7–8 mưa lớn và ẩm." },
    arrival: [
      { mode: "Tàu nhanh từ sân bay Incheon", minutes: 50, cost: "thấp", note: "Chạy thẳng tới nhà ga trung tâm; cũng có tàu thường rẻ hơn." },
      { mode: "Xe buýt sân bay cao cấp", minutes: 70, cost: "thấp", note: "Dừng ngay trước nhiều khách sạn; tốt khi có hành lý lớn." },
      { mode: "Taxi theo đồng hồ", minutes: 65, cost: "cao", note: "Đắt do đường dài; có phụ phí đêm." },
    ],
    taxiScam: "Ít gặp; taxi chạy đồng hồ. Rủi ro thật là taxi đen hạng sang bắt khách ở khu đêm với giá cao hơn nhiều mà không nói rõ.",
    pass: { name: "Thẻ giao thông nạp tiền", note: "Mua ở cửa hàng tiện lợi, dùng cho tàu, xe buýt và taxi; đổi tuyến trong thời gian quy định được tính tiếp." },
    transport: [
      { name: "Tàu điện ngầm", note: "Phủ gần như toàn thành phố, biển chỉ dẫn có tiếng Anh, có số cửa ra rõ ràng." },
      { name: "Xe buýt thành phố", note: "Phủ chỗ tàu không tới; màu xe cho biết loại tuyến." },
      { name: "Đi bộ và thang máy đồi", note: "Nhiều khu nằm trên đồi dốc — nên xem trước độ cao nếu đi cùng người đi lại khó." },
    ],
    attractions: [
      a("Cung Gyeongbok và đổi gác", "palace", 150, 1, "sáng", false, 2, [0.8, 1.2], ["history", "photography"]),
      a("Làng Bukchon nhà hanok", "street", 90, 0, "sáng", false, null, [1.4, 1.6], ["history", "photography"]),
      a("Chợ Gwangjang và khu ăn", "market", 90, 1, "trưa", true, null, [1.8, 0.4], ["markets", "food"]),
      a("Bảo tàng Quốc gia Hàn Quốc", "museum", 150, 0, "chiều", true, null, [3.5, -3], ["history"]),
      a("Núi Bukhan đi bộ đường mòn", "trail", 240, 0, "sáng", false, null, [12, 9], ["trekking", "nature", "photography"]),
      a("Phố Insadong và xưởng thủ công", "street", 90, 0, "chiều", false, null, [1.2, 0.9], ["markets", "photography"]),
      a("Suối Cheonggyecheon buổi tối", "park", 60, 0, "tối", false, null, [1.4, 0.3], ["photography", "nature"]),
      a("Khu đêm Hongdae", "street", 120, 1, "tối", false, null, [-4.5, 1.8], ["nightlife", "food"]),
    ],
    dishes: [
      f("Bibimbap", "Cơm trộn rau, trứng và tương ớt; bản chay dễ gọi.", null, ["vegan-able", "spicy"]),
      f("Thịt nướng tại bàn", "Tự nướng trên bếp giữa bàn; thường gọi tối thiểu hai phần.", "Nhiều quán yêu cầu gọi tối thiểu hai suất — khó cho khách đi một mình.", ["pork", "beef"]),
      f("Kimchi jjigae", "Canh kimchi với đậu phụ và thịt heo, rất cay.", null, ["spicy", "pork"]),
      f("Tteokbokki", "Bánh gạo sốt ớt ngọt, món ăn đường phố.", null, ["spicy", "veg"]),
      f("Bingsu", "Đá xay với sữa, đậu đỏ và hoa quả.", null, ["veg"]),
    ],
    etiquette: [
      "Nhận và đưa đồ bằng hai tay với người lớn tuổi hơn.",
      "Rót nước hoặc rượu cho người khác trước khi rót cho mình.",
      "Bỏ giày khi vào nhà và một số quán ăn có sàn nâng.",
      "Không có tục tiền tip; nhiều nơi còn từ chối.",
    ],
    scams: [
      "Người mời vào quán ở khu đêm với giá rượu không niêm yết.",
      "Cửa hàng mỹ phẩm ở khu du lịch bán combo bắt buộc, không hoàn được.",
    ],
    laws: [
      "Luật về ma tuý rất nghiêm và áp dụng cả với công dân nước khác.",
      "Chụp ảnh người lạ rồi đăng mạng có thể bị khiếu nại theo luật về chân dung.",
      "Một số thuốc có chứa chất bị kiểm soát — mang theo đơn thuốc dịch sẵn.",
    ],
    dress: "casual", religious: false,
    emergency: { police: "112", fire: "119", ambulance: "119", note: "Có đường dây dịch thuật du lịch 1330 hoạt động liên tục." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 40,
      hospital: "Y tế rất tốt, nhiều bệnh viện lớn có bộ phận bệnh nhân quốc tế.",
      note: "Nước máy uống được. Mùa xuân có bụi mịn theo đợt — người có bệnh hô hấp nên mang khẩu trang.",
    },
    visa: {
      vn: "Cần thị thực; xin trước qua cơ quan đại diện, chuẩn bị giấy tờ chứng minh chuyến đi.",
      asean: "Một số nước được miễn ngắn hạn; các nước còn lại phải xin trước.",
      eu: "Miễn thị thực ngắn hạn, thường kèm đăng ký điện tử trước khi bay.",
      uk: "Miễn thị thực ngắn hạn, thường kèm đăng ký điện tử trước khi bay.",
      us: "Miễn thị thực ngắn hạn, thường kèm đăng ký điện tử trước khi bay.",
      anz: "Miễn thị thực ngắn hạn, thường kèm đăng ký điện tử trước khi bay.",
      other: "Kiểm tra cả thị thực và yêu cầu đăng ký điện tử trước chuyến bay.",
    },
    festivals: [
      { name: "Seollal", from: [1, 20], to: [2, 20], lunar: true, note: "Tết âm lịch; ba ngày nghỉ, nhiều cửa hàng đóng, tàu xe kín." },
      { name: "Chuseok", from: [9, 10], to: [10, 10], lunar: true, note: "Lễ tạ ơn mùa thu; cả nước di chuyển, đặt vé sớm." },
      { name: "Lễ hội đèn hoa sen", from: [4, 20], to: [5, 20], lunar: true, note: "Diễu hành đèn ở trung tâm vào dịp Phật đản." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế cho khách nước ngoài; làm ngay tại cửa hàng với hoá đơn nhỏ, hoặc tại máy ở sân bay.",
      prohibited: ["thịt và sản phẩm thịt tươi", "hàng giả nhãn hiệu"],
      souvenirs: [{ name: "Gia vị gochujang và bột ớt", where: "Siêu thị, rẻ hơn khu du lịch" }, { name: "Đồ gốm onggi và bát sứ", where: "Xưởng ở Insadong" }, { name: "Trà và nhân sâm có nhãn", where: "Hiệu thuốc truyền thống có hoá đơn" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "dai-ly-cn", name: "Đại Lý", country: "Trung Quốc", iso2: "CN",
    lat: 25.69, lon: 100.16, region: "Đông Á", tz: "UTC+8",
    blurb: "Phố cổ của người Bạch kẹp giữa dãy Thương Sơn và hồ Nhĩ Hải, ở độ cao gần 2.000 m.",
    languages: ["Tiếng Trung", "Tiếng Bạch"], english: "limited",
    currency: { code: "CNY", name: "nhân dân tệ" }, cards: "cash-first",
    costs: { street: [1.5, 4], restaurant: [6, 16], transportDay: [1, 5], airportIn: [6, 15], hotelMid: [20, 55] },
    plugs: ["A", "C", "I"], voltage: "220 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Bằng lái quốc tế không có giá trị ở Trung Quốc; muốn tự lái phải xin giấy phép tạm của nước sở tại.",
    climate: {
      high: [16, 17, 20, 23, 25, 25, 25, 25, 24, 21, 18, 16],
      low: [2, 3, 6, 9, 13, 16, 17, 16, 14, 11, 6, 2],
      rain: [0, 0, 0, 1, 2, 3, 4, 4, 3, 2, 0, 0],
    },
    seasons: { best: [3, 4, 5, 9, 10, 11], note: "Tháng 3–5 và 9–11 khô, nắng và mát. Tháng 6–8 mưa nhiều vào chiều tối. Mùa đông ban ngày vẫn dễ chịu nhưng đêm lạnh và phòng thường không có sưởi." },
    arrival: [
      { mode: "Tàu cao tốc từ Côn Minh về ga Đại Lý", minutes: 120, cost: "thấp", note: "Đặt vé trước bằng hộ chiếu; ga cách phố cổ khoảng 12 km." },
      { mode: "Taxi hoặc xe gọi ứng dụng từ ga về phố cổ", minutes: 35, cost: "thấp", note: "Dùng ứng dụng gọi xe để có giá hiện trước; tài xế xếp hàng ở ga hay từ chối bật đồng hồ." },
      { mode: "Bay tới sân bay Đại Lý rồi đi xe buýt", minutes: 40, cost: "rất thấp", note: "Sân bay nhỏ, ít chuyến; phần lớn khách đi tàu từ Côn Minh." },
    ],
    taxiScam: "Tài xế chờ ở ga và bến xe báo giá trọn gói về phố cổ cao gấp đôi, hoặc rủ đi tour một ngày rồi dừng ở cửa hàng ngọc và bạc để ăn hoa hồng. Gọi xe qua ứng dụng, và không nhận tour chào mời tại ga.",
    pass: null,
    transport: [
      { name: "Xe gọi qua ứng dụng", note: "Rẻ và phủ khắp; cần số điện thoại đăng ký được và ví điện tử liên kết thẻ nước ngoài." },
      { name: "Xe buýt số 8 chạy dọc bờ hồ", note: "Nối phố cổ với các làng ven Nhĩ Hải, trả tiền mặt lẻ hoặc quét mã." },
      { name: "Thuê xe đạp hoặc xe máy điện", note: "Đường ven hồ bằng phẳng và có làn riêng; đây là cách đi hợp lý nhất quanh Nhĩ Hải." },
      { name: "Đi bộ trong phố cổ", note: "Phố cổ gọn trong khoảng một ki-lô-mét vuông, không cần xe." },
    ],
    attractions: [
      a("Phố cổ Đại Lý", "street", 150, 0, "chiều", false, null, [0, 0], ["history", "photography", "markets"]),
      a("Tam Tháp chùa Sùng Thánh", "temple", 120, 3, "sáng", false, null, [1.5, 1], ["religious", "history", "photography"]),
      a("Bờ tây hồ Nhĩ Hải", "water", 180, 0, "chiều", false, null, [3, 2], ["nature", "photography"]),
      a("Thương Sơn và đường mòn Ngọc Đới", "trail", 300, 2, "sáng", false, null, [4, -2], ["trekking", "nature", "viewpoint"]),
      a("Làng Hỷ Châu và nhà cổ người Bạch", "street", 150, 1, "sáng", false, null, [18, 8], ["history", "photography"]),
      a("Chợ sáng trong phố cổ", "market", 90, 0, "sáng", false, null, [0.6, 0.4], ["markets", "food"]),
      a("Bảo tàng Đại Lý", "museum", 90, 1, "chiều", true, 1, [1.2, -0.5], ["history"]),
      a("Xưởng nhuộm chàm ở Chu Thành", "workshop", 120, 1, "sáng", true, null, [20, 9], ["markets", "history"]),
    ],
    dishes: [
      f("Nhĩ ty", "Bánh gạo giã, nướng hoặc xào cùng rau và thịt; món ăn sáng quen thuộc.", null, ["vegan-able"]),
      f("Cá hồ Nhĩ Hải nấu chua", "Cá đánh từ hồ, nấu chua cay theo lối người Bạch.", null, []),
      f("Lẩu nấm Vân Nam", "Lẩu nhiều loại nấm rừng theo mùa, ngon nhất vào tháng 7–9.", "Nấm rừng phải nấu đủ lâu mới an toàn; chỉ ăn ở quán quen làm và theo đúng thời gian họ dặn.", ["veg", "vegan-able"]),
      f("Trà tam đạo của người Bạch", "Ba tuần trà đắng, ngọt rồi hậu vị, thường kèm hát múa.", null, ["veg"]),
      f("Mì qua cầu", "Mì nước rất nóng, nguyên liệu sống nhúng tại bàn.", "Nước dùng nóng hơn vẻ ngoài vì có lớp mỡ phủ trên; nhúng xong nên chờ một lát.", ["vegan-able"]),
    ],
    etiquette: [
      "Hỏi trước khi chụp người Bạch mặc trang phục truyền thống; nhiều người chụp ảnh thuê và sẽ thu tiền.",
      "Đi vòng quanh tháp và điện thờ theo chiều kim đồng hồ.",
      "Không cắm đũa dựng đứng trong bát cơm.",
      "Nhận trà hoặc danh thiếp bằng hai tay.",
      "Mặc cả ở chợ là bình thường, nhưng không mặc cả ở quán ăn và cửa hàng đã niêm yết giá.",
    ],
    scams: [
      "Người đứng ở cổng phố cổ mời tour trọn gói một ngày giá rẻ, thực chất dừng nhiều giờ ở cửa hàng ngọc và bạc.",
      "Quán trà mời nếm miễn phí rồi tính tiền từng tuần trà với giá rất cao khi khách đứng dậy.",
      "Cửa hàng bán bạc và ngọc nói là đồ của người Bạch làm thủ công, giá gấp nhiều lần chợ.",
      "Cho thuê trang phục dân tộc để chụp ảnh, báo một giá rồi tính thêm tiền ảnh và tiền trang điểm.",
    ],
    laws: [
      "Khách nước ngoài phải đăng ký tạm trú trong 24 giờ sau khi tới; khách sạn làm thay, nhưng ở nhà thuê hoặc nhà dân thì phải tự ra đồn công an.",
      "Luôn mang theo hộ chiếu; cảnh sát có quyền kiểm tra và nhà ga yêu cầu xuất trình khi mua vé.",
      "Bay flycam cần đăng ký và bị cấm quanh sân bay, cơ quan nhà nước và một số khu đền chùa.",
      "Phần lớn ứng dụng và dịch vụ nước ngoài bị chặn; dùng công cụ vượt tường lửa là vùng xám về pháp lý.",
      "Mua bán ngà voi, vảy tê tê và các sản phẩm từ động vật hoang dã là phạm pháp ở cả hai đầu chuyến bay.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "110", fire: "119", ambulance: "120", note: "Tổng đài hầu như chỉ nói tiếng Trung; nhờ khách sạn hoặc người địa phương gọi hộ sẽ nhanh hơn." },
    health: {
      vaccines: ["viêm gan A", "thương hàn"], malaria: false, altitude: 1900,
      hospital: "Bệnh viện công tại Hạ Quan cách phố cổ khoảng 13 km; phòng khám trong phố cổ chỉ xử lý việc nhẹ.",
      note: "Không uống nước máy, nước đun sôi có sẵn ở mọi nơi lưu trú. Độ cao 1.900 m ít khi gây bệnh độ cao nhưng dễ mệt và mất nước trong ngày đầu. Nắng trên cao gắt hơn cảm giác, cần kem chống nắng kể cả khi trời mát.",
    },
    visa: {
      vn: "Gần như chắc chắn phải xin thị thực trước tại đại sứ quán hoặc lãnh sự quán Trung Quốc. Có một số diện miễn và quá cảnh nhưng thay đổi liên tục, phải hỏi lại cơ quan đại diện trước khi đặt vé.",
      asean: "Một số nước ASEAN có thoả thuận miễn thị thực với Trung Quốc, một số thì không. Diện miễn thay đổi theo từng năm, nên phải kiểm tra theo đúng quốc tịch và thời điểm đi.",
      eu: "Trung Quốc có áp dụng diện miễn thị thực ngắn ngày cho một số nước châu Âu, nhưng danh sách và thời hạn được điều chỉnh nhiều lần. Kiểm tra với cơ quan đại diện trước khi tin vào diện miễn.",
      uk: "Thường phải xin thị thực trước và nộp hồ sơ tại trung tâm tiếp nhận. Các diện quá cảnh miễn thị thực có tồn tại nhưng điều kiện chặt, nên hỏi lại trước khi đi.",
      us: "Thường phải xin thị thực trước, thủ tục mất thời gian và có thể phải phỏng vấn. Nên nộp hồ sơ sớm.",
      anz: "Diện miễn thị thực ngắn ngày có được áp dụng trong một số giai đoạn, nhưng không ổn định. Xác nhận lại với cơ quan đại diện trước khi đặt vé.",
      other: "Phần lớn quốc tịch phải xin thị thực trước khi tới. Chính sách thị thực của Trung Quốc thay đổi thường xuyên nên chỉ nên tin thông tin lấy trực tiếp từ cơ quan đại diện.",
    },
    festivals: [
      { name: "Tết Nguyên đán", from: [1, 20], to: [2, 20], lunar: true, note: "Kỳ nghỉ dài nhất trong năm, tàu xe kín chỗ và giá phòng tăng mạnh; nhiều hàng quán nhỏ đóng cửa." },
      { name: "Hội Tam Nguyệt của người Bạch", from: [4, 1], to: [4, 30], lunar: true, note: "Hội chợ lớn dưới chân Thương Sơn kéo dài nhiều ngày, theo tháng Ba âm lịch nên ngày dương thay đổi từng năm." },
      { name: "Lễ Đuốc", from: [7, 10], to: [8, 10], lunar: true, note: "Đốt đuốc ở các làng người Bạch và người Di; ngày theo âm lịch, thường rơi vào khoảng cuối tháng 7." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách nước ngoài tại sân bay quốc tế khi mua đủ mức quy định ở cửa hàng có đăng ký; phải giữ hoá đơn riêng và hàng còn nguyên.",
      prohibited: ["đồ cổ không có niêm phong xuất khẩu", "sản phẩm từ động vật hoang dã", "ngoại tệ tiền mặt vượt mức khai báo"],
      souvenirs: [{ name: "Vải nhuộm chàm của người Bạch", where: "Xưởng nhuộm ở làng Chu Thành" }, { name: "Trà Phổ Nhĩ ép bánh", where: "Hiệu trà trong phố cổ, nếm trước khi mua" }, { name: "Bạc chạm thủ công", where: "Cửa hàng có hoá đơn, tránh hàng chào ở cổng" }],
      airportBuffer: 150,
    },
  },
  {
    slug: "shangri-la-cn", name: "Shangri-La", country: "Trung Quốc", iso2: "CN",
    lat: 27.82, lon: 99.70, region: "Đông Á", tz: "UTC+8",
    blurb: "Thị trấn người Tạng trên cao nguyên 3.200 m, có tu viện Tùng Tán Lâm và thảo nguyên bao quanh.",
    languages: ["Tiếng Trung", "Tiếng Tạng"], english: "limited",
    currency: { code: "CNY", name: "nhân dân tệ" }, cards: "cash-first",
    costs: { street: [1.5, 4], restaurant: [6, 18], transportDay: [2, 8], airportIn: [4, 12], hotelMid: [20, 60] },
    plugs: ["A", "C", "I"], voltage: "220 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Bằng lái quốc tế không có giá trị ở Trung Quốc. Đường núi quanh co, mùa đông có băng và sương muối; thuê xe kèm tài xế là cách thông thường.",
    climate: {
      high: [7, 9, 12, 16, 19, 21, 21, 21, 19, 16, 12, 8],
      low: [-9, -7, -3, 1, 5, 9, 10, 9, 7, 2, -4, -8],
      rain: [0, 0, 0, 1, 2, 3, 4, 4, 3, 1, 0, 0],
    },
    seasons: { best: [5, 6, 9, 10], note: "Tháng 5–6 thảo nguyên nở hoa, tháng 9–10 trời trong và núi hiện rõ. Tháng 7–8 mưa nhiều, đường núi hay sạt. Tháng 12–3 rất lạnh, đêm xuống dưới 0 °C và một số đường lên núi đóng." },
    arrival: [
      { mode: "Bay tới sân bay Địch Khánh Shangri-La", minutes: 25, cost: "thấp", note: "Sân bay cách phố cổ khoảng 5 km; chuyến bay hay bị hoãn vì thời tiết núi." },
      { mode: "Xe khách từ Lệ Giang hoặc Đại Lý", minutes: 240, cost: "thấp", note: "Đi đường bộ giúp cơ thể lên độ cao từ từ, dễ chịu hơn bay thẳng từ đồng bằng." },
      { mode: "Taxi hoặc xe gọi ứng dụng từ sân bay", minutes: 15, cost: "rất thấp", note: "Quãng ngắn; thống nhất dùng đồng hồ hoặc ứng dụng trước khi lên xe." },
    ],
    taxiScam: "Tài xế ở sân bay và bến xe từ chối bật đồng hồ, báo giá trọn gói cho cả ngày rồi đưa khách qua cửa hàng thuốc đông y và đồ bạc. Đặt xe qua nơi lưu trú hoặc ứng dụng, và thoả thuận rõ lịch trình trước.",
    pass: null,
    transport: [
      { name: "Xe thuê kèm tài xế theo ngày", note: "Cách thông thường để đi Phổ Đạt Thố, Nạp Pha Hải và các làng xa; giá thoả thuận trước cho cả ngày." },
      { name: "Xe buýt số 3 đi tu viện Tùng Tán Lâm", note: "Chạy từ phố cổ, rẻ, nhưng giãn chuyến và nghỉ sớm vào buổi chiều." },
      { name: "Xe gọi qua ứng dụng", note: "Có nhưng ít xe hơn thành phố lớn; ra khỏi thị trấn thì gần như không gọi được." },
      { name: "Đi bộ trong phố cổ Độc Khắc Tông", note: "Phố cổ nhỏ, đi bộ được hết, nhưng ở độ cao này dốc nhẹ cũng làm hụt hơi." },
    ],
    attractions: [
      a("Tu viện Tùng Tán Lâm", "temple", 150, 2, "sáng", false, null, [5, 1], ["religious", "history", "photography"]),
      a("Phố cổ Độc Khắc Tông", "street", 120, 0, "chiều", false, null, [0, 0], ["history", "photography", "markets"]),
      a("Công viên quốc gia Phổ Đạt Thố", "park", 300, 3, "sáng", false, null, [22, 5], ["nature", "trekking", "photography"]),
      a("Thảo nguyên Nạp Pha Hải", "park", 150, 1, "chiều", false, null, [8, -3], ["nature", "photography"]),
      a("Chùa Quy Sơn và bánh xe cầu nguyện lớn", "temple", 60, 0, "chiều", false, null, [0.5, 0.3], ["religious", "viewpoint"]),
      a("Hẻm núi Hổ Khiêu", "trail", 360, 2, "sáng", false, null, [80, -40], ["trekking", "nature", "photography"]),
      a("Làng Nghĩa Lạp và ruộng bậc thang", "street", 180, 0, "sáng", false, null, [30, 8], ["nature", "photography"]),
      a("Bảo tàng dân tộc Tạng Địch Khánh", "museum", 75, 1, "chiều", true, 1, [1.5, 0.8], ["history"]),
    ],
    dishes: [
      f("Trà bơ yak", "Trà pha với bơ yak và muối, mặn chứ không ngọt; uống nóng cả ngày.", null, ["veg"]),
      f("Lẩu thịt yak", "Thịt yak nấu với khoai và rau rừng, món chống lạnh của vùng cao.", null, []),
      f("Tsampa", "Bột lúa mạch rang trộn với trà bơ, nặn thành viên; lương thực cơ bản của người Tạng.", null, ["veg"]),
      f("Nấm tùng nhung", "Nấm matsutake hái ở rừng quanh Shangri-La, chỉ có khoảng tháng 7–9.", "Chỉ mua và ăn ở nơi có kinh nghiệm phân loại nấm rừng.", ["veg", "vegan-able"]),
      f("Sữa chua yak", "Sữa chua đặc và chua gắt, thường ăn kèm đường hoặc mật ong.", "Sữa chua bán ở chợ thường không tiệt trùng; bụng yếu nên bỏ qua.", ["veg"]),
    ],
    etiquette: [
      "Đi vòng quanh tu viện, bảo tháp và bánh xe cầu nguyện theo chiều kim đồng hồ.",
      "Quay bánh xe cầu nguyện bằng tay phải và theo chiều kim đồng hồ.",
      "Bỏ mũ và kính râm khi vào chính điện, và hỏi trước khi chụp ảnh trong đó vì nhiều nơi cấm hẳn.",
      "Không chụp ảnh nhà sư hoặc người đang hành lễ nếu chưa được đồng ý.",
      "Không ngồi chĩa chân về phía bàn thờ hoặc tượng.",
      "Không bàn chuyện chính trị vùng Tạng với người địa phương; chuyện đó có thể gây rắc rối cho họ chứ không phải cho khách.",
    ],
    scams: [
      "Người tự xưng là nhà sư đứng ở khu du lịch xin tiền công đức hoặc tặng dây đeo rồi đòi tiền.",
      "Tour một ngày giá rẻ dừng rất lâu ở cửa hàng thuốc đông y và đồ bạc.",
      "Cho thuê trang phục Tạng để chụp ảnh, báo giá thuê rồi tính thêm tiền ảnh và phụ kiện.",
      "Bán nấm tùng nhung khô và đông trùng hạ thảo nói là hàng rừng tự nhiên với giá gấp nhiều lần chợ.",
    ],
    laws: [
      "Khách nước ngoài phải đăng ký tạm trú trong 24 giờ sau khi tới; ở nhà dân hoặc nhà thuê thì phải tự ra đồn công an.",
      "Luôn mang theo hộ chiếu; cần xuất trình khi mua vé tàu xe và khi qua chốt kiểm tra trên đường núi.",
      "Một số khu giáp biên quanh Vân Nam cần giấy phép riêng; hỏi trước khi đặt chuyến đi xa về phía tây bắc.",
      "Bay flycam bị hạn chế quanh sân bay và nhiều khu tu viện; hỏi trước khi cất cánh.",
      "Phần lớn ứng dụng và dịch vụ nước ngoài bị chặn; dùng công cụ vượt tường lửa là vùng xám về pháp lý.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "110", fire: "119", ambulance: "120", note: "Tổng đài hầu như chỉ nói tiếng Trung. Ở độ cao này ca cấp cứu nặng thường phải chuyển về Lệ Giang hoặc Côn Minh, mất nhiều giờ." },
    health: {
      vaccines: ["viêm gan A", "thương hàn"], malaria: false, altitude: 3160,
      hospital: "Bệnh viện nhân dân Địch Khánh ở ngay thị trấn, có bình oxy và xử lý được bệnh độ cao; ca nặng chuyển về Lệ Giang hoặc Côn Minh.",
      note: "Độ cao 3.200 m đủ để gây bệnh độ cao thật sự. Ngày đầu đi chậm, không uống rượu, không tắm nước quá nóng và không leo cao thêm. Nếu đau đầu kèm buồn nôn hoặc khó thở lúc đang nghỉ thì phải xuống thấp, không chờ xem. Lên bằng đường bộ qua Đại Lý và Lệ Giang dễ chịu hơn bay thẳng. Không uống nước máy, nước đun sôi có sẵn ở nơi lưu trú.",
    },
    visa: {
      vn: "Gần như chắc chắn phải xin thị thực trước tại đại sứ quán hoặc lãnh sự quán Trung Quốc. Có một số diện miễn và quá cảnh nhưng thay đổi liên tục, phải hỏi lại cơ quan đại diện trước khi đặt vé.",
      asean: "Một số nước ASEAN có thoả thuận miễn thị thực với Trung Quốc, một số thì không. Diện miễn thay đổi theo từng năm, nên phải kiểm tra theo đúng quốc tịch và thời điểm đi.",
      eu: "Trung Quốc có áp dụng diện miễn thị thực ngắn ngày cho một số nước châu Âu, nhưng danh sách và thời hạn được điều chỉnh nhiều lần. Kiểm tra với cơ quan đại diện trước khi tin vào diện miễn.",
      uk: "Thường phải xin thị thực trước và nộp hồ sơ tại trung tâm tiếp nhận. Các diện quá cảnh miễn thị thực có tồn tại nhưng điều kiện chặt, nên hỏi lại trước khi đi.",
      us: "Thường phải xin thị thực trước, thủ tục mất thời gian và có thể phải phỏng vấn. Nên nộp hồ sơ sớm.",
      anz: "Diện miễn thị thực ngắn ngày có được áp dụng trong một số giai đoạn, nhưng không ổn định. Xác nhận lại với cơ quan đại diện trước khi đặt vé.",
      other: "Phần lớn quốc tịch phải xin thị thực trước khi tới. Chính sách thị thực của Trung Quốc thay đổi thường xuyên nên chỉ nên tin thông tin lấy trực tiếp từ cơ quan đại diện.",
    },
    festivals: [
      { name: "Tết Tạng Losar", from: [2, 1], to: [3, 15], lunar: true, note: "Tết của người Tạng, tu viện làm lễ lớn và nhiều hàng quán đóng cửa; ngày theo lịch Tạng nên thay đổi từng năm." },
      { name: "Hội đua ngựa Shangri-La", from: [5, 25], to: [6, 10], lunar: false, note: "Vài ngày đua ngựa và hội chợ trên thảo nguyên; phòng trong thị trấn kín sớm." },
      { name: "Lễ Gedong ở Tùng Tán Lâm", from: [12, 20], to: [1, 10], lunar: true, note: "Múa mặt nạ cuối năm theo lịch Tạng; rất lạnh nhưng là dịp xem lễ đầy đủ nhất trong năm." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách nước ngoài tại sân bay quốc tế; sân bay Địch Khánh là sân bay nội địa nên phải làm thủ tục ở điểm bay quốc tế cuối cùng.",
      prohibited: ["đồ cổ không có niêm phong xuất khẩu", "sản phẩm từ động vật hoang dã", "ngoại tệ tiền mặt vượt mức khai báo"],
      souvenirs: [{ name: "Nấm tùng nhung sấy khô", where: "Chợ trong thị trấn, mua loại có bao bì và hoá đơn" }, { name: "Hương và khăn khata của người Tạng", where: "Cửa hàng quanh tu viện Tùng Tán Lâm" }, { name: "Đồ len lông yak", where: "Xưởng dệt trong phố cổ Độc Khắc Tông" }],
      airportBuffer: 120,
    },
  },
  {
    slug: "kathmandu-np", name: "Kathmandu", country: "Nepal", iso2: "NP",
    lat: 27.72, lon: 85.32, region: "Nam Á", tz: "UTC+5:45",
    blurb: "Thành phố trong lòng thung lũng, cửa ngõ đi Himalaya, nhiều đền và bảo tháp còn sinh hoạt.",
    languages: ["Tiếng Nepal"], english: "common",
    currency: { code: "NPR", name: "rupee Nepal" }, cards: "cash-first",
    costs: { street: [1, 3], restaurant: [5, 15], transportDay: [3, 10], airportIn: [5, 12], hotelMid: [20, 55] },
    plugs: ["C", "D", "M"], voltage: "230 V / 50 Hz",
    water: "unsafe", drive: "right", driveNote: "Giao thông rất chen, đường xấu; không nên tự lái.",
    climate: {
      high: [19, 21, 25, 28, 29, 29, 28, 28, 28, 26, 23, 20],
      low: [2, 4, 8, 12, 16, 19, 20, 20, 19, 14, 8, 3],
      rain: [0, 0, 1, 1, 2, 3, 4, 4, 3, 1, 0, 0],
    },
    seasons: { best: [10, 11, 3, 4], note: "Tháng 10–11 trời trong, núi hiện rõ. Tháng 6–9 là mùa mưa, mây che núi. Tháng 12–1 lạnh và nhiều nơi không có sưởi." },
    arrival: [
      { mode: "Taxi giá cố định từ quầy sân bay", minutes: 30, cost: "thấp", note: "Lấy phiếu trong sảnh đến để tránh mặc cả ngoài cổng." },
      { mode: "Xe đưa đón của nơi lưu trú", minutes: 30, cost: "thấp", note: "Nhiều khách sạn đón không mất tiền nếu báo trước." },
    ],
    taxiScam: "Tài xế ngoài cổng không bật đồng hồ và nhận giá gấp ba. Lấy phiếu taxi trong sảnh đến, hoặc để nơi lưu trú đón.",
    pass: null,
    transport: [
      { name: "Taxi thương lượng giá", note: "Thống nhất giá trước khi lên; đồng hồ thường không dùng." },
      { name: "Đi bộ trong khu Thamel và phố cổ", note: "Gần nhau nhưng đường hẹp, nhiều bụi và không có vỉa hè." },
      { name: "Xe gọi qua ứng dụng", note: "Có ứng dụng gọi xe máy và xe hơi, giá rõ hơn taxi dạo." },
    ],
    attractions: [
      a("Bảo tháp Boudhanath", "temple", 90, 1, "chiều", false, null, [5.5, 2], ["religious", "photography"]),
      a("Quảng trường Durbar Patan", "palace", 120, 2, "sáng", false, null, [4.5, -4], ["history", "photography"]),
      a("Đền Pashupatinath", "temple", 105, 2, "sáng", false, null, [4, 1], ["religious", "history"]),
      a("Đồi Swayambhunath", "temple", 90, 1, "sáng", false, null, [-3, 0.5], ["religious", "viewpoint", "trekking"]),
      a("Quảng trường Durbar Bhaktapur", "palace", 180, 2, "sáng", false, null, [13, -1], ["history", "photography", "markets"]),
      a("Bảo tàng Garden of Dreams", "park", 60, 1, "chiều", false, null, [0.6, 0.3], ["nature"]),
      a("Đi bộ ngày lên đồi Nagarkot", "trail", 300, 1, "sáng", false, null, [25, 3], ["trekking", "nature", "photography"]),
      a("Phố sách và xưởng thangka ở Thamel", "workshop", 90, 1, "chiều", true, null, [0.4, 0.5], ["markets", "religious"]),
    ],
    dishes: [
      f("Dal bhat", "Cơm, canh đậu và rau; được tiếp thêm miễn phí ở nhiều quán.", null, ["veg", "vegan-able"]),
      f("Momo", "Bánh hấp nhân thịt hoặc rau, ăn với tương cà chua cay.", null, ["vegan-able"]),
      f("Newari khaja set", "Mâm nhiều món nhỏ của người Newar, có đồ sống.", "Mâm truyền thống có thịt sống ướp — gọi bản đã nấu nếu bụng yếu.", ["raw", "spicy"]),
      f("Sel roti", "Bánh gạo vòng rán, món lễ.", null, ["veg"]),
      f("Trà sữa masala", "Trà nấu với sữa và gia vị, bán khắp nơi.", null, ["veg"]),
    ],
    etiquette: [
      "Bỏ giày trước khi vào đền và nhà ở.",
      "Đi quanh bảo tháp theo chiều kim đồng hồ.",
      "Người không theo Hindu không được vào khu nội đền ở Pashupatinath.",
      "Không chạm vào đồ cúng hoặc người bằng chân.",
      "Chỉ nhận và đưa đồ ăn bằng tay phải.",
    ],
    scams: [
      "Người tự nhận là hướng dẫn viên ở quảng trường rồi đòi phí cao sau khi đã dẫn.",
      "Công ty trekking không có giấy phép, không mua bảo hiểm cho người gùi hàng.",
      "Cửa hàng bán thangka nói là đồ cổ; đồ cổ thật không được phép mang ra khỏi nước.",
    ],
    laws: [
      "Mang đồ cổ và tượng thờ trên trăm năm ra khỏi Nepal bị cấm; cần giấy phép xuất cho đồ chạm khắc.",
      "Trekking ở nhiều vùng cần giấy phép và thẻ quản lý khách; kiểm tra tại chốt.",
      "Giết mổ bò là tội theo luật địa phương.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "100", fire: "101", ambulance: "102", note: "Xe cấp cứu chậm trong phố; nhiều khách dùng bệnh viện tư gần nhất." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại", "bệnh dại nếu đi vùng xa"], malaria: false, altitude: 1400,
      hospital: "Bệnh viện tư quốc tế ở Kathmandu làm việc tốt với khách nước ngoài; vùng núi thì không có gì.",
      note: "Không uống nước máy. Độ cao thung lũng 1.400 m chưa gây bệnh độ cao, nhưng trekking lên trên 2.500 m thì cần lên chậm. Chất lượng không khí trong phố kém vào mùa khô.",
    },
    visa: {
      vn: "Thị thực tại cửa khẩu cho phần lớn quốc tịch, có thu phí; mang ảnh thẻ.",
      asean: "Thị thực tại cửa khẩu, có thu phí.",
      eu: "Thị thực tại cửa khẩu, có thu phí; có thể khai trước trên mạng để đỡ chờ.",
      uk: "Thị thực tại cửa khẩu, có thu phí.",
      us: "Thị thực tại cửa khẩu, có thu phí.",
      anz: "Thị thực tại cửa khẩu, có thu phí.",
      other: "Phần lớn quốc tịch xin được tại cửa khẩu; một số nước phải xin trước.",
    },
    festivals: [
      { name: "Dashain", from: [9, 25], to: [10, 25], lunar: true, note: "Lễ lớn nhất, kéo dài hai tuần; nhiều cửa hàng đóng, xe khách kín chỗ." },
      { name: "Tihar", from: [10, 20], to: [11, 20], lunar: true, note: "Lễ đèn, nhà cửa thắp sáng; ngày theo âm lịch." },
      { name: "Holi", from: [3, 1], to: [3, 31], lunar: true, note: "Ngày ném bột màu; cất máy ảnh và đồ điện tử." },
    ],
    departure: {
      taxRefund: "Không có hoàn thuế cho khách tham quan.",
      prohibited: ["đồ cổ trên trăm năm", "tượng thờ không có giấy phép xuất", "da và xương động vật hoang dã"],
      souvenirs: [{ name: "Khăn pashmina có nhãn thành phần", where: "Cửa hàng ghi rõ tỉ lệ cashmere" }, { name: "Trà Ilam", where: "Hiệu trà có hoá đơn" }, { name: "Tranh thangka mới vẽ", where: "Xưởng cho xem người vẽ" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "jaipur-in", name: "Jaipur", country: "Ấn Độ", iso2: "IN",
    lat: 26.92, lon: 75.79, region: "Nam Á", tz: "UTC+5:30",
    blurb: "Thành phố tường hồng trong sa mạc Rajasthan, cung điện, pháo đài trên đồi và chợ nghề thủ công dày đặc.",
    languages: ["Tiếng Hindi", "Tiếng Rajasthani"], english: "common",
    currency: { code: "INR", name: "rupee" }, cards: "mixed",
    costs: { street: [1, 3], restaurant: [6, 18], transportDay: [5, 15], airportIn: [4, 10], hotelMid: [25, 70] },
    plugs: ["C", "D", "M"], voltage: "230 V / 50 Hz",
    water: "unsafe", drive: "left", driveNote: "Đi bên trái, giao thông rất chen và dùng còi liên tục; nên thuê xe có tài xế.",
    climate: {
      high: [22, 26, 32, 37, 40, 39, 34, 32, 33, 33, 28, 24],
      low: [8, 11, 16, 22, 26, 27, 26, 25, 24, 19, 13, 9],
      rain: [0, 0, 0, 0, 1, 2, 4, 4, 2, 0, 0, 0],
    },
    seasons: { best: [11, 12, 1, 2], note: "Tháng 11–2 mát và khô. Tháng 4–6 nóng tới trên 40 °C. Tháng 7–9 là mùa mưa." },
    arrival: [
      { mode: "Taxi đặt trước hoặc xe gọi qua ứng dụng", minutes: 30, cost: "thấp", note: "Sân bay cách trung tâm khoảng 12 km." },
      { mode: "Xe ba bánh có mái", minutes: 35, cost: "rất thấp", note: "Rẻ nhất, thương lượng giá trước; không có máy lạnh." },
    ],
    taxiScam: "Tài xế ba bánh nhận chở giá rẻ rồi dừng ở loạt cửa hàng ăn hoa hồng, hoặc nói khách sạn bạn đặt đã đóng. Gọi xe qua ứng dụng và từ chối mọi điểm dừng không nằm trong kế hoạch.",
    pass: { name: "Vé gộp các di tích thành phố", note: "Một vé vào nhiều di tích trong hai ngày, rẻ hơn mua lẻ nếu đi từ ba điểm." },
    transport: [
      { name: "Xe gọi qua ứng dụng", note: "Có cả xe hơi và xe ba bánh, giá hiện trước, đỡ phải mặc cả." },
      { name: "Xe ba bánh có mái", note: "Phổ biến nhất trong phố cổ; thống nhất giá trước." },
      { name: "Đi bộ trong phố cổ", note: "Được nhưng rất đông, bụi và ít vỉa hè liền mạch." },
    ],
    attractions: [
      a("Pháo đài Amber trên đồi", "palace", 180, 2, "sáng", false, null, [10, 6], ["history", "photography"]),
      a("Cung điện Thành phố", "palace", 120, 2, "sáng", true, null, [0.6, 0.3], ["history", "photography"]),
      a("Đài quan sát thiên văn Jantar Mantar", "ruin", 75, 1, "sáng", false, null, [0.7, 0.2], ["history", "photography"]),
      a("Hawa Mahal và phố mặt tiền hồng", "palace", 60, 1, "sáng", false, null, [0.5, 0.5], ["photography", "history"]),
      a("Chợ Johari và phố thợ bạc", "market", 120, 0, "chiều", false, 0, [0.4, 0.1], ["markets", "photography"]),
      a("Giếng bậc thang Panna Meena", "ruin", 45, 1, "sáng", false, null, [9.5, 6.5], ["photography", "history"]),
      a("Xưởng in khắc gỗ ở Bagru", "workshop", 180, 2, "sáng", true, 0, [-28, -6], ["markets", "photography"]),
      a("Đền khỉ Galta buổi chiều", "temple", 90, 0, "chiều", false, null, [4.5, 0.8], ["religious", "nature", "photography"]),
    ],
    dishes: [
      f("Dal baati churma", "Bánh bột nướng với canh đậu và món ngọt vỡ, đặc sản Rajasthan.", null, ["veg"]),
      f("Laal maas", "Thịt cừu nấu ớt khô Mathania, rất cay.", null, ["spicy"]),
      f("Pyaaz kachori", "Bánh rán nhân hành, món sáng của phố chợ.", null, ["veg"]),
      f("Ghewar", "Bánh ngọt tổ ong tẩm sữa đặc, món theo mùa.", null, ["veg"]),
      f("Lassi đất nung", "Sữa chua đánh đựng trong bát đất; mát và rất đầy bụng.", "Món sữa làm tại quán — chọn quán đông khách và dùng ngay.", ["veg"]),
    ],
    etiquette: [
      "Bỏ giày và che đầu ở đền; nhiều nơi có chỗ gửi giày.",
      "Chỉ dùng tay phải để ăn và trao đồ.",
      "Xin phép trước khi chụp người, nhất là phụ nữ.",
      "Trang phục kín vai và đầu gối giúp đi lại dễ hơn nhiều cho mọi người.",
    ],
    scams: [
      "Người tự nhận hướng dẫn viên ở cổng pháo đài rồi đòi phí cao.",
      "Tiệm bán đá quý nói là đầu tư sinh lời, bán giá nhiều lần giá trị thật.",
      "Tài xế đưa tới xưởng thủ công có hoa hồng và nói đó là hợp tác xã của nhà nước.",
    ],
    laws: [
      "Nhiều bang có quy định riêng về rượu; mua rượu chỉ ở cửa hàng có giấy phép.",
      "Bay thiết bị không người lái cần đăng ký và giấy phép.",
      "Mang đồ cổ trên trăm năm ra khỏi Ấn Độ bị cấm.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "112", fire: "101", ambulance: "102", note: "Số 112 là đầu mối cấp cứu chung; có đường dây hỗ trợ khách du lịch 1363." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại", "bệnh dại nếu đi vùng xa"], malaria: true, altitude: 430,
      hospital: "Bệnh viện tư lớn ở Jaipur có khoa cấp cứu và nói tiếng Anh.",
      note: "Không uống nước máy, tránh đá ở quán nhỏ. Mang theo thuốc bù nước. Nguy cơ sốt rét thấp nhưng có vào mùa mưa.",
    },
    visa: {
      vn: "Cần thị thực; có e-visa du lịch xin trước trên cổng chính thức.",
      asean: "Cần thị thực; có e-visa du lịch xin trước.",
      eu: "Cần thị thực; có e-visa du lịch xin trước.",
      uk: "Cần thị thực; có e-visa du lịch xin trước.",
      us: "Cần thị thực; có e-visa du lịch xin trước.",
      anz: "Cần thị thực; có e-visa du lịch xin trước.",
      other: "Phần lớn quốc tịch dùng e-visa; nộp trước ngày bay vài ngày để có thời gian xử lý.",
    },
    festivals: [
      { name: "Diwali", from: [10, 15], to: [11, 15], lunar: true, note: "Lễ đèn; phố rực sáng nhưng nhiều cửa hàng đóng và pháo rất ồn." },
      { name: "Holi", from: [3, 1], to: [3, 31], lunar: true, note: "Ném bột màu; bọc kín đồ điện tử, mặc đồ bỏ được." },
      { name: "Teej", from: [8, 1], to: [8, 31], lunar: true, note: "Diễu hành ở phố cổ, giao thông bị chặn nhiều đoạn." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế hàng hoá và dịch vụ cho khách nước ngoài ở một số cửa hàng và cửa khẩu; thủ tục không đồng nhất, hỏi tại cửa hàng.",
      prohibited: ["đồ cổ trên trăm năm", "da và lông động vật hoang dã", "một số loại hạt giống"],
      souvenirs: [{ name: "Vải in khắc gỗ", where: "Xưởng ở Bagru hoặc Sanganer, xem in tại chỗ" }, { name: "Đồ gốm xanh Jaipur", where: "Cửa hàng hợp tác xã, không mua ở tiệm do tài xế dẫn" }, { name: "Chăn quilt bông nhẹ", where: "Chợ Johari" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "istanbul-tr", name: "Istanbul", country: "Thổ Nhĩ Kỳ", iso2: "TR",
    lat: 41.01, lon: 28.98, region: "Tây Á", tz: "UTC+3",
    blurb: "Thành phố hai bờ eo biển, nhà thờ và nhà thờ Hồi giáo cùng một khu, phà là phương tiện đi làm.",
    languages: ["Tiếng Thổ Nhĩ Kỳ"], english: "common",
    currency: { code: "TRY", name: "lira" }, cards: "widely",
    costs: { street: [3, 7], restaurant: [10, 28], transportDay: [2, 5], airportIn: [3, 25], hotelMid: [45, 110] },
    plugs: ["C", "F"], voltage: "230 V / 50 Hz",
    water: "caution", drive: "right", driveNote: "Đi bên phải; phố cổ dốc, hẹp và tắc, không nên tự lái.",
    climate: {
      high: [9, 9, 12, 17, 22, 26, 29, 29, 25, 20, 15, 11],
      low: [3, 3, 5, 9, 13, 18, 20, 21, 17, 13, 9, 5],
      rain: [3, 2, 2, 2, 1, 1, 1, 1, 1, 2, 3, 4],
    },
    seasons: { best: [4, 5, 9, 10], note: "Tháng 4–5 và 9–10 dễ chịu nhất. Tháng 7–8 nóng và rất đông, tháng 12–2 mưa và gió lạnh." },
    arrival: [
      { mode: "Tàu điện ngầm và tàu điện từ sân bay", minutes: 80, cost: "rất thấp", note: "Phải đổi tuyến; cần thẻ giao thông mua ở máy." },
      { mode: "Xe buýt sân bay", minutes: 70, cost: "thấp", note: "Vào vài điểm trung tâm, có khoang hành lý." },
      { mode: "Taxi theo đồng hồ", minutes: 55, cost: "trung bình", note: "Sân bay chính cách trung tâm xa, giá cao hơn nhiều so với tàu." },
    ],
    taxiScam: "Tài xế không bật đồng hồ, đi đường vòng, hoặc đổi tờ tiền của khách rồi nói là tờ nhỏ hơn. Yêu cầu bật đồng hồ, trả bằng thẻ hoặc đếm tiền ra lời.",
    pass: { name: "Thẻ giao thông Istanbul", note: "Một thẻ dùng cho tàu điện ngầm, tàu điện, xe buýt và phà; nên mua ngay vì vé lượt đắt hơn và bất tiện." },
    transport: [
      { name: "Phà qua eo biển", note: "Vừa là phương tiện vừa là cảnh đẹp nhất thành phố; rẻ như xe buýt." },
      { name: "Tàu điện và tàu điện ngầm", note: "Tuyến tàu điện đi qua gần hết di tích ở bờ châu Âu." },
      { name: "Đi bộ", note: "Khu phố cổ đi bộ được nhưng rất dốc; giày đế tốt là cần thiết." },
    ],
    attractions: [
      a("Nhà thờ Hagia Sophia", "temple", 90, 2, "sáng", true, null, [0.3, 0.2], ["history", "religious", "photography"]),
      a("Nhà thờ Hồi giáo Xanh", "temple", 60, 0, "sáng", true, null, [0.4, 0], ["religious", "photography"]),
      a("Cung điện Topkapi", "palace", 180, 2, "sáng", true, 2, [0.7, 0.5], ["history"]),
      a("Chợ Lớn có mái", "market", 120, 0, "trưa", true, 0, [-0.6, 0.3], ["markets", "photography"]),
      a("Bể chứa nước ngầm Basilica", "ruin", 45, 2, "chiều", true, null, [0.3, 0.1], ["history", "photography"]),
      a("Phà đi khu Kadikoy bờ châu Á", "water", 180, 0, "chiều", false, null, [4, -1.5], ["food", "markets", "photography"]),
      a("Chợ gia vị và phố cá", "market", 75, 0, "sáng", true, null, [-0.8, 0.6], ["markets", "food"]),
      a("Bảo tàng Khảo cổ Istanbul", "museum", 120, 2, "chiều", true, 1, [0.6, 0.4], ["history"]),
    ],
    dishes: [
      f("Kebab nướng than", "Thịt xiên hoặc thịt băm nướng, ăn với bánh dẹt và rau.", null, []),
      f("Balik ekmek", "Bánh kẹp cá nướng bán ở bến phà.", null, []),
      f("Meze", "Mâm món nguội để chia; rất nhiều món chay.", null, ["veg", "vegan-able"]),
      f("Simit", "Bánh vòng rắc vừng, bán ở xe đẩy khắp phố.", null, ["veg", "vegan-able"]),
      f("Baklava và trà Thổ", "Bánh ngàn lớp hạt dẻ với trà pha hai tầng ấm.", "Baklava làm từ hạt dẻ cười hoặc hạnh nhân — hỏi rõ nếu dị ứng hạt.", ["veg", "nuts"]),
    ],
    etiquette: [
      "Bỏ giày và che đầu (với phụ nữ) khi vào nhà thờ Hồi giáo; nhiều nơi cho mượn khăn.",
      "Tránh vào nhà thờ Hồi giáo trong giờ cầu nguyện, đặc biệt trưa thứ Sáu.",
      "Mặc cả ở Chợ Lớn là bình thường; ở cửa hàng niêm yết giá thì không.",
      "Nhận lời mời uống trà là lịch sự, nhưng không có nghĩa là phải mua.",
    ],
    scams: [
      "Người đánh giày làm rơi bàn chải trước mặt bạn rồi làm quen và đòi tiền.",
      "Quán rượu mời khách nam vào uống cùng người lạ rồi tính hoá đơn rất lớn.",
      "Người bán thảm nói nhà máy sắp đóng cửa, bán giá đặc biệt cho ngày hôm nay.",
    ],
    laws: [
      "Xúc phạm quốc gia hoặc lãnh đạo là tội theo luật địa phương, kể cả trên mạng.",
      "Mang đồ cổ ra khỏi Thổ Nhĩ Kỳ bị cấm, kể cả mảnh đá và tiền xu nhặt được.",
      "Bay thiết bị không người lái cần giấy phép.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "155", fire: "110", ambulance: "112", note: "Số 112 là đầu mối cấp cứu chung và có tiếng Anh." },
    health: {
      vaccines: ["viêm gan A", "uốn ván nhắc lại"], malaria: false, altitude: 40,
      hospital: "Nhiều bệnh viện tư quốc tế, chất lượng tốt và quen bệnh nhân nước ngoài.",
      note: "Nước máy được xử lý nhưng vị khoáng nặng; phần lớn người địa phương uống nước đóng bình. Istanbul nằm trong vùng động đất — xem lối thoát của nơi lưu trú.",
    },
    visa: {
      vn: "Cần thị thực; nhiều quốc tịch xin được e-visa trên cổng chính thức.",
      asean: "Một số nước được miễn ngắn hạn; các nước còn lại xin e-visa.",
      eu: "Miễn thị thực ngắn hạn cho phần lớn nước châu Âu.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn hoặc e-visa, tuỳ quốc tịch.",
      other: "Kiểm tra cổng e-visa chính thức; chỉ dùng trang của cơ quan nhà nước.",
    },
    festivals: [
      { name: "Ramadan", from: [2, 1], to: [4, 15], lunar: true, note: "Theo lịch Hồi giáo. Nhiều quán đổi giờ, buổi tối rất đông sau giờ ăn." },
      { name: "Eid al-Fitr", from: [3, 1], to: [4, 30], lunar: true, note: "Nghỉ lễ nhiều ngày, giao thông trong nước kín chỗ." },
      { name: "Ngày Cộng hoà 29 tháng 10", from: [10, 28], to: [10, 30], lunar: false, note: "Diễu hành và tàu thuyền trang trí; một số đường bị chặn." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách nước ngoài tại sân bay với hoá đơn đủ điều kiện.",
      prohibited: ["đồ cổ, tiền xu và mảnh khảo cổ", "một số loại khoáng vật", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Trà và gia vị cân", where: "Chợ gia vị, mua theo trọng lượng chứ không mua hộp quà" }, { name: "Đồ đồng và bình pha cà phê", where: "Khu thợ đồng gần Chợ Lớn" }, { name: "Khăn hammam dệt", where: "Cửa hàng ghi rõ cotton nguyên chất" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "dubai-ae", name: "Dubai", country: "Các Tiểu vương quốc Ả Rập", iso2: "AE",
    lat: 25.2, lon: 55.27, region: "Tây Á", tz: "UTC+4",
    blurb: "Thành phố sa mạc rất mới, tàu điện tự động, khu chợ cũ bên dòng nước mặn và mùa hè cực nóng.",
    languages: ["Tiếng Ả Rập"], english: "widely",
    currency: { code: "AED", name: "dirham" }, cards: "widely",
    costs: { street: [4, 9], restaurant: [20, 55], transportDay: [3, 8], airportIn: [8, 20], hotelMid: [80, 200] },
    plugs: ["G", "C"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Đi bên phải; đường rất rộng và nhanh, camera bắn tốc độ dày đặc.",
    climate: {
      high: [24, 25, 28, 33, 38, 39, 41, 41, 38, 35, 30, 26],
      low: [14, 15, 18, 21, 25, 27, 30, 30, 27, 23, 19, 16],
      rain: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    },
    seasons: { best: [11, 12, 1, 2, 3], note: "Tháng 11–3 là mùa đi được. Tháng 6–9 trên 40 °C và rất ẩm ven biển, ngoài trời gần như không chịu nổi." },
    arrival: [
      { mode: "Tàu điện từ sân bay", minutes: 25, cost: "rất thấp", note: "Hai tuyến vào trung tâm; cần thẻ giao thông mua ở máy." },
      { mode: "Taxi theo đồng hồ", minutes: 20, cost: "thấp", note: "Hàng taxi có trật tự, đồng hồ luôn bật, có phụ phí sân bay." },
      { mode: "Xe gọi qua ứng dụng", minutes: 20, cost: "trung bình", note: "Giá biết trước, đắt hơn taxi theo đồng hồ." },
    ],
    taxiScam: "Rất ít; taxi được quản chặt và chạy đồng hồ. Rủi ro thật là xe sang bắt khách ở trước khách sạn với giá gấp nhiều lần.",
    pass: { name: "Thẻ giao thông nạp tiền", note: "Dùng cho tàu điện, xe buýt, tàu điện mặt đất và phà nước; mua ở máy trong nhà ga." },
    transport: [
      { name: "Tàu điện", note: "Hai tuyến dọc trục chính, có máy lạnh; có toa riêng cho phụ nữ và trẻ em." },
      { name: "Taxi", note: "Nhiều và không đắt; cần thiết vì khoảng cách giữa các khu rất xa." },
      { name: "Thuyền abra qua dòng nước mặn", note: "Rẻ nhất thành phố và là cách hay nhất để qua khu chợ cũ." },
    ],
    attractions: [
      a("Khu phố cổ Al Fahidi", "street", 90, 0, "sáng", false, null, [-8, 3], ["history", "photography"]),
      a("Chợ vàng và chợ gia vị Deira", "market", 90, 0, "chiều", false, null, [-8.5, 3.5], ["markets", "photography"]),
      a("Bảo tàng Tương lai", "museum", 120, 3, "chiều", true, null, [0.5, 0.2], ["history", "photography"]),
      a("Đài quan sát trên toà tháp cao", "viewpoint", 90, 3, "chiều", true, null, [0, 0], ["photography"]),
      a("Lặn ống thở và bãi biển Jumeirah", "beach", 180, 0, "sáng", false, null, [-5, -4], ["beaches", "diving"]),
      a("Trại sa mạc và cồn cát buổi chiều", "trail", 300, 3, "chiều", false, null, [45, 20], ["nature", "photography"]),
      a("Nhà thờ Hồi giáo mở cửa cho khách tham quan", "temple", 75, 1, "sáng", true, 5, [-4, -3], ["religious", "history"]),
      a("Vườn hoa theo mùa", "park", 120, 2, "sáng", false, null, [20, 6], ["nature", "photography"]),
    ],
    dishes: [
      f("Shawarma", "Thịt nướng trục quay cuốn bánh mỏng, món ăn nhanh phổ biến.", null, []),
      f("Machboos", "Cơm nấu gia vị với thịt hoặc cá, món truyền thống vùng Vịnh.", null, []),
      f("Luqaimat", "Viên bột rán rưới mật chà là.", null, ["veg"]),
      f("Hummus và bánh dẹt nướng", "Xốt đậu gà với dầu ô liu; ăn chay và ăn thuần chay được.", null, ["veg", "vegan-able"]),
      f("Nước chanh bạc hà", "Thức uống chuẩn cho ngày nóng.", null, ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Mặc kín vai và đầu gối ở nơi công cộng, trung tâm thương mại và khu chợ cũ.",
      "Không ăn, uống hoặc hút thuốc nơi công cộng trong giờ chay tháng Ramadan.",
      "Không chụp ảnh người địa phương, nhất là phụ nữ, mà chưa xin phép.",
      "Thể hiện tình cảm nơi công cộng là không phù hợp.",
    ],
    scams: [
      "Người mời đi tour sa mạc giá rẻ không có bảo hiểm và không có giấy phép.",
      "Cửa hàng bán vàng tính phí gia công rất cao trên giá vàng niêm yết; hỏi rõ phần phí.",
    ],
    laws: [
      "Rượu chỉ được uống ở nơi có giấy phép; say nơi công cộng là vi phạm.",
      "Một số thuốc thông thường, kể cả thuốc giảm đau có kê đơn, bị kiểm soát — mang đơn thuốc và bản dịch.",
      "Thiết bị không người lái cần giấy phép; bay tự do bị xử lý nặng.",
      "Nội dung và ảnh chụp người khác đăng lên mạng mà không xin phép có thể bị khiếu nại.",
    ],
    dress: "strict", religious: true,
    emergency: { police: "999", fire: "997", ambulance: "998", note: "Tổng đài nói tiếng Anh; phản ứng nhanh." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 5,
      hospital: "Hệ thống y tế tư rất tốt nhưng đắt; bảo hiểm là bắt buộc trên thực tế.",
      note: "Nước máy đã khử muối và uống được, nhiều người vẫn dùng nước bình. Say nóng là rủi ro chính từ tháng 5 đến tháng 9.",
    },
    visa: {
      vn: "Cần thị thực; thường xin qua hãng bay, khách sạn hoặc đại lý được chỉ định.",
      asean: "Một số nước được cấp tại cửa khẩu; các nước còn lại phải xin trước.",
      eu: "Miễn thị thực hoặc cấp tại cửa khẩu cho phần lớn nước châu Âu.",
      uk: "Cấp tại cửa khẩu cho hộ chiếu Anh.",
      us: "Cấp tại cửa khẩu.",
      anz: "Cấp tại cửa khẩu.",
      other: "Kiểm tra kỹ: danh sách miễn thị thực khá dài nhưng không bao gồm tất cả.",
    },
    festivals: [
      { name: "Ramadan", from: [2, 1], to: [4, 15], lunar: true, note: "Theo lịch Hồi giáo. Giờ mở cửa thay đổi, không ăn uống nơi công cộng ban ngày." },
      { name: "Eid al-Fitr", from: [3, 1], to: [4, 30], lunar: true, note: "Nghỉ lễ, khách sạn và nhà hàng kín chỗ." },
      { name: "Quốc khánh 2 tháng 12", from: [12, 1], to: [12, 3], lunar: false, note: "Bắn pháo hoa và diễu hành; đường ven biển đông." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách tham quan, làm bằng máy tự động ở sân bay; cần hoá đơn có mã hoàn thuế.",
      prohibited: ["sản phẩm từ động vật hoang dã", "một số loại hạt và thực phẩm chưa qua kiểm dịch", "hàng giả nhãn hiệu"],
      souvenirs: [{ name: "Chà là loại chọn", where: "Cửa hàng chà là chuyên, nếm trước khi mua" }, { name: "Nước hoa trầm và bakhoor", where: "Khu chợ cũ Deira" }, { name: "Khăn và vải dệt", where: "Chợ vải ở Bur Dubai" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "lisbon-pt", name: "Lisboa", country: "Bồ Đào Nha", iso2: "PT",
    lat: 38.72, lon: -9.14, region: "Nam Âu", tz: "UTC+0",
    blurb: "Thủ đô bảy quả đồi bên cửa sông, gạch men trên mặt tiền, tàu điện leo dốc và bờ biển cách nửa giờ.",
    languages: ["Tiếng Bồ Đào Nha"], english: "common",
    currency: { code: "EUR", name: "euro" }, cards: "widely",
    costs: { street: [3, 7], restaurant: [14, 32], transportDay: [3, 8], airportIn: [2, 18], hotelMid: [70, 150] },
    plugs: ["C", "F"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Đi bên phải; phố cổ rất dốc và hẹp, đỗ xe khó — không nên thuê xe nếu chỉ ở trong thành phố.",
    climate: {
      high: [15, 16, 19, 20, 23, 27, 29, 29, 27, 22, 18, 15],
      low: [8, 9, 11, 12, 14, 17, 19, 19, 18, 15, 11, 9],
      rain: [3, 3, 2, 2, 1, 1, 0, 0, 1, 2, 3, 3],
    },
    seasons: { best: [4, 5, 6, 9, 10], note: "Tháng 4–6 và 9–10 dễ chịu và ít đông hơn. Tháng 7–8 nóng và rất đông, tháng 11–2 mưa." },
    arrival: [
      { mode: "Tàu điện ngầm từ sân bay", minutes: 25, cost: "rất thấp", note: "Một tuyến vào trung tâm, đổi một lần; sân bay nằm trong thành phố." },
      { mode: "Taxi theo đồng hồ hoặc xe gọi qua ứng dụng", minutes: 20, cost: "thấp", note: "Gần, nên giá không cao; có phụ phí hành lý với taxi." },
      { mode: "Xe buýt sân bay", minutes: 35, cost: "thấp", note: "Có khoang hành lý, dừng ở vài điểm trung tâm." },
    ],
    taxiScam: "Taxi đi đường vòng và tính phụ phí hành lý không tồn tại. Yêu cầu bật đồng hồ và trả bằng thẻ, hoặc gọi xe qua ứng dụng.",
    pass: { name: "Thẻ nạp tiền giao thông công cộng", note: "Thẻ giấy nạp lại được, dùng cho tàu điện ngầm, tàu điện, xe buýt và thang máy đứng; vé ngày đáng mua nếu đi nhiều chặng." },
    transport: [
      { name: "Tàu điện ngầm", note: "Nhanh và sạch nhưng không lên tới các khu đồi." },
      { name: "Tàu điện leo dốc và thang máy đứng", note: "Vừa là phương tiện vừa là cảnh; tuyến nổi tiếng nhất rất đông và hay bị móc túi." },
      { name: "Tàu ngoại ô ra biển", note: "Nửa giờ là tới bãi biển Cascais hoặc tới Sintra." },
    ],
    attractions: [
      a("Khu Alfama và nhà thờ lớn", "street", 150, 0, "sáng", false, null, [1.2, 0.3], ["history", "photography"]),
      a("Tu viện Jeronimos", "temple", 105, 2, "sáng", true, 1, [-6, -0.5], ["history", "religious"]),
      a("Tháp Belem bên sông", "ruin", 60, 2, "chiều", false, 1, [-6.8, -1], ["history", "photography"]),
      a("Bảo tàng gạch men azulejo", "museum", 90, 1, "chiều", true, 1, [3, 0.8], ["history", "photography"]),
      a("Chợ Ribeira và khu ăn", "market", 90, 0, "trưa", true, null, [0.2, -0.4], ["markets", "food"]),
      a("Cung điện và vườn Sintra", "palace", 300, 2, "sáng", false, null, [-25, 8], ["history", "nature", "photography"]),
      a("Đài quan sát Senhora do Monte", "viewpoint", 45, 0, "chiều", false, null, [1.5, 1.2], ["photography"]),
      a("Quán nhạc fado ở Bairro Alto", "show", 120, 2, "tối", true, null, [-0.3, 0.4], ["nightlife"]),
    ],
    dishes: [
      f("Bacalhau", "Cá tuyết muối chế biến hàng chục kiểu, món quốc gia.", null, []),
      f("Pastel de nata", "Bánh trứng vỏ ngàn lớp, ăn nóng rắc quế.", null, ["veg"]),
      f("Sardinha assada", "Cá mòi nướng than, món của tháng sáu.", null, []),
      f("Caldo verde", "Canh khoai tây với cải xanh và xúc xích.", "Thường có xúc xích heo — hỏi bản không thịt nếu cần.", ["pork"]),
      f("Bifana", "Bánh kẹp thịt heo ướp tỏi, món trưa rẻ.", null, ["pork"]),
    ],
    etiquette: [
      "Chào buổi sáng khi vào quán nhỏ; vào im lặng bị coi là thiếu lịch sự.",
      "Đồ khai vị đặt sẵn trên bàn có tính tiền — nói không nếu không muốn.",
      "Tiền tip không bắt buộc; làm tròn hoá đơn là đủ.",
      "Che vai khi vào nhà thờ còn sinh hoạt.",
    ],
    scams: [
      "Móc túi trên tuyến tàu điện nổi tiếng và ở các bến đông.",
      "Người bán tour đi Sintra ở quảng trường với giá cao hơn tàu rất nhiều.",
      "Quán ở khu trung tâm không đưa thực đơn có giá; hỏi giá trước khi gọi.",
    ],
    laws: [
      "Dùng ma tuý lượng nhỏ được xử lý hành chính thay vì hình sự, nhưng buôn bán vẫn là tội — người bán trên phố thường bán hàng giả.",
      "Uống rượu nơi công cộng bị hạn chế ở một số khu vào ban đêm.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "112", fire: "112", ambulance: "112", note: "Một số 112 cho mọi dịch vụ, có tiếng Anh." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 50,
      hospital: "Y tế công tốt; khách châu Âu dùng thẻ bảo hiểm y tế châu Âu, khách ngoài khối cần bảo hiểm riêng.",
      note: "Nước máy uống được. Dốc đá lát trơn khi mưa — giày đế bám là cần thiết.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước, nộp sớm vì hẹn lịch có thể lâu.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; nhiều quốc tịch phải xin trước.",
    },
    festivals: [
      { name: "Festas de Lisboa", from: [6, 1], to: [6, 30], lunar: false, note: "Cả tháng sáu có tiệc ngoài phố, cao điểm đêm 12 rạng 13; khu Alfama đông kín." },
      { name: "Tuần Thánh", from: [3, 20], to: [4, 20], lunar: true, note: "Rước lễ ở nhà thờ, một số cơ quan đóng; ngày thay đổi theo năm." },
      { name: "Web Summit và hội nghị lớn", from: [11, 1], to: [11, 20], lunar: false, note: "Khách sạn kín và giá tăng mạnh trong tuần diễn ra." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách ngoài EU; làm tại máy ở sân bay, cần hoá đơn đủ mức và hàng chưa dùng.",
      prohibited: ["thịt và sữa khi mang ra khỏi EU tới nhiều nước", "đồ cổ không giấy tờ"],
      souvenirs: [{ name: "Gạch men azulejo mới làm", where: "Xưởng gốm, không mua gạch bóc từ nhà cũ" }, { name: "Cá hộp loại chọn", where: "Cửa hàng cá hộp chuyên, đọc nhãn xuất xứ" }, { name: "Nút bần và đồ từ bần", where: "Cửa hàng thủ công trong Baixa" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "barcelona-es", name: "Barcelona", country: "Tây Ban Nha", iso2: "ES",
    lat: 41.39, lon: 2.17, region: "Nam Âu", tz: "UTC+1",
    blurb: "Thành phố biển với một mạng phố ô vuông, kiến trúc hiện đại đầu thế kỷ hai mươi và bữa ăn muộn.",
    languages: ["Tiếng Catalan", "Tiếng Tây Ban Nha"], english: "common",
    currency: { code: "EUR", name: "euro" }, cards: "widely",
    costs: { street: [4, 9], restaurant: [18, 40], transportDay: [3, 12], airportIn: [3, 40], hotelMid: [90, 190] },
    plugs: ["C", "F"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Đi bên phải; nhiều khu hạn chế xe phát thải cao, phải đăng ký trước nếu lái xe thuê vào trung tâm.",
    climate: {
      high: [14, 15, 17, 19, 22, 26, 29, 29, 26, 22, 17, 15],
      low: [5, 6, 8, 10, 14, 18, 21, 21, 18, 14, 9, 6],
      rain: [2, 2, 2, 2, 2, 1, 1, 1, 2, 3, 3, 2],
    },
    seasons: { best: [4, 5, 6, 9, 10], note: "Tháng 5–6 và 9–10 đẹp nhất. Tháng 7–8 nóng, bãi biển và phố rất chật. Tháng 12–2 mát và yên hơn." },
    arrival: [
      { mode: "Tàu điện ngầm từ sân bay", minutes: 35, cost: "thấp", note: "Có tuyến riêng; cần loại vé khác với vé thường trong thành phố." },
      { mode: "Xe buýt nhanh sân bay", minutes: 35, cost: "thấp", note: "Vào thẳng quảng trường trung tâm, có khoang hành lý." },
      { mode: "Taxi theo đồng hồ", minutes: 25, cost: "trung bình", note: "Có giá tối thiểu từ sân bay và phụ phí hành lý." },
    ],
    taxiScam: "Taxi ở đây chạy đồng hồ và khá đàng hoàng; rủi ro thật là xe không phải taxi mời khách ở sảnh đến. Chỉ lên xe màu đen và vàng ở hàng chờ.",
    pass: { name: "Vé mười lượt dùng chung", note: "Vé mười lượt chia được cho nhiều người và rẻ hơn vé lượt rất nhiều; vé ngày chỉ đáng khi đi trên bốn chặng một ngày." },
    transport: [
      { name: "Tàu điện ngầm", note: "Phủ dày, chạy khuya vào cuối tuần." },
      { name: "Đi bộ", note: "Mạng phố ô vuông dễ đi; khu phố cổ thì chật và nhiều người." },
      { name: "Xe đạp công cộng và đường dành riêng", note: "Có hệ thống xe đạp chia sẻ; một số loại chỉ dành cho người có đăng ký dài hạn." },
    ],
    attractions: [
      a("Nhà thờ Sagrada Familia", "temple", 120, 3, "sáng", true, null, [1.8, 1.2], ["history", "religious", "photography"]),
      a("Công viên Guell", "park", 120, 2, "sáng", false, null, [2.2, 3.4], ["nature", "photography"]),
      a("Khu phố cổ Gothic", "street", 150, 0, "chiều", false, null, [0.3, -0.2], ["history", "photography"]),
      a("Bảo tàng nghệ thuật Catalunya", "museum", 150, 2, "chiều", true, 1, [-1.8, -0.6], ["history"]),
      a("Chợ Boqueria", "market", 60, 0, "sáng", true, 0, [0.1, 0.1], ["markets", "food"]),
      a("Bãi biển Barceloneta", "beach", 150, 0, "chiều", false, null, [1.6, -1.6], ["beaches"]),
      a("Đồi Montjuic và pháo đài", "viewpoint", 150, 1, "chiều", false, null, [-2, -1.4], ["photography", "nature", "history"]),
      a("Khu Gracia và quán tapas buổi tối", "street", 120, 1, "tối", false, null, [1.4, 2.6], ["food", "nightlife"]),
    ],
    dishes: [
      f("Pa amb tomaquet", "Bánh nướng chà cà chua và dầu ô liu, món mở đầu.", null, ["veg", "vegan-able"]),
      f("Paella hải sản", "Cơm chảo nấu nước dùng cá; món trưa, không phải món tối.", "Quán ở phố du lịch bán paella hâm lại — chọn nơi nấu theo mẻ và chờ được.", ["shellfish"]),
      f("Esqueixada", "Nộm cá tuyết muối xé với hành và cà chua.", null, []),
      f("Calcots", "Hành nướng than ăn với xốt hạt, chỉ có đầu năm.", null, ["veg", "nuts"]),
      f("Crema catalana", "Kem trứng mặt đường cháy.", null, ["veg"]),
    ],
    etiquette: [
      "Bữa tối ở đây bắt đầu từ 21 giờ; đặt bàn sớm hơn thì quán còn trống nhưng không khí khác.",
      "Catalan là ngôn ngữ riêng và được coi trọng; một câu chào bằng tiếng Catalan được hoan nghênh.",
      "Không mặc áo tắm hoặc để trần khi rời bãi biển vào phố — có quy định xử phạt.",
      "Che vai khi vào nhà thờ còn sinh hoạt.",
    ],
    scams: [
      "Móc túi ở tàu điện ngầm, khu phố cổ và trên phố đi bộ lớn — đây là rủi ro số một của thành phố.",
      "Trò đoán quân bài hoặc ba chiếc cốc trên phố đi bộ, luôn có đồng phạm.",
      "Người giả hỏi đường hoặc làm đổ đồ lên áo bạn để rút ví.",
    ],
    laws: [
      "Uống rượu trên phố bị cấm và bị phạt ở nhiều khu.",
      "Thuê căn hộ ngắn ngày không có giấy phép là bất hợp pháp; kiểm tra số giấy phép trên tin cho thuê.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "112", fire: "112", ambulance: "112", note: "Một số 112 cho mọi dịch vụ, có tiếng Anh. Có đồn cảnh sát riêng nhận trình báo cho khách tham quan." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 15,
      hospital: "Y tế công tốt; khách châu Âu dùng thẻ bảo hiểm y tế châu Âu, khách ngoài khối cần bảo hiểm riêng.",
      note: "Nước máy uống được nhưng vị khoáng mạnh. Nắng tháng 7–8 gắt, cần che chắn.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước, lịch hẹn có thể lâu.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; nhiều quốc tịch phải xin trước.",
    },
    festivals: [
      { name: "La Merce", from: [9, 20], to: [9, 26], lunar: false, note: "Lễ lớn nhất thành phố: tháp người, diễu hành lửa, nhạc ngoài trời. Khách sạn kín." },
      { name: "Sant Jordi", from: [4, 23], to: [4, 23], lunar: false, note: "Ngày sách và hoa hồng; phố trung tâm thành hội sách ngoài trời." },
      { name: "Tuần Thánh", from: [3, 20], to: [4, 20], lunar: true, note: "Nhiều người đi lại trong nước; ngày thay đổi theo năm." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách ngoài EU, làm tại máy ở sân bay với hoá đơn đủ mức.",
      prohibited: ["thịt và sữa khi mang ra khỏi EU tới nhiều nước", "đồ cổ không giấy tờ"],
      souvenirs: [{ name: "Dầu ô liu và giấm có nhãn vùng", where: "Chợ thực phẩm, không mua ở phố đi bộ" }, { name: "Đồ gốm Catalan", where: "Cửa hàng thủ công ở khu Gracia" }, { name: "Dép cói espadrille", where: "Hiệu làm dép lâu năm trong khu Gothic" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "rome-it", name: "Roma", country: "Ý", iso2: "IT",
    lat: 41.9, lon: 12.5, region: "Nam Âu", tz: "UTC+1",
    blurb: "Thành phố nơi phế tích hai nghìn năm nằm giữa đường phố đang dùng, đi bộ nhiều và ăn rất đúng giờ.",
    languages: ["Tiếng Ý"], english: "common",
    currency: { code: "EUR", name: "euro" }, cards: "widely",
    costs: { street: [4, 9], restaurant: [18, 42], transportDay: [2, 8], airportIn: [6, 55], hotelMid: [90, 200] },
    plugs: ["C", "F", "L"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Trung tâm là khu hạn chế giao thông có camera; lái xe thuê vào đó sẽ bị phạt qua thư nhiều tháng sau.",
    climate: {
      high: [13, 14, 16, 19, 24, 28, 31, 31, 27, 22, 17, 13],
      low: [3, 4, 6, 8, 12, 16, 18, 19, 16, 12, 8, 4],
      rain: [2, 2, 2, 2, 1, 1, 0, 1, 2, 3, 3, 3],
    },
    seasons: { best: [4, 5, 9, 10], note: "Tháng 4–5 và 9–10 là tốt nhất. Tháng 7–8 nóng trên 32 °C và nhiều quán nghỉ hè. Tháng 11–1 mưa nhưng vắng." },
    arrival: [
      { mode: "Tàu nhanh sân bay vào ga trung tâm", minutes: 32, cost: "trung bình", note: "Chạy thẳng, đúng giờ; ga trung tâm nối tiếp cả hai tuyến tàu điện ngầm." },
      { mode: "Tàu thường theo ga địa phương", minutes: 50, cost: "thấp", note: "Rẻ hơn nhưng không vào ga trung tâm, phải đổi tiếp." },
      { mode: "Taxi giá cố định từ sân bay vào trung tâm", minutes: 50, cost: "cao", note: "Có giá trọn gói do thành phố quy định cho chặng sân bay vào trong tường thành — hỏi tài xế xác nhận giá đó." },
    ],
    taxiScam: "Xe mời khách trong sảnh đến không phải taxi và tính gấp nhiều lần, hoặc taxi từ chối giá trọn gói đã quy định. Ra hàng taxi trắng chính thức và nhắc giá cố định cho chặng sân bay.",
    pass: { name: "Vé ngày hoặc vé ba ngày giao thông công cộng", note: "Đáng mua nếu đi từ bốn chặng một ngày; nhiều điểm trong trung tâm đi bộ còn nhanh hơn." },
    transport: [
      { name: "Đi bộ", note: "Cách tốt nhất trong trung tâm; đường đá lát nên cần giày đế dày." },
      { name: "Tàu điện ngầm", note: "Chỉ ba tuyến và không tới nhiều di tích vì nền đất toàn phế tích." },
      { name: "Xe buýt và tàu điện", note: "Phủ chỗ tàu không tới nhưng hay chậm; luôn hợp thức hoá vé khi lên." },
    ],
    attractions: [
      a("Đấu trường Colosseo và Diễn đàn La Mã", "ruin", 210, 3, "sáng", false, null, [1, -0.4], ["history", "photography"]),
      a("Đền Pantheon", "temple", 45, 0, "sáng", true, null, [0.2, 0.3], ["history", "religious"]),
      a("Bảo tàng Vatican và Nhà nguyện Sistine", "museum", 210, 3, "sáng", true, 0, [-2.4, 1.2], ["history", "religious"]),
      a("Vương cung thánh đường Thánh Phêrô", "temple", 90, 0, "sáng", true, null, [-2.2, 0.9], ["religious", "history", "photography"]),
      a("Khu Trastevere buổi tối", "street", 120, 0, "tối", false, null, [-1.2, -0.8], ["food", "nightlife", "photography"]),
      a("Bảo tàng Borghese và công viên", "museum", 150, 2, "chiều", true, 1, [1.4, 2.2], ["history", "nature"]),
      a("Chợ Campo de Fiori buổi sáng", "market", 60, 0, "sáng", false, 0, [-0.2, 0.1], ["markets", "food"]),
      a("Đường Appia cổ bằng xe đạp", "trail", 210, 1, "sáng", false, null, [5.5, -4], ["history", "nature", "trekking"]),
    ],
    dishes: [
      f("Cacio e pepe", "Mì với phô mai cừu và tiêu, chỉ ba nguyên liệu.", null, ["veg"]),
      f("Carbonara", "Mì với trứng, phô mai và thịt má heo; không có kem.", "Xốt làm từ trứng đánh với mì nóng — người cần tránh trứng chưa chín kỹ nên hỏi.", ["pork", "raw"]),
      f("Carciofi alla giudia", "Atisô rán giòn, món của khu phố Do Thái.", null, ["veg", "vegan-able"]),
      f("Pizza al taglio", "Pizza đế mỏng bán theo miếng cân.", null, ["vegan-able"]),
      f("Maritozzo", "Bánh ngọt kẹp kem tươi, món sáng.", null, ["veg"]),
    ],
    etiquette: [
      "Che vai và đầu gối ở mọi nhà thờ; Vương cung thánh đường kiểm tra ở cửa.",
      "Cà phê uống đứng ở quầy rẻ hơn ngồi bàn; giá hai mức là hợp pháp và có niêm yết.",
      "Không gọi cappuccino sau bữa trưa nếu không muốn bị nhìn lạ — chuyện nhỏ nhưng thật.",
      "Không ngồi ăn trên bậc thang di tích; có quy định xử phạt.",
    ],
    scams: [
      "Người bán vòng tay hoặc vé vào di tích không chính thức ở cửa Colosseo.",
      "Móc túi trên tuyến xe buýt đi Vatican và ở ga trung tâm.",
      "Quán quanh di tích có phí phục vụ cao và thực đơn không ghi giá; hỏi trước.",
    ],
    laws: [
      "Trung tâm là khu hạn chế giao thông; lái vào mà không có giấy phép sẽ bị phạt tự động.",
      "Ngồi hoặc ăn uống trên bậc một số công trình di sản bị phạt.",
      "Tắm hoặc lội trong các bồn phun nước lịch sử bị phạt nặng.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "112", fire: "115", ambulance: "118", note: "Số 112 nhận mọi cuộc gọi cấp cứu và có tiếng Anh." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 20,
      hospital: "Y tế công tốt; khách châu Âu dùng thẻ bảo hiểm y tế châu Âu, khách ngoài khối cần bảo hiểm riêng.",
      note: "Nước máy uống được; hàng trăm vòi nước công cộng trong phố có thể hứng. Tháng 7–8 nắng rất gắt.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước, nộp sớm.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; nhiều quốc tịch phải xin trước.",
    },
    festivals: [
      { name: "Tuần Thánh và Phục sinh", from: [3, 20], to: [4, 20], lunar: true, note: "Khu Vatican rất đông, một số tuyến bị chặn; ngày thay đổi theo năm." },
      { name: "Ngày thành lập Roma 21 tháng 4", from: [4, 20], to: [4, 22], lunar: false, note: "Diễu hành phục dựng và một số di tích mở miễn phí." },
      { name: "Ferragosto 15 tháng 8", from: [8, 10], to: [8, 20], lunar: false, note: "Người Roma đi nghỉ, nhiều quán gia đình đóng cả hai tuần." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách ngoài EU; xin mẫu tại cửa hàng và làm ở sân bay trước khi gửi hành lý.",
      prohibited: ["mảnh khảo cổ, tiền xu và đá từ di tích", "thịt và sữa khi mang ra khỏi EU tới nhiều nước"],
      souvenirs: [{ name: "Dầu ô liu có nhãn vùng", where: "Cửa hàng thực phẩm trong khu dân cư" }, { name: "Giấy và đồ viết", where: "Hiệu văn phòng phẩm lâu năm gần Pantheon" }, { name: "Phô mai và thịt nguội hút chân không", where: "Cửa hàng salumeria, hỏi loại được mang qua biên giới" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "paris-fr", name: "Paris", country: "Pháp", iso2: "FR",
    lat: 48.86, lon: 2.35, region: "Tây Âu", tz: "UTC+1",
    blurb: "Thành phố đi bộ theo từng quận, bảo tàng rất lớn, tàu điện ngầm dày và ăn theo khung giờ cố định.",
    languages: ["Tiếng Pháp"], english: "common",
    currency: { code: "EUR", name: "euro" }, cards: "widely",
    costs: { street: [5, 11], restaurant: [22, 50], transportDay: [3, 15], airportIn: [3, 60], hotelMid: [110, 240] },
    plugs: ["C", "E"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Có khu phát thải thấp cần tem dán; đỗ xe rất đắt — không nên thuê xe nếu chỉ ở trong thành phố.",
    climate: {
      high: [7, 8, 12, 16, 20, 23, 25, 25, 21, 16, 11, 8],
      low: [2, 2, 4, 6, 10, 13, 15, 15, 12, 9, 5, 3],
      rain: [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3],
    },
    seasons: { best: [5, 6, 9, 10], note: "Tháng 5–6 và 9–10 dễ chịu nhất. Tháng 7–8 đông và nhiều quán nghỉ; tháng 11–2 ngày rất ngắn và ẩm." },
    arrival: [
      { mode: "Tàu ngoại ô từ sân bay", minutes: 45, cost: "thấp", note: "Rẻ và nhanh nhưng ít chỗ để vali và hay quá tải." },
      { mode: "Xe buýt nhanh sân bay", minutes: 60, cost: "trung bình", note: "Có khoang hành lý, dừng ở vài điểm trung tâm." },
      { mode: "Taxi giá cố định vào trung tâm", minutes: 50, cost: "cao", note: "Có giá trọn gói do thành phố quy định theo bờ bắc hoặc bờ nam sông — biết trước con số đó." },
    ],
    taxiScam: "Người mời xe trong sảnh đến không phải taxi và tính gấp nhiều lần giá trọn gói chính thức. Ra hàng taxi có đèn trên nóc, hỏi giá cố định.",
    pass: { name: "Thẻ nạp tiền hoặc vé ngày vùng trung tâm", note: "Vé lượt giấy đã bỏ dần; mua thẻ nạp hoặc vé trên ứng dụng. Vé ngày đáng mua nếu đi trên bốn chặng." },
    transport: [
      { name: "Tàu điện ngầm", note: "Phủ rất dày, bến cách nhau vài trăm mét; nhiều bến cũ không có thang máy." },
      { name: "Đi bộ", note: "Trung tâm nhỏ hơn người ta tưởng; nhiều quận liền nhau đi bộ được." },
      { name: "Xe đạp công cộng và đường dành riêng", note: "Mạng đường dành riêng đã rộng; xe đạp chia sẻ thuê bằng ứng dụng." },
    ],
    attractions: [
      a("Bảo tàng Louvre", "museum", 240, 2, "sáng", true, 2, [0.4, 0.3], ["history", "photography"]),
      a("Bảo tàng Orsay", "museum", 150, 2, "chiều", true, 1, [0.2, -0.3], ["history"]),
      a("Nhà thờ Đức Bà và đảo giữa sông", "temple", 90, 0, "sáng", false, null, [1.2, -0.2], ["history", "religious", "photography"]),
      a("Đồi Montmartre và nhà thờ trắng", "street", 150, 0, "sáng", false, null, [1.8, 3.4], ["photography", "history"]),
      a("Tháp sắt và công viên Champ de Mars", "viewpoint", 150, 3, "chiều", false, null, [-2.6, 0.2], ["photography"]),
      a("Chợ phố Mouffetard và quán ăn", "market", 90, 0, "sáng", false, 1, [1.4, -1.6], ["markets", "food"]),
      a("Nghĩa trang Pere Lachaise", "park", 120, 0, "chiều", false, null, [4.2, 0.9], ["history", "nature", "photography"]),
      a("Cung điện và vườn Versailles", "palace", 300, 3, "sáng", true, 1, [-17, -3], ["history", "nature"]),
    ],
    dishes: [
      f("Bánh mì baguette và phô mai", "Mua ở lò bánh và cửa hàng phô mai, ăn ở công viên.", null, ["veg"]),
      f("Steak frites", "Thịt bò áp chảo với khoai tây rán; mặc định còn hồng.", null, ["beef"]),
      f("Soupe à l'oignon", "Canh hành nấu lâu phủ phô mai nướng.", "Nước dùng thường là nước thịt bò — hỏi nếu ăn chay.", ["beef"]),
      f("Croissant và pain au chocolat", "Bánh ngàn lớp bơ, ăn trong buổi sáng.", null, ["veg"]),
      f("Falafel khu Marais", "Bánh đậu gà rán cuốn bánh dẹt; hàng xếp hàng dài vào trưa.", null, ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Nói bonjour khi vào cửa hàng và au revoir khi ra; bỏ qua bước này là bất lịch sự rõ rệt.",
      "Không gọi phục vụ bằng cách giơ tay to tiếng; chờ ánh mắt.",
      "Phí phục vụ đã có trong giá; làm tròn một hai euro là đủ.",
      "Che vai khi vào nhà thờ còn sinh hoạt.",
    ],
    scams: [
      "Người buộc vòng tay ở chân đồi Montmartre rồi đòi tiền.",
      "Trò ba chiếc cốc và người xin ký đơn từ thiện quanh tháp sắt.",
      "Móc túi trên tuyến tàu đi sân bay và ở các bến đổi tuyến lớn.",
    ],
    laws: [
      "Che kín mặt hoàn toàn ở nơi công cộng bị cấm theo luật của Pháp.",
      "Khu phát thải thấp yêu cầu tem dán trên xe; xe thuê không có tem sẽ bị phạt.",
      "Hút thuốc bị cấm trong nhà và ở nhiều công viên, sân chơi.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "17", fire: "18", ambulance: "15", note: "Số 112 dùng được cho mọi dịch vụ và có tiếng Anh." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 35,
      hospital: "Y tế công rất tốt; khách châu Âu dùng thẻ bảo hiểm y tế châu Âu, khách ngoài khối cần bảo hiểm riêng.",
      note: "Nước máy uống được. Tháng 7–8 có đợt nóng và nhiều nơi lưu trú cũ không có máy lạnh.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước, lịch hẹn có thể lâu vào mùa cao điểm.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; nhiều quốc tịch phải xin trước.",
    },
    festivals: [
      { name: "Quốc khánh 14 tháng 7", from: [7, 13], to: [7, 15], lunar: false, note: "Diễu hành và pháo hoa; nhiều tuyến tàu và đường bị chặn." },
      { name: "Đêm trắng bảo tàng", from: [5, 10], to: [5, 25], lunar: false, note: "Bảo tàng mở đêm một lần mỗi năm, xếp hàng dài." },
      { name: "Tháng tám nghỉ hè", from: [8, 1], to: [8, 25], lunar: false, note: "Nhiều quán và lò bánh gia đình đóng; xem lịch của nơi mình định tới." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách ngoài EU; xin hoá đơn hoàn thuế tại cửa hàng và quét mã ở sân bay.",
      prohibited: ["thịt và sữa khi mang ra khỏi EU tới nhiều nước", "đồ cổ không giấy tờ"],
      souvenirs: [{ name: "Muối biển và mù tạt", where: "Chợ thực phẩm hoặc siêu thị, không mua ở cửa hàng quà" }, { name: "Dao bếp Pháp", where: "Hiệu dao chuyên, có mài tại chỗ" }, { name: "Sách và tranh in cũ", where: "Quầy sách cũ bên bờ sông" }],
      airportBuffer: 240,
    },
  },
  {
    slug: "amsterdam-nl", name: "Amsterdam", country: "Hà Lan", iso2: "NL",
    lat: 52.37, lon: 4.9, region: "Tây Âu", tz: "UTC+1",
    blurb: "Thành phố kênh hình vòng cung, nhà hẹp cao, xe đạp là phương tiện chính và trời thay đổi liên tục.",
    languages: ["Tiếng Hà Lan"], english: "widely",
    currency: { code: "EUR", name: "euro" }, cards: "widely",
    costs: { street: [5, 10], restaurant: [20, 45], transportDay: [4, 10], airportIn: [5, 45], hotelMid: [120, 250] },
    plugs: ["C", "F"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Đi bên phải; xe đạp có quyền ưu tiên trên thực tế, đỗ xe hơi trong trung tâm cực đắt.",
    climate: {
      high: [6, 7, 10, 14, 18, 21, 22, 22, 19, 14, 10, 7],
      low: [1, 1, 3, 5, 9, 12, 14, 14, 11, 8, 4, 2],
      rain: [3, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3],
    },
    seasons: { best: [4, 5, 6, 9], note: "Tháng 4–5 có hoa và ngày dài; tháng 6 và 9 ôn hoà. Tháng 11–2 ngày rất ngắn, mưa và gió." },
    arrival: [
      { mode: "Tàu từ sân bay vào ga trung tâm", minutes: 17, cost: "rất thấp", note: "Nhanh nhất và rẻ; tàu chạy vài phút một chuyến ngay dưới nhà ga sân bay." },
      { mode: "Xe buýt sân bay", minutes: 30, cost: "thấp", note: "Dừng gần các khách sạn ở khu bảo tàng." },
      { mode: "Taxi theo đồng hồ", minutes: 30, cost: "cao", note: "Đắt hơn tàu rất nhiều và không nhanh hơn." },
    ],
    taxiScam: "Taxi được quản chặt; rủi ro thật là xe không phải taxi mời khách ở cửa và xe đạp cho thuê bị tính phí hỏng hóc. Chụp ảnh xe đạp khi nhận.",
    pass: { name: "Thẻ nạp tiền giao thông hoặc thẻ ngân hàng không tiếp xúc", note: "Thẻ ngân hàng quốc tế quẹt được ở cửa soát tàu và xe điện; không cần mua thẻ riêng nếu thẻ hỗ trợ." },
    transport: [
      { name: "Xe đạp", note: "Cách đi đúng nhất ở đây; thuê theo ngày, nhớ khoá hai lần và không để trong tầm tay." },
      { name: "Xe điện mặt đất", note: "Phủ trung tâm dày, bến cách nhau ngắn." },
      { name: "Đi bộ", note: "Vòng kênh trong cùng đi bộ được hết; chú ý đường xe đạp màu đỏ." },
    ],
    attractions: [
      a("Bảo tàng Quốc gia Rijksmuseum", "museum", 180, 2, "sáng", true, null, [0.8, -1.2], ["history"]),
      a("Bảo tàng Van Gogh", "museum", 120, 2, "chiều", true, null, [0.9, -1.4], ["history"]),
      a("Nhà bảo tàng Anne Frank", "museum", 90, 2, "sáng", true, null, [-0.4, 0.4], ["history"]),
      a("Vòng kênh và khu Jordaan", "street", 120, 0, "chiều", false, null, [-0.6, 0.6], ["photography", "history"]),
      a("Chợ hoa và chợ Albert Cuyp", "market", 90, 0, "sáng", false, 0, [0.4, -0.8], ["markets", "food"]),
      a("Vườn thực vật Hortus", "park", 90, 1, "chiều", true, null, [1.4, 0.1], ["nature"]),
      a("Công viên Vondelpark bằng xe đạp", "park", 90, 0, "sáng", false, null, [0.2, -2], ["nature", "photography"]),
      a("Vườn hoa tulip ngoại thành", "park", 300, 2, "sáng", false, null, [-35, -12], ["nature", "photography"]),
    ],
    dishes: [
      f("Haring muối", "Cá trích muối ăn với hành và dưa, bán ở xe đẩy.", "Cá muối không qua nấu — người mang thai nên bỏ qua.", ["raw"]),
      f("Stamppot", "Khoai tây nghiền với rau và xúc xích, món mùa lạnh.", null, ["pork"]),
      f("Bitterballen", "Viên thịt băm bọc bột rán, món ăn kèm bia.", null, ["beef"]),
      f("Stroopwafel", "Bánh quế kẹp mật, nên mua loại mới ép ở chợ.", null, ["veg"]),
      f("Bánh táo kiểu Hà Lan", "Bánh dày ăn với kem tươi.", null, ["veg"]),
    ],
    etiquette: [
      "Không đi bộ trên đường xe đạp màu đỏ; người đi xe đạp sẽ không nhường.",
      "Người Hà Lan nói rất thẳng; đó không phải thô.",
      "Không chụp ảnh người làm việc ở khu đèn đỏ — có quy định và sẽ bị nhắc.",
      "Tiền tip không bắt buộc; làm tròn hoá đơn là đủ.",
    ],
    scams: [
      "Người bán chất kích thích trên phố bán hàng giả hoặc có chất lạ.",
      "Quầy đổi tiền ở phố trung tâm lấy phí rất cao; dùng máy rút tiền của ngân hàng.",
      "Xe đạp thuê bị tính phí hỏng hóc có sẵn; chụp ảnh trước khi nhận.",
    ],
    laws: [
      "Hút cần chỉ được trong quán có giấy phép; một số khu trung tâm đã cấm hút ngoài phố.",
      "Khu phát thải thấp hạn chế xe diesel cũ vào trung tâm.",
      "Chở người trên khung xe đạp và đi xe đạp không đèn vào đêm bị phạt.",
    ],
    dress: "casual", religious: false,
    emergency: { police: "112", fire: "112", ambulance: "112", note: "Một số 112 cho mọi dịch vụ, tiếng Anh thành thạo." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 0,
      hospital: "Y tế tốt; cần hẹn qua phòng khám tuyến đầu trừ trường hợp cấp cứu.",
      note: "Nước máy uống được. Thành phố nằm dưới mực nước biển, trời đổi nhanh — luôn mang áo chắn gió.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; nhiều quốc tịch phải xin trước.",
    },
    festivals: [
      { name: "Ngày của Vua 27 tháng 4", from: [4, 26], to: [4, 28], lunar: false, note: "Cả thành phố ra đường mặc màu cam, chợ trời khắp nơi; khách sạn kín và giá rất cao." },
      { name: "Mùa hoa tulip", from: [3, 20], to: [5, 10], lunar: false, note: "Vườn hoa ngoại thành mở theo mùa; thời điểm nở thay đổi theo năm." },
      { name: "Lễ hội ánh sáng mùa đông", from: [11, 25], to: [1, 20], lunar: false, note: "Tác phẩm đèn dọc kênh, đi thuyền xem được." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách ngoài EU; làm tại sân bay với hoá đơn đủ mức.",
      prohibited: ["củ hoa không có giấy chứng nhận khi mang tới nhiều nước", "thịt và sữa khi mang ra khỏi EU"],
      souvenirs: [{ name: "Củ hoa tulip có giấy kiểm dịch", where: "Cửa hàng ghi rõ được phép xuất sang nước bạn" }, { name: "Phô mai cắt theo khối", where: "Hiệu phô mai, hỏi loại chịu được đường dài" }, { name: "Gốm men xanh", where: "Cửa hàng có ghi xưởng sản xuất" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "prague-cz", name: "Praha", country: "Cộng hoà Séc", iso2: "CZ",
    lat: 50.08, lon: 14.44, region: "Trung Âu", tz: "UTC+1",
    blurb: "Phố cổ gần như nguyên vẹn trên hai bờ sông, đồi lâu đài, bia rẻ và mùa đông dài.",
    languages: ["Tiếng Séc"], english: "common",
    currency: { code: "CZK", name: "koruna" }, cards: "widely",
    costs: { street: [3, 7], restaurant: [12, 30], transportDay: [2, 6], airportIn: [2, 25], hotelMid: [60, 130] },
    plugs: ["C", "E"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Đi bên phải; trung tâm nhiều phố đi bộ và đá lát, đỗ xe theo khu có giấy phép.",
    climate: {
      high: [2, 4, 9, 15, 20, 23, 25, 25, 20, 14, 7, 3],
      low: [-3, -2, 1, 4, 9, 12, 14, 14, 10, 6, 2, -1],
      rain: [1, 1, 1, 2, 2, 3, 3, 3, 2, 2, 2, 1],
    },
    seasons: { best: [5, 6, 9], note: "Tháng 5–6 và tháng 9 là tốt nhất. Tháng 7–8 đông kín, tháng 12 có chợ Giáng sinh nhưng rất lạnh và nhiều người." },
    arrival: [
      { mode: "Xe buýt rồi tàu điện ngầm", minutes: 45, cost: "rất thấp", note: "Mua một vé gồm cả hai chặng ở máy; cần vé riêng cho vali lớn ở một số tuyến." },
      { mode: "Xe buýt nhanh sân bay", minutes: 35, cost: "thấp", note: "Vào thẳng ga tàu chính, có khoang hành lý." },
      { mode: "Taxi đặt trước", minutes: 30, cost: "trung bình", note: "Đặt qua ứng dụng hoặc quầy chính thức để biết giá trước." },
    ],
    taxiScam: "Taxi dạo quanh phố cổ là một trong những nơi tính giá sai nhiều nhất châu Âu. Luôn gọi xe qua ứng dụng hoặc đặt ở quầy, đừng bắt xe trên phố.",
    pass: { name: "Vé ngày hoặc vé ba ngày giao thông", note: "Rất đáng mua: một vé dùng cho tàu điện ngầm, xe điện, xe buýt và tàu leo dốc." },
    transport: [
      { name: "Xe điện mặt đất", note: "Tuyến 22 đi qua gần hết di tích; cũng là tuyến bị móc túi nhiều nhất." },
      { name: "Tàu điện ngầm", note: "Ba tuyến, nhanh, thang cuốn rất dài và nhanh." },
      { name: "Đi bộ", note: "Phố cổ và khu lâu đài đi bộ được, nhưng dốc và đá lát." },
    ],
    attractions: [
      a("Lâu đài Praha và nhà thờ lớn", "palace", 180, 2, "sáng", false, null, [-1.2, 0.9], ["history", "religious", "photography"]),
      a("Cầu Charles lúc sáng sớm", "street", 45, 0, "sáng", false, null, [-0.4, 0.3], ["photography", "history"]),
      a("Quảng trường Phố cổ và đồng hồ thiên văn", "street", 75, 0, "sáng", false, null, [0.2, 0.2], ["history", "photography"]),
      a("Khu phố Do Thái và nghĩa trang cổ", "museum", 150, 2, "sáng", true, 6, [0.1, 0.5], ["history", "religious"]),
      a("Đồi Petrin và đài quan sát", "viewpoint", 120, 1, "chiều", false, null, [-1.1, -0.4], ["photography", "nature"]),
      a("Bảo tàng nghệ thuật trang trí", "museum", 105, 1, "chiều", true, 1, [0.1, 0.4], ["history"]),
      a("Chợ nông sản Naplavka bên sông", "market", 75, 0, "sáng", false, null, [0.4, -1.4], ["markets", "food"]),
      a("Quán bia hầm và nhà bia buổi tối", "street", 120, 1, "tối", true, null, [0.5, -0.3], ["nightlife", "food"]),
    ],
    dishes: [
      f("Svickova", "Thịt bò hầm xốt rau củ với bánh hấp và nam việt quất.", null, ["beef"]),
      f("Gulas với bánh hấp", "Thịt hầm đậm ăn với bánh bột hấp cắt khoanh.", null, ["beef"]),
      f("Bramborak", "Bánh khoai tây rán tỏi, bán ở chợ.", null, ["veg"]),
      f("Trdelnik", "Bánh ống nướng rắc đường — món bán cho khách, không phải món cổ truyền Séc.", "Đây là món bán cho khách tham quan, không phải đặc sản lâu đời; cứ ăn nhưng biết vậy.", ["veg"]),
      f("Bia tươi nhà nấu", "Bia nhạt lên men chậm, rót theo ba kiểu bọt khác nhau.", null, ["veg"]),
    ],
    etiquette: [
      "Gõ vào bàn hoặc nói chúc trước khi uống ngụm bia đầu.",
      "Nhìn vào mắt người cùng bàn khi cạn ly.",
      "Giữ yên lặng trong nhà thờ còn sinh hoạt và trong nghĩa trang cổ.",
      "Luôn hợp thức hoá vé khi lên xe điện; kiểm soát viên không mặc đồng phục và phạt tại chỗ.",
    ],
    scams: [
      "Quầy đổi tiền ở phố cổ niêm yết tỉ giá cho số tiền rất lớn; nhiều quầy lấy phí tới hai mươi phần trăm.",
      "Taxi dạo quanh quảng trường tính gấp nhiều lần.",
      "Quán có thực đơn hai bản, bản cho khách nước ngoài giá khác; hỏi giá trước.",
      "Móc túi trên tuyến xe điện 22 và ở cầu Charles.",
    ],
    laws: [
      "Nồng độ cồn khi lái xe ở Séc là bằng không tuyệt đối.",
      "Uống rượu ngoài phố bị cấm ở một số khu trung tâm.",
      "Vé giao thông phải hợp thức hoá trước khi lên; vé chưa đóng dấu bị coi là không có vé.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "158", fire: "150", ambulance: "155", note: "Số 112 nhận mọi cuộc gọi và có tiếng Anh." },
    health: {
      vaccines: ["uốn ván nhắc lại", "viêm não do bọ chét nếu đi rừng"], malaria: false, altitude: 200,
      hospital: "Y tế tốt; có bệnh viện có bộ phận cho bệnh nhân nước ngoài.",
      note: "Nước máy uống được. Bọ chét mang bệnh có ở rừng vào mùa ấm — kiểm tra người sau khi đi rừng.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; nhiều quốc tịch phải xin trước.",
    },
    festivals: [
      { name: "Chợ Giáng sinh", from: [11, 28], to: [1, 6], lunar: false, note: "Quảng trường chính thành chợ; đông và lạnh, phòng giá cao." },
      { name: "Phục sinh", from: [3, 20], to: [4, 20], lunar: true, note: "Chợ Phục sinh ở quảng trường; ngày thay đổi theo năm." },
      { name: "Lễ hội nhạc cổ điển mùa xuân", from: [5, 12], to: [6, 3], lunar: false, note: "Buổi hoà nhạc bán vé từ nhiều tháng trước." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách ngoài EU; xin mẫu tại cửa hàng và làm ở sân bay.",
      prohibited: ["thịt và sữa khi mang ra khỏi EU tới nhiều nước", "đồ cổ không giấy tờ"],
      souvenirs: [{ name: "Thuỷ tinh và pha lê có nhãn xưởng", where: "Cửa hàng ghi rõ nơi thổi thuỷ tinh" }, { name: "Bút chì và đồ gỗ", where: "Hiệu văn phòng phẩm lâu năm" }, { name: "Hoa bia và bia đóng chai", where: "Cửa hàng bia chuyên, hỏi loại chịu được đi xa" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "reykjavik-is", name: "Reykjavik", country: "Iceland", iso2: "IS",
    lat: 64.15, lon: -21.94, region: "Bắc Âu", tz: "UTC+0",
    blurb: "Thủ đô nhỏ nhất Bắc Âu, bàn đạp đi suối nước nóng, thác và sông băng; thời tiết đổi trong một giờ.",
    languages: ["Tiếng Iceland"], english: "widely",
    currency: { code: "ISK", name: "krona" }, cards: "widely",
    costs: { street: [12, 20], restaurant: [30, 60], transportDay: [6, 12], airportIn: [25, 60], hotelMid: [150, 280] },
    plugs: ["C", "F"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "right", driveNote: "Thuê xe là cách đi đúng ngoài thành phố; gió ngang có thể làm bật cửa xe và bảo hiểm thường không bồi thường khoản đó.",
    climate: {
      high: [3, 3, 4, 6, 10, 12, 14, 13, 11, 7, 4, 3],
      low: [-2, -2, -1, 1, 4, 7, 9, 8, 6, 2, -1, -2],
      rain: [3, 3, 3, 2, 2, 2, 2, 2, 3, 3, 3, 3],
    },
    seasons: { best: [6, 7, 8, 9], note: "Tháng 6–8 ngày gần như không tắt nắng và đường cao nguyên mở. Tháng 9–3 có cơ hội thấy cực quang nhưng đường có thể đóng và ngày rất ngắn." },
    arrival: [
      { mode: "Xe buýt sân bay vào thành phố", minutes: 50, cost: "trung bình", note: "Tuyến chính nối sân bay với bến xe trung tâm; đặt trước có chỗ chắc chắn." },
      { mode: "Xe thuê nhận tại sân bay", minutes: 45, cost: "cao", note: "Hợp lý nếu đi vòng đảo; đọc kỹ điều khoản về gió, sỏi và tro." },
      { mode: "Taxi", minutes: 45, cost: "rất cao", note: "Rất đắt cho chặng này; hầu như không ai dùng." },
    ],
    taxiScam: "Gần như không có gian lận; rủi ro thật là hợp đồng thuê xe có khoản loại trừ về hỏng do gió, sỏi bắn và lội nước. Đọc trước khi ký.",
    pass: null,
    transport: [
      { name: "Đi bộ trong trung tâm", note: "Trung tâm rất nhỏ, đi bộ hết trong một buổi." },
      { name: "Xe buýt thành phố", note: "Đủ cho thành phố nhưng không đi tới điểm thiên nhiên." },
      { name: "Xe thuê hoặc tour theo ngày", note: "Cách duy nhất tới thác, suối nước nóng và sông băng." },
    ],
    attractions: [
      a("Nhà thờ Hallgrims và tháp quan sát", "temple", 60, 1, "sáng", true, null, [0.3, 0.2], ["photography", "religious"]),
      a("Bảo tàng Quốc gia Iceland", "museum", 120, 2, "chiều", true, 1, [0.8, -0.4], ["history"]),
      a("Bể tắm nước nóng địa nhiệt trong thành phố", "water", 120, 1, "chiều", true, null, [2.5, 1], ["nature"]),
      a("Vòng tròn vàng: thác, mạch phun và khe nứt lục địa", "trail", 420, 1, "sáng", false, null, [60, 20], ["nature", "photography", "trekking"]),
      a("Bờ nam: thác lớn và bãi cát đen", "trail", 480, 1, "sáng", false, null, [120, -20], ["nature", "photography"]),
      a("Ngắm cá voi từ cảng cũ", "water", 180, 3, "sáng", false, null, [0.5, 0.6], ["nature", "photography"]),
      a("Đi bộ lên sông băng có hướng dẫn", "trail", 420, 3, "sáng", false, null, [150, -25], ["trekking", "nature"]),
      a("Phố Laugavegur và xưởng thủ công", "street", 90, 0, "chiều", false, null, [0.2, 0.1], ["markets", "photography"]),
    ],
    dishes: [
      f("Plokkfiskur", "Cá hấp trộn khoai tây, ăn với bánh mì lúa mạch đen.", null, []),
      f("Súp thịt cừu", "Canh cừu với rau củ, món mùa lạnh.", null, []),
      f("Bánh mì lúa mạch nướng trong lòng đất", "Bánh ngọt sẫm hấp bằng hơi địa nhiệt.", null, ["veg"]),
      f("Xúc xích Iceland", "Xúc xích pha thịt cừu, ăn ở xe đẩy với hành phi.", null, []),
      f("Skyr", "Sản phẩm sữa lên men đặc, ăn sáng với quả mọng.", null, ["veg"]),
    ],
    etiquette: [
      "Phải tắm trần và rửa sạch trước khi vào bể nước nóng công cộng; đây là quy định bắt buộc.",
      "Không đi ra ngoài đường mòn trên lớp thảm rêu — rêu mất hàng chục năm để hồi phục.",
      "Không dựng lều hay đỗ xe qua đêm ngoài nơi được phép.",
      "Tiền tip không có trong tập quán.",
    ],
    scams: [
      "Rất ít gian lận. Rủi ro thật là tour giá rẻ không có bảo hiểm cho hoạt động trên sông băng.",
      "Hợp đồng thuê xe bán thêm bảo hiểm trùng lặp với bảo hiểm thẻ tín dụng; hỏi rõ phạm vi.",
    ],
    laws: [
      "Lái xe ngoài đường có đánh dấu là tội và bị phạt rất nặng, kể cả trên cát và rêu.",
      "Đường cao nguyên chữ F chỉ dành cho xe hai cầu; đi xe thường vào đó làm mất hiệu lực bảo hiểm.",
      "Thiết bị không người lái bị cấm ở nhiều khu bảo tồn.",
    ],
    dress: "casual", religious: false,
    emergency: { police: "112", fire: "112", ambulance: "112", note: "Số 112 cho mọi dịch vụ; có ứng dụng báo vị trí dùng khi đi vùng hoang." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 40,
      hospital: "Y tế tốt nhưng chỉ tập trung ở thủ đô; vùng xa rất xa bệnh viện.",
      note: "Nước máy là nước suối, uống được và rất ngon; nước nóng có mùi lưu huỳnh. Rủi ro chính là thời tiết và đường — xem dự báo gió mỗi sáng.",
    },
    visa: {
      vn: "Cần thị thực Schengen; xin trước.",
      asean: "Phần lớn cần thị thực Schengen; Singapore và một số nước được miễn.",
      eu: "Không cần thị thực.",
      uk: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      us: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      anz: "Miễn thị thực ngắn hạn; sẽ cần đăng ký điện tử khi hệ thống của EU áp dụng.",
      other: "Kiểm tra danh sách Schengen; Iceland nằm trong khối Schengen.",
    },
    festivals: [
      { name: "Đêm trắng tháng sáu", from: [6, 15], to: [6, 25], lunar: false, note: "Ngày dài gần như không tắt; mang bịt mắt khi ngủ." },
      { name: "Đêm văn hoá Reykjavik", from: [8, 15], to: [8, 25], lunar: false, note: "Một ngày sự kiện khắp thành phố, phòng kín." },
      { name: "Mùa cực quang", from: [9, 15], to: [3, 31], lunar: false, note: "Chỉ thấy khi trời quang và có hoạt động từ; không ai bảo đảm được." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế cho khách ngoài EU với hoá đơn đủ mức; làm tại sân bay.",
      prohibited: ["đá, rêu và cát lấy từ khu bảo tồn", "thịt tươi khi mang vào nhiều nước"],
      souvenirs: [{ name: "Áo len lopapeysa dệt tay", where: "Hiệp hội thợ dệt, có nhãn người làm" }, { name: "Muối biển thu bằng địa nhiệt", where: "Cửa hàng thực phẩm trong trung tâm" }, { name: "Sách và bản đồ địa chất", where: "Hiệu sách ở phố chính" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "new-york-us", name: "New York", country: "Hoa Kỳ", iso2: "US",
    lat: 40.71, lon: -74.01, region: "Bắc Mỹ", tz: "UTC-5",
    blurb: "Thành phố đi bộ theo khối phố, tàu điện ngầm chạy suốt đêm, mùa đông lạnh và mùa hè ẩm.",
    languages: ["Tiếng Anh"], english: "widely",
    currency: { code: "USD", name: "đô-la Mỹ" }, cards: "widely",
    costs: { street: [8, 16], restaurant: [30, 70], transportDay: [3, 10], airportIn: [11, 80], hotelMid: [180, 380] },
    plugs: ["A", "B"], voltage: "120 V / 60 Hz",
    water: "safe", drive: "right", driveNote: "Không nên thuê xe trong thành phố: đỗ xe cực đắt, nhiều cầu có phí và tắc liên tục.",
    climate: {
      high: [4, 6, 11, 17, 22, 27, 29, 29, 25, 18, 12, 7],
      low: [-3, -2, 2, 7, 13, 18, 21, 20, 17, 10, 5, 0],
      rain: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    },
    seasons: { best: [5, 6, 9, 10], note: "Tháng 5–6 và 9–10 dễ chịu nhất. Tháng 7–8 nóng ẩm nặng; tháng 1–2 lạnh dưới 0 °C và có bão tuyết." },
    arrival: [
      { mode: "Tàu nối sân bay rồi tàu điện ngầm", minutes: 70, cost: "thấp", note: "Rẻ nhất; cần thêm vé riêng cho đoạn tàu nối sân bay." },
      { mode: "Xe gọi qua ứng dụng", minutes: 55, cost: "cao", note: "Giá tăng mạnh vào giờ cao điểm và khi trời xấu." },
      { mode: "Taxi vàng giá cố định từ một sân bay", minutes: 55, cost: "cao", note: "Một trong các sân bay có giá trọn gói vào Manhattan, cộng phí cầu đường và tiền tip." },
    ],
    taxiScam: "Người mời xe trong sảnh đến không có giấy phép và tính rất cao. Chỉ ra hàng taxi chính thức hoặc dùng ứng dụng, và biết rằng taxi vàng luôn chạy đồng hồ.",
    pass: { name: "Quẹt thẻ ngân hàng không tiếp xúc ở cửa soát", note: "Quẹt cùng một thẻ cả tuần thì hệ thống tự dừng thu khi đã đạt mức vé tuần; không cần mua vé tuần riêng." },
    transport: [
      { name: "Tàu điện ngầm", note: "Chạy suốt đêm, phủ dày; cuối tuần hay đổi tuyến do sửa chữa — xem bảng ở cửa." },
      { name: "Đi bộ", note: "Khối phố Manhattan khoảng 80 m theo chiều ngắn; hai mươi khối là một dặm." },
      { name: "Phà và xe buýt", note: "Phà sang Staten Island không mất tiền và nhìn thấy tượng; xe buýt chậm nhưng tốt cho người đi lại khó." },
    ],
    attractions: [
      a("Bảo tàng Nghệ thuật Metropolitan", "museum", 210, 2, "sáng", true, null, [1.2, 7.5], ["history", "photography"]),
      a("Công viên Trung tâm đi bộ", "park", 150, 0, "sáng", false, null, [0.8, 6.5], ["nature", "photography"]),
      a("Đi bộ qua cầu Brooklyn", "street", 90, 0, "chiều", false, null, [1.4, -1.2], ["photography"]),
      a("Bảo tàng Nghệ thuật Hiện đại", "museum", 150, 3, "chiều", true, null, [0.2, 4.6], ["history"]),
      a("Chợ Chelsea và đường sắt trên cao thành công viên", "market", 120, 0, "trưa", false, null, [-0.6, 2.2], ["markets", "food", "photography"]),
      a("Phà ra đảo di trú và tượng Tự do", "water", 240, 2, "sáng", false, null, [0.4, -2.6], ["history", "photography"]),
      a("Khu Harlem và nhà thờ có nhạc phúc âm", "street", 120, 0, "sáng", false, 1, [1, 11], ["history", "religious"]),
      a("Khu đêm nhạc jazz ở Greenwich Village", "show", 150, 3, "tối", true, null, [-0.2, 1.6], ["nightlife"]),
    ],
    dishes: [
      f("Pizza bán theo miếng", "Đế mỏng gập đôi ăn đứng; mỗi khu có quán riêng.", null, ["veg"]),
      f("Bánh kẹp thịt bò muối ở tiệm deli", "Bánh mì lúa mạch với thịt bò muối cắt dày.", null, ["beef"]),
      f("Bagel với phô mai kem và cá hồi", "Bánh vòng luộc rồi nướng, món sáng chuẩn.", null, ["raw"]),
      f("Món Dominica và Puerto Rico ở khu bắc", "Cơm, đậu và thịt kho, phần rất lớn.", null, ["pork"]),
      f("Xe đẩy halal cơm gà", "Cơm gà xốt trắng, món đêm phổ biến.", null, []),
    ],
    etiquette: [
      "Đứng bên phải thang cuốn, đi bên trái; không dừng giữa lối người đi.",
      "Tiền tip là phần thu nhập thật: khoảng 18–20 phần trăm ở nhà hàng có phục vụ bàn.",
      "Không chụp ảnh trong tàu điện ngầm sát mặt người khác.",
      "Hàng chờ là nghiêm túc; chen lên là xung đột ngay.",
    ],
    scams: [
      "Người mặc đồ hoá trang ở quảng trường trung tâm đòi tiền sau khi chụp ảnh.",
      "Người phát đĩa nhạc miễn phí rồi đòi tiền.",
      "Vé tour xe buýt bán trên phố với giá cao hơn giá niêm yết.",
    ],
    laws: [
      "Uống rượu nơi công cộng bị cấm; giấy tờ tuổi được kiểm tra chặt tới trên ba mươi tuổi.",
      "Mỗi bang có luật riêng; quy định về cần sa ở New York khác bang kế bên.",
      "Nhảy qua cửa soát vé tàu là vi phạm bị xử lý.",
    ],
    dress: "casual", religious: false,
    emergency: { police: "911", fire: "911", ambulance: "911", note: "Xe cấp cứu rất đắt nếu không có bảo hiểm — một chuyến có thể lên tới hàng nghìn đô-la." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 10,
      hospital: "Y tế chất lượng cao nhưng chi phí rất cao; bảo hiểm du lịch có mức bồi thường lớn là bắt buộc trên thực tế.",
      note: "Nước máy uống được và ngon. Tháng 7–8 ẩm nặng, tháng 1–2 có bão tuyết làm hoãn chuyến bay.",
    },
    visa: {
      vn: "Cần thị thực B1/B2; phải phỏng vấn, lịch hẹn có thể rất lâu — nộp trước nhiều tháng.",
      asean: "Phần lớn cần thị thực và phỏng vấn; Singapore và Brunei dùng chương trình miễn thị thực có đăng ký trước.",
      eu: "Dùng chương trình miễn thị thực với đăng ký điện tử trước chuyến bay.",
      uk: "Dùng chương trình miễn thị thực với đăng ký điện tử trước chuyến bay.",
      us: "Công dân Hoa Kỳ không cần thị thực; người Canada có quy định riêng.",
      anz: "Dùng chương trình miễn thị thực với đăng ký điện tử trước chuyến bay.",
      other: "Kiểm tra xem quốc tịch của bạn có trong chương trình miễn thị thực; nếu không thì phải xin thị thực và phỏng vấn.",
    },
    festivals: [
      { name: "Lễ Tạ ơn", from: [11, 22], to: [11, 29], lunar: false, note: "Thứ Năm tuần thứ tư tháng mười một; diễu hành lớn, nhiều cửa hàng đóng, sân bay rất đông." },
      { name: "Mùa Giáng sinh và năm mới", from: [12, 1], to: [1, 2], lunar: false, note: "Trung tâm đông kín, giá phòng cao nhất năm." },
      { name: "Marathon thành phố", from: [11, 1], to: [11, 8], lunar: false, note: "Nhiều tuyến đường và cầu bị chặn trong một ngày Chủ nhật đầu tháng mười một." },
    ],
    departure: {
      taxRefund: "Hoa Kỳ không có cơ chế hoàn thuế bán hàng cho khách tham quan ở New York.",
      prohibited: ["thực phẩm tươi, thịt và hạt giống khi mang về nhiều nước", "hàng giả nhãn hiệu"],
      souvenirs: [{ name: "Sách và tranh in từ bảo tàng", where: "Hiệu sách của bảo tàng" }, { name: "Cà phê rang địa phương", where: "Quán rang xay ở Brooklyn" }, { name: "Đồ thể thao chính hãng", where: "Cửa hàng chính thức, không mua trên phố" }],
      airportBuffer: 240,
    },
  },
  {
    slug: "mexico-city-mx", name: "Mexico City", country: "Mexico", iso2: "MX",
    lat: 19.43, lon: -99.13, region: "Bắc Mỹ", tz: "UTC-6",
    blurb: "Thủ đô trên cao nguyên 2.240 m, xây trên một thành phố Aztec, bảo tàng rất mạnh và ăn đường phố cả ngày.",
    languages: ["Tiếng Tây Ban Nha"], english: "limited",
    currency: { code: "MXN", name: "peso" }, cards: "mixed",
    costs: { street: [2, 6], restaurant: [12, 35], transportDay: [1, 4], airportIn: [3, 20], hotelMid: [55, 130] },
    plugs: ["A", "B"], voltage: "127 V / 60 Hz",
    water: "unsafe", drive: "right", driveNote: "Đi bên phải; có quy định hạn chế xe theo biển số vào một số ngày, áp dụng cả xe thuê.",
    climate: {
      high: [22, 24, 26, 27, 27, 25, 24, 24, 23, 23, 22, 21],
      low: [7, 8, 10, 12, 13, 13, 13, 13, 13, 11, 9, 7],
      rain: [0, 0, 1, 1, 2, 4, 4, 4, 4, 2, 1, 0],
    },
    seasons: { best: [3, 4, 10, 11], note: "Tháng 11–4 là mùa khô. Tháng 6–9 mưa gần như mỗi chiều, thường tạnh trước tối." },
    arrival: [
      { mode: "Taxi có giấy phép từ quầy trong sân bay", minutes: 40, cost: "thấp", note: "Trả trước tại quầy theo khu; đây là cách an toàn nhất." },
      { mode: "Xe gọi qua ứng dụng", minutes: 40, cost: "thấp", note: "Điểm đón riêng; giá biết trước." },
      { mode: "Tàu điện ngầm", minutes: 45, cost: "rất thấp", note: "Rất rẻ nhưng không phù hợp với vali lớn và giờ cao điểm." },
    ],
    taxiScam: "Taxi bắt trên phố là rủi ro thật ở đây, kể cả chuyện bị chở tới máy rút tiền. Chỉ dùng taxi đặt qua quầy, qua khách sạn hoặc ứng dụng.",
    pass: { name: "Thẻ giao thông tích hợp", note: "Một thẻ dùng cho tàu điện ngầm, xe buýt nhanh và xe điện; mua ở máy trong nhà ga, rất rẻ." },
    transport: [
      { name: "Tàu điện ngầm", note: "Rẻ nhất và nhanh, mỗi tuyến có biểu tượng riêng; có toa dành riêng cho phụ nữ vào giờ cao điểm." },
      { name: "Xe buýt nhanh có làn riêng", note: "Phủ các trục lớn; dùng cùng thẻ với tàu." },
      { name: "Đi bộ trong các khu trung tâm", note: "Khu lịch sử, Roma và Condesa đi bộ rất tốt; để ý vỉa hè gồ ghề." },
    ],
    attractions: [
      a("Bảo tàng Nhân học Quốc gia", "museum", 210, 1, "sáng", true, 1, [5.5, 2], ["history"]),
      a("Trung tâm lịch sử và đền Aztec lộ thiên", "ruin", 150, 1, "sáng", false, 1, [0.4, 0.2], ["history", "photography"]),
      a("Kim tự tháp Teotihuacan", "ruin", 300, 1, "sáng", false, null, [45, 25], ["history", "photography", "trekking"]),
      a("Nhà bảo tàng của nữ hoạ sĩ ở Coyoacan", "museum", 90, 2, "chiều", true, 1, [7, -7], ["history"]),
      a("Kênh và thuyền hoa Xochimilco", "water", 240, 2, "sáng", false, null, [18, -16], ["nature", "photography"]),
      a("Chợ Merced và chợ gia vị", "market", 120, 0, "sáng", true, null, [1.2, -0.2], ["markets", "food"]),
      a("Công viên Chapultepec và lâu đài", "park", 180, 1, "sáng", false, 1, [4.8, 1.4], ["nature", "history"]),
      a("Quán mezcal và nhạc sống ở Roma", "street", 120, 1, "tối", true, null, [2.6, -1], ["nightlife", "food"]),
    ],
    dishes: [
      f("Tacos al pastor", "Thịt heo ướp ớt nướng trục quay với dứa.", null, ["pork"]),
      f("Tlacoyo", "Bánh ngô dày nhân đậu, bán ở chợ sáng.", null, ["veg", "vegan-able"]),
      f("Mole", "Xốt nhiều chục nguyên liệu có ớt khô và sô-cô-la.", "Nhiều loại mole có hạt và sô-cô-la — hỏi nếu dị ứng hạt.", ["nuts"]),
      f("Pozole", "Canh ngô nổ với thịt, ăn với rau sống bày riêng.", null, ["pork"]),
      f("Nước hoa quả tươi agua fresca", "Nước quả pha loãng bán ở quán ăn.", "Hỏi có pha nước lọc không; nước máy ở đây không uống được.", ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Chào buenos días khi vào cửa hàng và quán.",
      "Hỏi giá trước khi gọi ở hàng ăn không niêm yết.",
      "Tiền tip khoảng mười phần trăm ở nhà hàng có phục vụ bàn.",
      "Không chụp ảnh trong nhà thờ đang có lễ.",
    ],
    scams: [
      "Taxi bắt trên phố chở tới máy rút tiền; chỉ dùng xe đặt trước.",
      "Máy rút tiền ngoài phố bị gắn thiết bị đọc thẻ; dùng máy trong sảnh ngân hàng.",
      "Người mặc giả cảnh sát đòi kiểm tra ví; yêu cầu tới đồn thay vì đưa ví.",
    ],
    laws: [
      "Uống rượu nơi công cộng bị cấm và bị xử lý tại chỗ.",
      "Hạn chế xe theo biển số áp dụng cho xe thuê; hỏi công ty cho thuê về ngày bị hạn chế.",
      "Thiết bị không người lái bị cấm ở nhiều khu di tích.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "911", fire: "911", ambulance: "911", note: "Số 911 dùng toàn quốc; có tổng đài du lịch nói tiếng Anh ở thành phố." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại"], malaria: false, altitude: 2240,
      hospital: "Bệnh viện tư tốt ở các khu trung tâm; cần bảo hiểm vì bệnh viện tư yêu cầu bảo đảm chi trả.",
      note: "Không uống nước máy. Độ cao 2.240 m làm nhiều người mệt và khó ngủ hai ngày đầu — đi chậm, uống nhiều nước, bớt rượu. Thành phố nằm trong vùng động đất.",
    },
    visa: {
      vn: "Cần thị thực; tuy nhiên người đã có thị thực Hoa Kỳ còn hiệu lực thường được miễn — kiểm tra điều kiện hiện hành.",
      asean: "Phần lớn cần thị thực; miễn nếu có thị thực Hoa Kỳ còn hiệu lực theo quy định hiện hành.",
      eu: "Miễn thị thực ngắn hạn.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Kiểm tra cả danh sách miễn thị thực và điều kiện miễn khi có thị thực nước thứ ba.",
    },
    festivals: [
      { name: "Ngày của người đã mất", from: [10, 31], to: [11, 2], lunar: false, note: "Bàn thờ và diễu hành khắp thành phố; phòng kín và giá cao, đặt từ sớm." },
      { name: "Tuần Thánh", from: [3, 20], to: [4, 20], lunar: true, note: "Người dân đi lại trong nước nhiều; ngày thay đổi theo năm." },
      { name: "Ngày Độc lập 16 tháng 9", from: [9, 15], to: [9, 17], lunar: false, note: "Lễ lớn ở quảng trường trung tâm, nhiều đường bị chặn." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế cho khách nước ngoài tại một số sân bay với hoá đơn của cửa hàng tham gia; mức áp dụng hẹp.",
      prohibited: ["đồ cổ và vật khảo cổ", "sản phẩm từ loài xương rồng và động vật được bảo vệ", "thực phẩm tươi khi mang về nhiều nước"],
      souvenirs: [{ name: "Ca cao và ớt khô", where: "Chợ gia vị, mua theo trọng lượng" }, { name: "Đồ gốm barro và thuỷ tinh thổi", where: "Cửa hàng thủ công có ghi xưởng" }, { name: "Bạc có dấu kiểm định", where: "Cửa hàng ghi độ bạc 925 và có hoá đơn" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "cusco-pe", name: "Cusco", country: "Peru", iso2: "PE",
    lat: -13.53, lon: -71.97, region: "Nam Mỹ", tz: "UTC-5",
    blurb: "Thủ đô cũ của người Inca ở độ cao 3.400 m, tường đá Inca dưới nhà thuộc địa, cửa ngõ đi thung lũng thiêng.",
    languages: ["Tiếng Tây Ban Nha", "Tiếng Quechua"], english: "common",
    currency: { code: "PEN", name: "sol" }, cards: "mixed",
    costs: { street: [2, 5], restaurant: [10, 30], transportDay: [1, 8], airportIn: [3, 10], hotelMid: [40, 100] },
    plugs: ["A", "B", "C"], voltage: "220 V / 60 Hz",
    water: "unsafe", drive: "right", driveNote: "Đường núi quanh co và dốc; nên thuê xe có tài xế quen đường.",
    climate: {
      high: [19, 19, 20, 21, 21, 20, 20, 21, 21, 22, 22, 21],
      low: [7, 7, 7, 5, 3, 1, 0, 2, 5, 6, 7, 7],
      rain: [4, 4, 3, 2, 1, 0, 0, 0, 1, 2, 3, 4],
    },
    seasons: { best: [5, 6, 7, 8, 9], note: "Tháng 5–9 là mùa khô, ngày nắng và đêm gần 0 °C. Tháng 1–3 mưa nhiều, đường mòn Inca đóng vào tháng 2." },
    arrival: [
      { mode: "Taxi có giấy phép từ quầy sân bay", minutes: 20, cost: "thấp", note: "Sân bay nằm trong thành phố; trả trước ở quầy." },
      { mode: "Xe đưa đón của nơi lưu trú", minutes: 20, cost: "thấp", note: "Đáng đặt vì ngày đầu ở độ cao này rất mệt." },
    ],
    taxiScam: "Tài xế ngoài cổng sân bay nhận giá cao gấp ba, hoặc dừng thêm điểm bán tour. Lấy xe ở quầy trong sảnh hoặc để nơi lưu trú đón.",
    pass: { name: "Vé du lịch gộp Cusco", note: "Vé gộp nhiều điểm trong thành phố và thung lũng, có loại một phần và loại trọn; chọn theo số điểm thật sự sẽ đi." },
    transport: [
      { name: "Đi bộ trong trung tâm", note: "Trung tâm nhỏ nhưng rất dốc; ở độ cao này mỗi con dốc mệt hơn bình thường." },
      { name: "Taxi trong thành phố", note: "Rẻ và nhiều; thống nhất giá trước khi lên." },
      { name: "Xe khách và tàu đi thung lũng thiêng", note: "Tàu tới chân Machu Picchu phải đặt trước, nhất là mùa khô." },
    ],
    attractions: [
      a("Quảng trường Armas và nhà thờ lớn", "temple", 105, 1, "sáng", true, null, [0, 0], ["history", "religious", "photography"]),
      a("Đền Qorikancha và tường đá Inca", "ruin", 90, 1, "sáng", true, null, [0.4, -0.3], ["history"]),
      a("Pháo đài Sacsayhuaman trên đồi", "ruin", 120, 2, "chiều", false, null, [2, 1.8], ["history", "photography", "trekking"]),
      a("Chợ San Pedro", "market", 75, 0, "sáng", true, null, [-0.6, -0.2], ["markets", "food"]),
      a("Ruộng bậc thang và làng Thung lũng Thiêng", "ruin", 360, 2, "sáng", false, null, [35, 12], ["history", "nature", "photography"]),
      a("Machu Picchu bằng tàu và xe buýt", "ruin", 600, 3, "sáng", false, null, [75, 20], ["history", "trekking", "photography"]),
      a("Bảo tàng nghệ thuật tiền Columbia", "museum", 90, 2, "chiều", true, null, [0.2, 0.3], ["history"]),
      a("Hồ nước và đầm phá trên núi", "trail", 420, 2, "sáng", false, null, [60, -25], ["trekking", "nature", "photography"]),
    ],
    dishes: [
      f("Lomo saltado", "Thịt bò xào hành, cà chua và khoai tây rán.", null, ["beef"]),
      f("Ceviche", "Cá ướp nước chanh với hành đỏ và ngô.", "Cá không qua nấu — ở vùng núi nên chọn quán uy tín, hoặc bỏ qua nếu bụng yếu.", ["raw"]),
      f("Causa limeña", "Khoai tây nghiền vàng xếp lớp với nhân, ăn nguội.", null, ["vegan-able"]),
      f("Chicha morada", "Nước ngô tím nấu với quế và dứa.", null, ["veg", "vegan-able"]),
      f("Trà lá coca", "Trà hãm lá coca, người địa phương dùng để đỡ mệt vì độ cao.", "Hợp pháp ở Peru nhưng mang lá ra khỏi nước là vi phạm ở phần lớn quốc gia.", ["veg"]),
    ],
    etiquette: [
      "Xin phép và trả tiền khi chụp ảnh người mặc trang phục truyền thống dắt lạc đà không bướu.",
      "Mặc cả ở chợ vừa phải; người bán là thợ dệt thật.",
      "Bỏ mũ khi vào nhà thờ.",
      "Không leo lên tường đá Inca hoặc dịch chuyển đá ở di tích.",
    ],
    scams: [
      "Đại lý tour không có giấy phép bán vé Machu Picchu không dùng được; chỉ mua qua cổng chính thức hoặc đơn vị có giấy phép.",
      "Người dẫn khách tới tiệm bạc và tiệm vải lấy hoa hồng.",
      "Quầy đổi tiền trả tiền giả; kiểm tra hình chìm trên tờ tiền.",
    ],
    laws: [
      "Mang vật khảo cổ và đồ cổ ra khỏi Peru bị cấm.",
      "Vào Machu Picchu phải có vé theo khung giờ và theo lộ trình; không được đổi lộ trình tại chỗ.",
      "Lá coca hợp pháp trong nước nhưng không được mang qua biên giới.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "105", fire: "116", ambulance: "106", note: "Có cảnh sát du lịch ở trung tâm; phòng khám tư có bình ô-xy cho khách bị bệnh độ cao." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại", "sốt vàng nếu đi rừng Amazon"], malaria: false, altitude: 3400,
      hospital: "Phòng khám tư phục vụ khách tham quan, có điều trị bệnh độ cao; ca nặng chuyển về Lima.",
      note: "Độ cao 3.400 m là rủi ro lớn nhất: dành ngày đầu nghỉ, không uống rượu, uống nhiều nước, và hỏi bác sĩ về thuốc phòng bệnh độ cao trước khi đi. Không uống nước máy.",
    },
    visa: {
      vn: "Cần thị thực; xin trước tại cơ quan đại diện.",
      asean: "Một số nước được miễn ngắn hạn; các nước còn lại phải xin trước.",
      eu: "Miễn thị thực ngắn hạn.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Kiểm tra danh sách miễn thị thực; khá rộng nhưng không bao gồm tất cả.",
    },
    festivals: [
      { name: "Inti Raymi 24 tháng 6", from: [6, 20], to: [6, 26], lunar: false, note: "Lễ mặt trời của người Inca phục dựng; cả thành phố kín phòng, đặt từ nhiều tháng." },
      { name: "Tuần Thánh", from: [3, 20], to: [4, 20], lunar: true, note: "Rước lễ lớn ở quảng trường; ngày thay đổi theo năm." },
      { name: "Đường mòn Inca đóng tháng hai", from: [2, 1], to: [2, 28], lunar: false, note: "Đường mòn chính đóng cả tháng để bảo trì; các lộ trình thay thế vẫn mở." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế cho khách nước ngoài tại sân bay quốc tế với hoá đơn đủ điều kiện; thủ tục hẹp và ít dùng.",
      prohibited: ["vật khảo cổ và đồ cổ", "lá coca", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Vải dệt tay alpaca", where: "Hợp tác xã dệt có ghi tên làng" }, { name: "Cà phê và ca cao vùng cao", where: "Quán rang xay trong trung tâm" }, { name: "Đồ bạc có dấu kiểm định", where: "Cửa hàng có hoá đơn và ghi độ bạc" }],
      airportBuffer: 150,
    },
  },
  {
    slug: "rio-de-janeiro-br", name: "Rio de Janeiro", country: "Brazil", iso2: "BR",
    lat: -22.91, lon: -43.17, region: "Nam Mỹ", tz: "UTC-3",
    blurb: "Thành phố kẹp giữa núi đá và biển, bãi cát dài trong lòng phố, rừng nhiệt đới ngay trên đầu.",
    languages: ["Tiếng Bồ Đào Nha"], english: "limited",
    currency: { code: "BRL", name: "real" }, cards: "widely",
    costs: { street: [3, 7], restaurant: [14, 35], transportDay: [2, 6], airportIn: [5, 25], hotelMid: [60, 150] },
    plugs: ["C", "N"], voltage: "127 V hoặc 220 V / 60 Hz",
    water: "caution", drive: "right", driveNote: "Đi bên phải; đèn đỏ ban đêm nhiều người không dừng vì lý do an ninh, đường hầm hay tắc.",
    climate: {
      high: [30, 31, 30, 28, 27, 26, 25, 26, 26, 27, 28, 29],
      low: [23, 24, 24, 22, 21, 19, 19, 19, 20, 21, 22, 23],
      rain: [3, 3, 3, 2, 2, 1, 1, 1, 2, 2, 3, 4],
    },
    seasons: { best: [5, 6, 7, 8, 9], note: "Tháng 5–9 mát hơn, ít mưa và ít ẩm. Tháng 12–3 nóng trên 35 °C với mưa rào và rất đông vào dịp lễ." },
    arrival: [
      { mode: "Xe buýt nhanh sân bay", minutes: 60, cost: "thấp", note: "Có tuyến nối sân bay quốc tế với khu bãi biển, có khoang hành lý." },
      { mode: "Xe gọi qua ứng dụng", minutes: 50, cost: "trung bình", note: "Giá biết trước; điểm đón riêng ngoài nhà ga." },
      { mode: "Taxi theo đồng hồ", minutes: 50, cost: "trung bình", note: "Hàng taxi chính thức trong sảnh; yêu cầu bật đồng hồ." },
    ],
    taxiScam: "Xe mời khách trong sảnh đến tính giá rất cao, hoặc tài xế nói đồng hồ hỏng. Dùng ứng dụng hoặc hàng taxi chính thức.",
    pass: { name: "Thẻ giao thông nạp tiền", note: "Dùng cho tàu điện ngầm và xe buýt nhanh; tàu điện ngầm là cách an toàn nhất để đi dọc bãi biển." },
    transport: [
      { name: "Tàu điện ngầm", note: "Hai tuyến nối trung tâm với các bãi biển lớn; sạch và an toàn." },
      { name: "Xe gọi qua ứng dụng", note: "Phổ biến và rẻ; nên dùng vào buổi tối thay vì đi bộ." },
      { name: "Đi bộ dọc bờ biển", note: "Ban ngày rất tốt; mang ít đồ và không mang đồ giá trị." },
    ],
    attractions: [
      a("Tượng trên đỉnh Corcovado", "viewpoint", 180, 3, "sáng", false, null, [5, 2], ["photography", "religious", "nature"]),
      a("Núi Bánh Đường bằng cáp treo", "viewpoint", 150, 3, "chiều", false, null, [3.5, -1.2], ["photography", "nature"]),
      a("Bãi Copacabana và Ipanema", "beach", 180, 0, "sáng", false, null, [0, -0.5], ["beaches", "photography"]),
      a("Rừng quốc gia Tijuca đi bộ", "trail", 300, 1, "sáng", false, null, [8, 4], ["trekking", "nature"]),
      a("Vườn thực vật Rio", "park", 120, 1, "sáng", false, null, [3, 1], ["nature", "photography"]),
      a("Khu Santa Teresa và xe điện leo đồi", "street", 150, 1, "chiều", false, null, [2.4, 1.6], ["history", "photography"]),
      a("Bảo tàng Ngày mai ở cảng cũ", "museum", 120, 2, "chiều", true, 1, [4.2, 2.4], ["history", "photography"]),
      a("Xưởng trường samba buổi tối", "show", 180, 2, "tối", true, null, [6, 3], ["nightlife"]),
    ],
    dishes: [
      f("Feijoada", "Đậu đen hầm với thịt heo, ăn trưa thứ Bảy.", "Rất nhiều thịt heo và phần ăn lớn — không phù hợp khách ăn halal.", ["pork"]),
      f("Pão de queijo", "Bánh phô mai bột sắn, món sáng.", null, ["veg"]),
      f("Açaí na tigela", "Açaí đông xay ăn với chuối và granola.", null, ["veg", "vegan-able"]),
      f("Moqueca", "Cá hầm nước cốt dừa và dầu dừa cọ.", null, []),
      f("Nước mía và nước dừa trên bãi", "Bán ở các quầy dọc bãi biển.", "Chọn quầy bán đông và nhìn thấy quá trình pha.", ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Người Brazil chào thân mật và đứng gần khi nói; đó là bình thường.",
      "Không mang đồ giá trị ra bãi biển; người địa phương cũng không mang.",
      "Hỏi trước khi chụp ảnh trong khu dân cư trên đồi.",
      "Tiền tip khoảng mười phần trăm thường đã có trong hoá đơn.",
    ],
    scams: [
      "Trộm điện thoại là rủi ro số một; dùng điện thoại sát người và không đứng giữa phố nhìn bản đồ.",
      "Quầy trên bãi biển không ghi giá và tính rất cao; hỏi giá trước.",
      "Người dẫn tour khu dân cư trên đồi không có phép và không an toàn; chỉ đi với đơn vị có giấy phép.",
    ],
    laws: [
      "Luôn mang theo giấy tờ tùy thân có ảnh; bản sao hộ chiếu thường được chấp nhận để đi lại.",
      "Uống rượu khi lái xe ở Brazil là không khoan nhượng.",
      "Mang gỗ, hạt và sản phẩm thiên nhiên ra khỏi nước cần giấy phép.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "190", fire: "193", ambulance: "192", note: "Có cảnh sát du lịch ở khu bãi biển; nên biết trước bệnh viện gần nơi ở." },
    health: {
      vaccines: ["viêm gan A", "uốn ván nhắc lại", "sốt vàng nếu đi vùng rừng"], malaria: false, altitude: 10,
      hospital: "Bệnh viện tư tốt ở khu phía nam; bảo hiểm cần thiết vì bệnh viện tư yêu cầu bảo đảm chi trả.",
      note: "Nước máy được xử lý nhưng phần lớn người địa phương uống nước bình. Sốt xuất huyết có theo đợt. Dòng chảy xa bờ ở các bãi rất mạnh — chỉ tắm nơi có cứu hộ.",
    },
    visa: {
      vn: "Cần thị thực; xin trước, có e-visa với một số quốc tịch.",
      asean: "Một số nước được miễn ngắn hạn; các nước còn lại phải xin trước.",
      eu: "Miễn thị thực ngắn hạn.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Yêu cầu thay đổi theo thời kỳ: có giai đoạn cần e-visa — kiểm tra trước khi đặt vé.",
      anz: "Yêu cầu thay đổi theo thời kỳ: có giai đoạn cần e-visa — kiểm tra trước khi đặt vé.",
      other: "Kiểm tra cổng e-visa chính thức; yêu cầu với một số nước đã đổi vài lần trong các năm qua.",
    },
    festivals: [
      { name: "Carnaval", from: [2, 1], to: [3, 10], lunar: true, note: "Tuần lễ lớn nhất năm, ngày thay đổi theo lịch Phục sinh. Giá phòng gấp nhiều lần và phải đặt từ nhiều tháng." },
      { name: "Réveillon đêm giao thừa", from: [12, 29], to: [1, 2], lunar: false, note: "Hàng triệu người mặc trắng ra bãi Copacabana; giao thông bị chặn." },
      { name: "Festa Junina tháng sáu", from: [6, 1], to: [6, 30], lunar: false, note: "Lễ hội mùa đông với nhạc và món ngô, diễn ra ở nhiều khu phố." },
    ],
    departure: {
      taxRefund: "Không có cơ chế hoàn thuế rộng cho khách tham quan.",
      prohibited: ["gỗ, hạt và sản phẩm thiên nhiên không giấy phép", "đá quý không có hoá đơn hợp lệ", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Cà phê hạt rang", where: "Quán rang xay ở khu phía nam" }, { name: "Dép cao su và đồ bãi biển", where: "Cửa hàng chính hãng trong trung tâm thương mại" }, { name: "Đĩa nhạc samba và bossa nova", where: "Hiệu đĩa ở Lapa" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "marrakech-ma", name: "Marrakech", country: "Maroc", iso2: "MA",
    lat: 31.63, lon: -7.99, region: "Bắc Phi", tz: "UTC+1",
    blurb: "Thành phố tường đất đỏ ở chân dãy Atlas, khu medina mê cung, chợ nghề và sa mạc cách vài giờ.",
    languages: ["Tiếng Ả Rập", "Tiếng Amazigh", "Tiếng Pháp"], english: "limited",
    currency: { code: "MAD", name: "dirham" }, cards: "cash-first",
    costs: { street: [2, 5], restaurant: [10, 28], transportDay: [2, 8], airportIn: [5, 12], hotelMid: [45, 120] },
    plugs: ["C", "E"], voltage: "220 V / 50 Hz",
    water: "caution", drive: "right", driveNote: "Đi bên phải; medina gần như không đi xe được, xe máy và xe kéo chen trong ngõ hẹp.",
    climate: {
      high: [19, 20, 23, 26, 29, 33, 37, 37, 32, 28, 23, 19],
      low: [6, 8, 10, 12, 15, 18, 21, 21, 19, 15, 11, 7],
      rain: [2, 2, 2, 1, 1, 0, 0, 0, 1, 2, 2, 2],
    },
    seasons: { best: [3, 4, 10, 11], note: "Tháng 3–5 và 10–11 là tốt nhất. Tháng 7–8 trên 37 °C, buổi trưa không ra ngoài được. Tháng 12–1 ban đêm lạnh và nhiều riad không có sưởi." },
    arrival: [
      { mode: "Taxi giá cố định từ sân bay", minutes: 20, cost: "thấp", note: "Có bảng giá tối đa cho chặng sân bay; thống nhất trước khi lên." },
      { mode: "Xe đưa đón của riad", minutes: 25, cost: "thấp", note: "Nên dùng cho ngày đầu, vì xe chỉ tới được đầu ngõ và cần người dẫn vào." },
      { mode: "Xe buýt sân bay", minutes: 35, cost: "rất thấp", note: "Vào quảng trường chính; không có khoang hành lý lớn." },
    ],
    taxiScam: "Tài xế không bật đồng hồ và báo giá gấp nhiều lần, hoặc thả khách ở nơi khác rồi để người khác dẫn đi. Thống nhất giá trước, biết bảng giá sân bay, và để riad thu xếp đón.",
    pass: null,
    transport: [
      { name: "Đi bộ trong medina", note: "Cách duy nhất; ngõ hẹp và không theo lưới, tải bản đồ ngoại tuyến." },
      { name: "Taxi nhỏ màu be", note: "Giá thương lượng hoặc theo đồng hồ; chỉ chở ba khách." },
      { name: "Xe thuê có tài xế đi Atlas hoặc sa mạc", note: "Cách hợp lý cho chuyến ngày; chọn đơn vị có giấy phép." },
    ],
    attractions: [
      a("Quảng trường Jemaa el Fna buổi tối", "street", 120, 0, "tối", false, null, [0, 0], ["photography", "food", "markets"]),
      a("Chợ nghề trong medina", "market", 150, 0, "sáng", false, null, [0.3, 0.3], ["markets", "photography"]),
      a("Trường Hồi giáo Ben Youssef", "palace", 75, 1, "sáng", true, null, [0.5, 0.5], ["history", "religious", "photography"]),
      a("Lăng mộ triều Saadi", "ruin", 60, 1, "sáng", false, null, [0.4, -0.8], ["history"]),
      a("Vườn Majorelle và bảo tàng Amazigh", "park", 90, 2, "sáng", false, null, [2.2, 1.4], ["nature", "photography", "history"]),
      a("Cung điện Bahia", "palace", 90, 1, "sáng", true, null, [0.6, -0.4], ["history", "photography"]),
      a("Chuyến ngày lên thung lũng Atlas", "trail", 420, 2, "sáng", false, null, [60, -20], ["trekking", "nature", "photography"]),
      a("Hammam và xưởng thuộc da", "workshop", 120, 1, "chiều", true, null, [0.8, 0.9], ["markets"]),
    ],
    dishes: [
      f("Tajine", "Món hầm nồi đất với rau, thịt hoặc cá; bản chay rất phổ biến.", null, ["vegan-able"]),
      f("Couscous thứ Sáu", "Hạt couscous hấp với rau củ và thịt, món của ngày thứ Sáu.", null, ["vegan-able"]),
      f("Harira", "Canh đậu và cà chua, món mở đầu bữa trong tháng Ramadan.", null, ["veg", "vegan-able"]),
      f("Msemen và trà bạc hà", "Bánh bột nhiều lớp với trà bạc hà rất ngọt.", null, ["veg"]),
      f("Nước cam ép ở quảng trường", "Ép tại chỗ, rất rẻ.", "Yêu cầu ép trước mặt và dùng cốc mới; nước máy ở đây nên tránh.", ["veg", "vegan-able"]),
    ],
    etiquette: [
      "Mặc kín vai và đầu gối trong medina; khách mặc hở bị chú ý và bị mời hàng nhiều hơn.",
      "Người không theo Hồi giáo không vào được phần lớn nhà thờ Hồi giáo ở Maroc.",
      "Xin phép trước khi chụp người, nhất là người bán hàng và người biểu diễn ở quảng trường — họ sẽ đòi tiền.",
      "Mặc cả là một phần của việc mua bán; bắt đầu từ khoảng một phần ba giá chào và giữ thái độ vui.",
      "Chỉ dùng tay phải khi ăn chung mâm.",
    ],
    scams: [
      "Người tự nhận dẫn đường trong medina rồi đưa tới cửa hàng ăn hoa hồng và đòi phí.",
      "Người cho xem khỉ hoặc đeo rắn lên vai khách ở quảng trường rồi đòi tiền.",
      "Xưởng thuộc da tặng nhánh bạc hà rồi coi đó là tour và đòi phí.",
      "Người bán nói cửa hàng là của hợp tác xã nhà nước nên giá cố định — thường không đúng.",
    ],
    laws: [
      "Quan hệ ngoài hôn nhân và chung phòng của cặp chưa cưới bị xử lý theo luật địa phương, áp dụng chặt hơn với người bản địa.",
      "Thể hiện tình cảm nơi công cộng là không phù hợp.",
      "Ma tuý, kể cả cần sa, là bất hợp pháp dù được bán công khai ở một số nơi.",
      "Mang thiết bị không người lái vào Maroc thường bị giữ ở hải quan.",
    ],
    dress: "modest", religious: true,
    emergency: { police: "19", fire: "15", ambulance: "15", note: "Số 112 dùng được từ điện thoại di động; phòng khám tư nhanh hơn xe cấp cứu công." },
    health: {
      vaccines: ["viêm gan A", "thương hàn", "uốn ván nhắc lại"], malaria: false, altitude: 470,
      hospital: "Phòng khám tư ở khu mới phục vụ khách nước ngoài; ca nặng chuyển về Casablanca.",
      note: "Nước máy đã xử lý nhưng khách thường bị rối loạn tiêu hoá — dùng nước bình trong vài ngày đầu. Say nóng là rủi ro chính tháng 6–9.",
    },
    visa: {
      vn: "Cần thị thực; xin trước hoặc qua cổng điện tử nếu quốc tịch của bạn được áp dụng.",
      asean: "Một số nước được miễn ngắn hạn; các nước còn lại xin trước.",
      eu: "Miễn thị thực ngắn hạn.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Kiểm tra danh sách miễn thị thực và cổng thị thực điện tử chính thức.",
    },
    festivals: [
      { name: "Ramadan", from: [2, 1], to: [4, 15], lunar: true, note: "Theo lịch Hồi giáo. Nhiều quán đóng ban ngày, quảng trường sống về đêm; không ăn uống nơi công cộng ban ngày." },
      { name: "Eid al-Adha", from: [5, 1], to: [7, 31], lunar: true, note: "Nhiều cửa hàng và chợ đóng vài ngày; đặt trước mọi thứ." },
      { name: "Lễ hội nghệ thuật dân gian", from: [6, 20], to: [7, 10], lunar: false, note: "Biểu diễn ở cung điện cũ; ngày thay đổi theo năm." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách nước ngoài tại sân bay với hoá đơn của cửa hàng tham gia.",
      prohibited: ["đồ cổ và vật khảo cổ", "hoá thạch và khoáng vật không giấy phép", "sản phẩm từ động vật hoang dã"],
      souvenirs: [{ name: "Thảm dệt tay có ghi làng dệt", where: "Hợp tác xã dệt, xem mặt sau thảm để biết là dệt tay" }, { name: "Đồ da thuộc tự nhiên", where: "Xưởng ở khu thuộc da, hỏi loại thuộc bằng thảo mộc" }, { name: "Gia vị và nước hoa hồng", where: "Hiệu gia vị có hộp kín, không mua túi mở" }],
      airportBuffer: 180,
    },
  },
  {
    slug: "cape-town-za", name: "Cape Town", country: "Nam Phi", iso2: "ZA",
    lat: -33.92, lon: 18.42, region: "Nam Phi", tz: "UTC+2",
    blurb: "Thành phố dưới chân một ngọn núi bàn, hai đại dương gặp nhau gần đó, vùng nho và chim cánh cụt trong bán kính một giờ.",
    languages: ["Tiếng Anh", "Tiếng Afrikaans", "Tiếng Xhosa"], english: "widely",
    currency: { code: "ZAR", name: "rand" }, cards: "widely",
    costs: { street: [3, 7], restaurant: [12, 32], transportDay: [3, 10], airportIn: [5, 25], hotelMid: [60, 150] },
    plugs: ["M", "N", "C"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "left", driveNote: "Đi bên trái; thuê xe là cách hợp lý nhất ở đây, nhưng không để đồ thấy được trong xe.",
    climate: {
      high: [26, 27, 25, 23, 20, 18, 18, 18, 19, 21, 24, 25],
      low: [16, 16, 15, 12, 10, 8, 7, 8, 9, 11, 13, 15],
      rain: [0, 0, 1, 2, 3, 4, 4, 3, 2, 1, 1, 0],
    },
    seasons: { best: [10, 11, 12, 2, 3, 4], note: "Tháng 11–3 là mùa hè khô, nắng và gió mạnh buổi chiều. Tháng 6–8 là mùa mưa mát, núi hay bị mây che." },
    arrival: [
      { mode: "Xe gọi qua ứng dụng", minutes: 30, cost: "thấp", note: "Phổ biến và rẻ; điểm đón có biển chỉ dẫn ở sân bay." },
      { mode: "Xe buýt nhanh sân bay", minutes: 40, cost: "rất thấp", note: "Tuyến vào trung tâm, cần thẻ nạp mua tại bến." },
      { mode: "Xe thuê nhận tại sân bay", minutes: 30, cost: "trung bình", note: "Hợp lý nếu đi vùng nho và bán đảo; chọn xe có cốp kín." },
    ],
    taxiScam: "Taxi dạo tính giá tuỳ ý; dùng ứng dụng. Rủi ro lớn hơn là bị để ý khi đứng ở nơi vắng với điện thoại trong tay.",
    pass: { name: "Thẻ xe buýt nhanh MyCiTi", note: "Dùng cho tuyến sân bay và các trục ven biển; không phủ hết bán đảo." },
    transport: [
      { name: "Xe gọi qua ứng dụng", note: "Cách đi chính trong thành phố; rẻ và có lịch sử chuyến." },
      { name: "Xe thuê", note: "Cần thiết cho bán đảo và vùng nho; đường tốt, biển báo rõ." },
      { name: "Xe buýt nhanh", note: "Có làn riêng trên vài trục; không đi tới các điểm thiên nhiên." },
    ],
    attractions: [
      a("Núi Bàn bằng cáp treo hoặc đường mòn", "viewpoint", 240, 3, "sáng", false, null, [2, 1.5], ["nature", "photography", "trekking"]),
      a("Bảo tàng khu District Six", "museum", 90, 1, "chiều", true, 0, [1, 0.3], ["history"]),
      a("Bãi chim cánh cụt Boulders", "beach", 150, 1, "sáng", false, null, [32, -22], ["nature", "beaches", "photography"]),
      a("Mũi Hảo Vọng và vườn quốc gia bán đảo", "trail", 300, 2, "sáng", false, null, [48, -28], ["nature", "trekking", "photography"]),
      a("Vườn thực vật Kirstenbosch", "park", 150, 1, "sáng", false, null, [11, -3], ["nature", "photography"]),
      a("Vùng nho Stellenbosch và Franschhoek", "workshop", 360, 2, "sáng", true, null, [48, 25], ["food", "nature"]),
      a("Đảo Robben bằng phà", "museum", 240, 3, "sáng", true, null, [9, 6], ["history"]),
      a("Khu Bo-Kaap và nhà màu", "street", 75, 0, "sáng", false, null, [0.6, 0.6], ["photography", "history", "religious"]),
    ],
    dishes: [
      f("Bobotie", "Thịt băm nướng với trứng sữa và gia vị cà ri.", null, ["beef"]),
      f("Braai", "Nướng ngoài trời, vừa là món vừa là dịp tụ họp.", null, ["beef", "pork"]),
      f("Bunny chow", "Nửa ổ bánh mì khoét ruột đổ cà ri vào.", null, ["spicy", "vegan-able"]),
      f("Snoek nướng", "Cá biển địa phương nướng phết mứt mơ.", null, []),
      f("Koeksister và rooibos", "Bánh xoắn ngâm si-rô với trà rooibos không caffeine.", null, ["veg"]),
    ],
    etiquette: [
      "Chào và hỏi thăm trước khi vào việc; vào thẳng vấn đề bị coi là lạnh nhạt.",
      "Lịch sử phân biệt chủng tộc còn gần; hỏi về nó một cách tôn trọng thì được hoan nghênh, nói đùa thì không.",
      "Tiền tip khoảng mười phần trăm; người trông xe ở bãi cũng nhận tiền lẻ.",
      "Che vai khi vào nhà thờ Hồi giáo ở Bo-Kaap.",
    ],
    scams: [
      "Người giúp rút tiền ở máy ATM rồi đổi thẻ; không nhận giúp đỡ ở máy rút tiền.",
      "Người trông xe tự phát đòi tiền cao ở điểm tham quan.",
      "Tour không có giấy phép đi khu dân cư; chỉ đi với đơn vị có đăng ký và người dẫn từ chính khu đó.",
    ],
    laws: [
      "Luôn khoá cửa xe và không để túi nhìn thấy được; đập kính lấy đồ là hình thức phạm tội phổ biến.",
      "Mang sản phẩm từ loài được bảo vệ, kể cả vỏ bào ngư, là tội nặng.",
      "Uống rượu nơi công cộng và trên bãi biển bị cấm.",
    ],
    dress: "casual", religious: true,
    emergency: { police: "10111", fire: "10177", ambulance: "10177", note: "Số 112 từ điện thoại di động nối tới tổng đài; dịch vụ cấp cứu tư nhân thường nhanh hơn." },
    health: {
      vaccines: ["viêm gan A", "uốn ván nhắc lại"], malaria: false, altitude: 20,
      hospital: "Bệnh viện tư rất tốt ở thành phố; bảo hiểm cần thiết vì bệnh viện tư yêu cầu bảo đảm chi trả.",
      note: "Nước máy ở Cape Town uống được. Không có sốt rét ở vùng này. Nắng rất mạnh do tầng ô-zôn mỏng — chống nắng chỉ số cao. Dòng chảy và nước lạnh ở biển Đại Tây Dương.",
    },
    visa: {
      vn: "Cần thị thực; xin trước tại cơ quan đại diện.",
      asean: "Một số nước được miễn ngắn hạn; các nước còn lại phải xin trước.",
      eu: "Miễn thị thực ngắn hạn cho phần lớn nước châu Âu.",
      uk: "Miễn thị thực ngắn hạn.",
      us: "Miễn thị thực ngắn hạn.",
      anz: "Miễn thị thực ngắn hạn.",
      other: "Kiểm tra danh sách miễn thị thực; trẻ em đi cùng cần giấy khai sinh có đủ tên cha mẹ.",
    },
    festivals: [
      { name: "Tết năm mới Cape và diễu hành", from: [1, 1], to: [1, 3], lunar: false, note: "Diễu hành nhạc đường phố ngày 2 tháng 1; trung tâm bị chặn." },
      { name: "Mùa hè cao điểm", from: [12, 15], to: [1, 10], lunar: false, note: "Người Nam Phi đi nghỉ; bãi biển và nhà hàng kín, giá phòng cao nhất." },
      { name: "Mùa cá voi ở vịnh gần", from: [7, 1], to: [11, 30], lunar: false, note: "Cá voi tới gần bờ; nhìn được từ đường ven biển phía đông." },
    ],
    departure: {
      taxRefund: "Có hoàn thuế giá trị gia tăng cho khách nước ngoài tại sân bay; cần hoá đơn gốc có mã số thuế và hàng để kiểm tra.",
      prohibited: ["vỏ bào ngư và sản phẩm từ loài được bảo vệ", "ngà và sừng", "thực vật hoang dã không giấy phép"],
      souvenirs: [{ name: "Trà rooibos", where: "Siêu thị, rẻ hơn cửa hàng quà rất nhiều" }, { name: "Vang vùng Cape", where: "Trại nho, hỏi quy định mang rượu về nước bạn" }, { name: "Đồ thủ công hạt cườm có nhãn hợp tác xã", where: "Cửa hàng thương mại công bằng trong trung tâm" }],
      airportBuffer: 210,
    },
  },
  {
    slug: "queenstown-nz", name: "Queenstown", country: "New Zealand", iso2: "NZ",
    lat: -45.03, lon: 168.66, region: "Châu Đại Dương", tz: "UTC+12",
    blurb: "Thị trấn nhỏ bên hồ giữa dãy núi Nam Alps, nơi mọi hoạt động ngoài trời đều ở trong bán kính một giờ.",
    languages: ["Tiếng Anh", "Tiếng Māori"], english: "widely",
    currency: { code: "NZD", name: "đô-la New Zealand" }, cards: "widely",
    costs: { street: [10, 18], restaurant: [25, 55], transportDay: [4, 10], airportIn: [8, 30], hotelMid: [110, 240] },
    plugs: ["I"], voltage: "230 V / 50 Hz",
    water: "safe", drive: "left", driveNote: "Đi bên trái; đường núi hẹp, nhiều cầu một làn và không có đèn, mùa đông cần dây quấn bánh.",
    climate: {
      high: [22, 22, 19, 16, 12, 9, 8, 10, 14, 16, 18, 20],
      low: [10, 10, 8, 5, 2, 0, -1, 1, 4, 6, 7, 9],
      rain: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    },
    seasons: { best: [12, 1, 2, 3, 6, 7, 8], note: "Tháng 12–3 là mùa hè, ngày dài và đường mòn mở. Tháng 6–8 là mùa tuyết. Tháng 4–5 và 9–11 yên và rẻ hơn." },
    arrival: [
      { mode: "Xe buýt sân bay vào trung tâm", minutes: 25, cost: "thấp", note: "Sân bay cách thị trấn khoảng 8 km; xe buýt chạy thường xuyên." },
      { mode: "Xe thuê nhận tại sân bay", minutes: 20, cost: "trung bình", note: "Cách hợp lý nhất nếu định đi Milford hoặc Wanaka." },
      { mode: "Xe gọi qua ứng dụng hoặc taxi", minutes: 20, cost: "trung bình", note: "Có nhưng ít xe vào giờ cao điểm mùa du lịch." },
    ],
    taxiScam: "Gần như không có gian lận. Rủi ro thật là hợp đồng thuê xe có khoản loại trừ khi đi đường sỏi và đường tới một số hồ.",
    pass: null,
    transport: [
      { name: "Xe thuê", note: "Cần thiết cho các chuyến ngày; đổ đầy xăng trước khi vào vùng không có trạm." },
      { name: "Xe buýt thị trấn", note: "Giá đồng nhất và rẻ, đủ cho thị trấn và vài khu lân cận." },
      { name: "Đi bộ", note: "Trung tâm đi bộ hết trong hai mươi phút." },
    ],
    attractions: [
      a("Cáp treo Skyline và đài quan sát hồ", "viewpoint", 120, 2, "chiều", false, null, [0.8, 0.6], ["photography", "nature"]),
      a("Đường mòn ven hồ Wakatipu", "trail", 180, 0, "sáng", false, null, [1.5, -1], ["trekking", "nature", "photography"]),
      a("Vịnh hẹp Milford Sound đi trong ngày", "water", 720, 3, "sáng", false, null, [170, -40], ["nature", "photography"]),
      a("Thị trấn vàng Arrowtown", "street", 150, 0, "chiều", false, null, [18, 6], ["history", "photography"]),
      a("Vùng nho Gibbston và đường xe đạp", "workshop", 300, 2, "sáng", true, null, [20, 3], ["food", "nature"]),
      a("Đường mòn Routeburn chặng ngày", "trail", 420, 0, "sáng", false, null, [68, 10], ["trekking", "nature"]),
      a("Nhảy bungee và thuyền phản lực trên hẻm sông", "show", 180, 3, "chiều", false, null, [22, 2], ["nature"]),
      a("Bảo tàng hồ và lịch sử đào vàng", "museum", 90, 1, "chiều", true, null, [0.3, 0.1], ["history"]),
    ],
    dishes: [
      f("Thịt cừu nướng", "Cừu nuôi đồng cỏ, món chuẩn của vùng.", null, []),
      f("Bánh thịt nhân thịt bò", "Bánh nướng nhân thịt, món ăn nhanh ở mọi lò bánh.", null, ["beef"]),
      f("Hàu và cá xanh Bluff", "Hải sản vùng cực nam, chỉ có theo mùa.", null, ["shellfish"]),
      f("Pavlova", "Bánh lòng trắng trứng nướng với kem và kiwi.", null, ["veg"]),
      f("Hangi", "Thịt và rau hấp trong lòng đất, cách nấu của người Māori.", null, []),
    ],
    etiquette: [
      "Giữ nguyên hiện trạng đường mòn: mang rác ra, không rời lối đi.",
      "Tên và địa danh Māori có ý nghĩa; cố gắng đọc đúng là một sự tôn trọng.",
      "Tiền tip không có trong tập quán; giá đã gồm thuế.",
      "Hỏi trước khi chụp ảnh ở nơi sinh hoạt của cộng đồng Māori.",
    ],
    scams: [
      "Rất ít gian lận. Rủi ro thật là tour ngoài trời giá rẻ không có bảo hiểm phù hợp.",
      "Hợp đồng thuê xe có khoản loại trừ về đường sỏi và lội nước; đọc trước khi ký.",
    ],
    laws: [
      "Kiểm dịch biên giới rất nghiêm: khai báo mọi thực phẩm, hạt giống và đồ cắm trại đã dùng, kể cả giày dính đất.",
      "Cắm trại tự do chỉ được ở nơi cho phép và với xe có hệ thống tự chứa; vi phạm bị phạt.",
      "Nồng độ cồn khi lái xe thấp và bị kiểm tra ngẫu nhiên.",
      "Thiết bị không người lái bị cấm ở nhiều vườn quốc gia.",
    ],
    dress: "casual", religious: false,
    emergency: { police: "111", fire: "111", ambulance: "111", note: "Số 111 cho mọi dịch vụ; vùng núi nên dùng thiết bị báo vị trí vì không có tín hiệu." },
    health: {
      vaccines: ["uốn ván nhắc lại"], malaria: false, altitude: 310,
      hospital: "Có bệnh viện nhỏ ở Queenstown; ca nặng chuyển về Dunedin hoặc Christchurch.",
      note: "Nước máy uống được; nước suối trên đường mòn cần lọc. Tia cực tím ở New Zealand rất mạnh — chống nắng chỉ số cao kể cả khi trời mát. Thời tiết núi đổi nhanh.",
    },
    visa: {
      vn: "Cần thị thực; xin trước trên hệ thống điện tử của cơ quan di trú.",
      asean: "Phần lớn cần thị thực; Singapore, Malaysia, Brunei và Thái Lan được miễn theo quy định hiện hành.",
      eu: "Miễn thị thực nhưng phải có giấy phép nhập cảnh điện tử xin trước khi bay.",
      uk: "Miễn thị thực nhưng phải có giấy phép nhập cảnh điện tử xin trước khi bay.",
      us: "Miễn thị thực nhưng phải có giấy phép nhập cảnh điện tử xin trước khi bay.",
      anz: "Công dân Úc không cần thị thực; người New Zealand đương nhiên không cần.",
      other: "Kiểm tra cả thị thực và giấy phép nhập cảnh điện tử; hai thứ khác nhau.",
    },
    festivals: [
      { name: "Lễ hội mùa đông Queenstown", from: [6, 20], to: [6, 30], lunar: false, note: "Mười ngày sự kiện trong thị trấn; khách sạn kín." },
      { name: "Mùa trượt tuyết", from: [6, 15], to: [9, 30], lunar: false, note: "Khu trượt mở theo tuyết; cuối tuần và kỳ nghỉ học rất đông." },
      { name: "Matariki", from: [6, 1], to: [7, 15], lunar: true, note: "Năm mới của người Māori, là ngày nghỉ toàn quốc; ngày thay đổi theo chu kỳ sao." },
    ],
    departure: {
      taxRefund: "New Zealand không có cơ chế hoàn thuế hàng hoá cho khách tham quan.",
      prohibited: ["thực phẩm tươi, hạt giống và đất", "sản phẩm từ loài được bảo vệ", "ngọc pounamu lấy trái phép"],
      souvenirs: [{ name: "Len merino", where: "Cửa hàng có ghi nguồn len và trại nuôi" }, { name: "Mật ong manuka có chỉ số", where: "Cửa hàng ghi rõ chỉ số hoạt tính" }, { name: "Ngọc pounamu có giấy nguồn gốc", where: "Cửa hàng được cộng đồng Ngāi Tahu chứng nhận" }],
      airportBuffer: 150,
    },
  },
]);

/** Every destination slug, in dataset order. @type {readonly string[]} */
export const SLUGS = Object.freeze(DESTINATIONS.map((d) => d.slug));

const BY_SLUG = new Map(DESTINATIONS.map((d) => [d.slug, d]));

/**
 * Look a destination up by its exact slug.
 * @param {string} slug A slug such as `"kyoto-jp"`. Case and surrounding space are forgiving.
 * @returns {object|null} The destination, or `null` when the slug is unknown.
 * @example
 * getDestination("hanoi-vn").name; // "Hà Nội"
 * getDestination("atlantis-xx");   // null
 */
export function getDestination(slug) {
  if (typeof slug !== "string") return null;
  return BY_SLUG.get(slug.trim().toLowerCase()) ?? null;
}

/**
 * Great-circle distance between two points, in kilometres.
 * @param {number} lat1 Latitude of the first point, in degrees.
 * @param {number} lon1 Longitude of the first point, in degrees.
 * @param {number} lat2 Latitude of the second point, in degrees.
 * @param {number} lon2 Longitude of the second point, in degrees.
 * @returns {number} Distance in kilometres, rounded to the nearest kilometre.
 * @example
 * distanceKm(21.03, 105.85, 15.88, 108.33); // about 630
 */
export function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

/**
 * Find the destination nearest to a coordinate. Used for the `?lat=&lon=`
 * half of the handoff contract, and as the fallback when an incoming slug is
 * not in the dataset. Ties break on slug order so the result is deterministic.
 * @param {number} lat Latitude in degrees, −90 to 90.
 * @param {number} lon Longitude in degrees, −180 to 180.
 * @returns {{destination: object, km: number}|null} The nearest destination and
 *   how far away it is, or `null` when either coordinate is not a finite number
 *   in range.
 * @example
 * nearestDestination(21.0, 105.8); // { destination: Hà Nội, km: 5 }
 */
export function nearestDestination(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  let best = null;
  for (const d of DESTINATIONS) {
    const km = distanceKm(lat, lon, d.lat, d.lon);
    if (best === null || km < best.km) best = { destination: d, km };
  }
  return best;
}

/**
 * Search destinations by name, country or region, with diacritics ignored on
 * both sides so `"ha noi"` finds `"Hà Nội"`.
 * @param {string} query Free text. An empty or blank query returns every destination.
 * @returns {object[]} Matching destinations in dataset order.
 * @example
 * searchDestinations("nhat").map((d) => d.slug); // ["kyoto-jp"]
 */
export function searchDestinations(query) {
  const needle = slugify(typeof query === "string" ? query : "");
  if (!needle) return [...DESTINATIONS];
  return DESTINATIONS.filter((d) => {
    const hay = [d.name, d.country, d.region, d.slug, ...d.languages].map(slugify).join(" ");
    return hay.includes(needle);
  });
}

/**
 * A twelve-month comfort read for the season strip in the interface, derived
 * from the dataset's temperature and rain bands. This is a comfort heuristic,
 * not a forecast.
 * @param {object} destination A destination from {@link DESTINATIONS}.
 * @returns {{month: number, label: string, score: number, high: number, rain: number}[]}
 *   One entry per month, January first. `score` runs 0 (hard going) to 100
 *   (very comfortable); `label` is one of `"lạnh"`, `"mát"`, `"dễ chịu"`,
 *   `"nóng"`, `"rất nóng"`, `"mưa nhiều"`.
 * @throws {TypeError} When the destination has no `climate` block.
 * @example
 * seasonStrip(getDestination("kyoto-jp"))[3].label; // the read for April
 */
export function seasonStrip(destination) {
  const climate = destination?.climate;
  if (!climate || !Array.isArray(climate.high)) {
    throw new TypeError("seasonStrip: destination needs a climate block");
  }
  return climate.high.map((high, index) => {
    const rain = climate.rain[index] ?? 0;
    // Comfort peaks around 23 °C and falls away from it; rain subtracts.
    const tempPenalty = Math.min(60, Math.abs(high - 23) * 4);
    const rainPenalty = rain * 9;
    const score = Math.max(0, Math.min(100, 100 - tempPenalty - rainPenalty));
    let label;
    if (rain >= 4) label = "mưa nhiều";
    else if (high >= 36) label = "rất nóng";
    else if (high >= 31) label = "nóng";
    else if (high >= 20) label = "dễ chịu";
    else if (high >= 11) label = "mát";
    else label = "lạnh";
    return { month: index + 1, label, score, high, rain };
  });
}

/**
 * Which festivals from the dataset overlap a date window. Windows that wrap
 * the end of the year (for example 25 December to 6 January) are handled.
 * @param {object} destination A destination from {@link DESTINATIONS}.
 * @param {{month: number, day: number}} from Start of the trip, 1-based month.
 * @param {{month: number, day: number}} to End of the trip, 1-based month.
 * @returns {object[]} The overlapping festival records, in dataset order.
 * @example
 * festivalsInWindow(getDestination("kyoto-jp"), {month: 7, day: 10}, {month: 7, day: 20});
 */
export function festivalsInWindow(destination, from, to) {
  const festivals = destination?.festivals ?? [];
  const asDay = (month, day) => month * 100 + day;
  const tripFrom = asDay(from.month, from.day);
  const tripTo = asDay(to.month, to.day);
  const overlaps = (aFrom, aTo, bFrom, bTo) => aFrom <= bTo && bFrom <= aTo;
  return festivals.filter((festival) => {
    const fFrom = asDay(festival.from[0], festival.from[1]);
    const fTo = asDay(festival.to[0], festival.to[1]);
    const windows = fTo < fFrom ? [[fFrom, 1231], [101, fTo]] : [[fFrom, fTo]];
    const trips = tripTo < tripFrom ? [[tripFrom, 1231], [101, tripTo]] : [[tripFrom, tripTo]];
    return windows.some(([wa, wb]) => trips.some(([ta, tb]) => overlaps(wa, wb, ta, tb)));
  });
}
