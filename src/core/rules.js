// The rule engine.
//
// Every rule is data: a condition over the trip facts, and the items it
// produces. A client extends the engine by adding a rule object to a list, not
// by writing code. Conditions are a tiny declarative language so a rule can be
// stored in JSON, shown in an interface, or round-tripped through an API.
//
// Conditions
//   { flag: "wet" }                    a truthy entry in facts.flags
//   { not: <cond> }                    negation
//   { all: [<cond>, ...] }             every one must hold
//   { any: [<cond>, ...] }             at least one must hold
//   { eq: ["trip.who", "solo"] }       strict equality on a dotted path
//   { in: ["visa.route", ["e-visa", "required"]] }
//   { has: ["trip.interests", "food"] } membership in an array at a path
//   { gte: ["trip.days", 7] }          also gt, lte, lt
//   { truthy: "dest.pass" }            a non-empty value at a path
//   true / undefined                   always holds
//
// Text in `title` and `why` may interpolate facts with {{dotted.path}}.

/** The five phases of a brief, in order. */
export const PHASES = Object.freeze([
  { id: "prepare", name: "Chuẩn bị", note: "Trước khi đi" },
  { id: "arrival", name: "Khi tới", note: "24 giờ đầu" },
  { id: "daily", name: "Mỗi ngày", note: "Lịch từng ngày" },
  { id: "culture", name: "Văn hoá và an toàn", note: "Ứng xử, lừa đảo, cấp cứu" },
  { id: "departure", name: "Trước khi về", note: "Ngày cuối" },
]);

/** The countdown buckets of the preparation phase, furthest out first. */
export const BUCKETS = Object.freeze([
  { days: 90, label: "90 ngày trước" },
  { days: 30, label: "30 ngày trước" },
  { days: 14, label: "14 ngày trước" },
  { days: 7, label: "7 ngày trước" },
  { days: 2, label: "2 ngày trước" },
  { days: 1, label: "Hôm trước khi đi" },
]);

/**
 * Read a dotted path out of an object. Missing links give `undefined` rather
 * than throwing, so a rule cannot crash the engine with a typo.
 * @param {object} source Any object.
 * @param {string} path A dotted path such as `"dest.emergency.police"`.
 * @returns {*} The value, or `undefined`.
 * @example
 * readPath({ dest: { name: "Hà Nội" } }, "dest.name"); // "Hà Nội"
 */
export function readPath(source, path) {
  if (typeof path !== "string" || !path) return undefined;
  let node = source;
  for (const key of path.split(".")) {
    if (node === null || node === undefined) return undefined;
    node = node[key];
  }
  return node;
}

/**
 * Evaluate a declarative condition against a fact bag.
 * @param {object|boolean|undefined} condition A condition in the language above.
 *   `undefined` and `true` both mean "always".
 * @param {object} facts A fact bag from `deriveFacts`.
 * @returns {boolean} Whether the condition holds. An unrecognised condition
 *   returns false rather than throwing, so one bad rule cannot break a brief.
 * @example
 * evaluate({ all: [{ flag: "wet" }, { gte: ["trip.days", 5] }] }, facts);
 */
export function evaluate(condition, facts) {
  if (condition === undefined || condition === true) return true;
  if (condition === false || condition === null) return false;
  if (typeof condition !== "object") return false;

  if ("flag" in condition) return Boolean(facts?.flags?.[condition.flag]);
  if ("not" in condition) return !evaluate(condition.not, facts);
  if ("all" in condition) {
    return Array.isArray(condition.all) && condition.all.every((part) => evaluate(part, facts));
  }
  if ("any" in condition) {
    return Array.isArray(condition.any) && condition.any.some((part) => evaluate(part, facts));
  }
  if ("truthy" in condition) {
    const value = readPath(facts, condition.truthy);
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  }
  if ("has" in condition) {
    const [path, needle] = condition.has;
    const value = readPath(facts, path);
    return Array.isArray(value) && value.includes(needle);
  }
  for (const operator of ["eq", "gte", "gt", "lte", "lt", "in"]) {
    if (operator in condition) {
      const [path, operand] = condition[operator];
      const value = readPath(facts, path);
      switch (operator) {
        case "eq": return value === operand;
        case "gte": return typeof value === "number" && value >= operand;
        case "gt": return typeof value === "number" && value > operand;
        case "lte": return typeof value === "number" && value <= operand;
        case "lt": return typeof value === "number" && value < operand;
        case "in": return Array.isArray(operand) && operand.includes(value);
        default: return false;
      }
    }
  }
  return false;
}

/**
 * Fill `{{dotted.path}}` placeholders from a fact bag. Arrays join with a
 * comma, missing values become an empty string.
 * @param {string} template Text with zero or more placeholders.
 * @param {object} facts A fact bag.
 * @returns {string} The filled text.
 * @example
 * fillTemplate("Ổ cắm {{dest.plugs}} — {{dest.voltage}}", facts);
 */
export function fillTemplate(template, facts) {
  if (typeof template !== "string") return "";
  return template.replace(/\{\{([\w.]+)\}\}/g, (_, path) => {
    const value = readPath(facts, path);
    if (Array.isArray(value)) return value.join(", ");
    if (value === null || value === undefined) return "";
    return String(value);
  });
}

// --- the rules -----------------------------------------------------------

const r = (rule) => Object.freeze(rule);

/**
 * The built-in rule set. Each entry produces zero or more checklist items.
 * Priority runs 0–100; it decides the order inside a bucket and who wins a
 * conflict. `source` says where the content came from: `"rule"` for engine
 * logic, `"dataset"` for a fact lifted out of the destination record, and
 * `"default"` for general travel practice that is not specific to the place.
 * @type {readonly object[]}
 */
export const RULES = Object.freeze([
  // ---------------------------------------------------- prepare: 90 days
  r({
    id: "passport-validity", phase: "prepare", bucket: 90, priority: 98,
    tags: ["giấy tờ"], source: "default",
    title: "Kiểm tra hộ chiếu còn hạn ít nhất sáu tháng sau ngày về",
    why: "Rất nhiều quốc gia từ chối nhập cảnh nếu hộ chiếu còn dưới sáu tháng. Làm lại hộ chiếu mất vài tuần, nên đây là việc đầu tiên.",
  }),
  r({
    id: "passport-renew-now", phase: "prepare", bucket: 90, priority: 100,
    when: { flag: "passportThin" }, conflict: "passport",
    tags: ["giấy tờ"], source: "rule",
    title: "Làm lại hộ chiếu ngay — bạn khai còn {{trip.passportMonths}} tháng hiệu lực",
    why: "Với mức hiệu lực còn lại này, nhiều cửa khẩu sẽ không cho nhập cảnh. Đừng đặt vé không hoàn tiền trước khi có hộ chiếu mới.",
  }),
  r({
    id: "visa-required", phase: "prepare", bucket: 90, priority: 96,
    when: { flag: "visaRequired" }, conflict: "visa",
    tags: ["giấy tờ", "cần xác minh"], source: "dataset",
    title: "Xin thị thực {{dest.country}} ngay từ bây giờ",
    why: "Theo dữ liệu nội bộ cho hộ chiếu {{trip.origin}}: {{visa.note}} Lịch hẹn và thời gian xử lý có thể vài tuần tới vài tháng.",
  }),
  r({
    id: "visa-evisa", phase: "prepare", bucket: 30, priority: 94,
    when: { flag: "eVisa" }, conflict: "visa",
    tags: ["giấy tờ", "cần xác minh"], source: "dataset",
    title: "Xin e-visa {{dest.country}} trên cổng chính thức",
    why: "Theo dữ liệu nội bộ cho hộ chiếu {{trip.origin}}: {{visa.note}} Chỉ dùng cổng của cơ quan nhà nước; các trang trung gian thu thêm phí.",
  }),
  r({
    id: "visa-on-arrival", phase: "prepare", bucket: 30, priority: 92,
    when: { flag: "visaOnArrival" }, conflict: "visa",
    tags: ["giấy tờ", "cần xác minh"], source: "dataset",
    title: "Chuẩn bị bộ giấy tờ xin thị thực tại cửa khẩu",
    why: "Theo dữ liệu nội bộ cho hộ chiếu {{trip.origin}}: {{visa.note}} Mang ảnh thẻ, tờ khai in sẵn và tiền mặt loại tiền được chấp nhận, vì máy thẻ ở cửa khẩu hay hỏng.",
  }),
  r({
    id: "visa-free-confirm", phase: "prepare", bucket: 30, priority: 70,
    when: { flag: "visaFree" }, conflict: "visa",
    tags: ["giấy tờ", "cần xác minh"], source: "dataset",
    title: "Xác nhận lại điều kiện miễn thị thực trước khi đặt vé",
    why: "Theo dữ liệu nội bộ cho hộ chiếu {{trip.origin}}: {{visa.note}} Diện miễn thị thực thay đổi được bất cứ lúc nào, nên vẫn phải tra cổng chính thức.",
  }),
  r({
    id: "visa-unclear", phase: "prepare", bucket: 90, priority: 95,
    when: { flag: "visaUnclear" }, conflict: "visa",
    tags: ["giấy tờ", "cần xác minh"], source: "default",
    title: "Tra yêu cầu thị thực với cơ quan đại diện {{dest.country}}",
    why: "Dữ liệu nội bộ không phân loại được trường hợp hộ chiếu {{trip.origin}} cho điểm đến này. Công cụ này không biết, nên phải hỏi nguồn chính thức.",
  }),
  r({
    id: "entry-eta", phase: "prepare", bucket: 30, priority: 90,
    when: { flag: "needsEta" },
    tags: ["giấy tờ", "cần xác minh"], source: "dataset",
    title: "Làm đăng ký nhập cảnh điện tử trước khi bay",
    why: "Điểm đến này yêu cầu một bước đăng ký điện tử ngoài thị thực. Hãng bay có thể từ chối cho lên máy bay nếu chưa có.",
  }),
  r({
    id: "vaccines", phase: "prepare", bucket: 90, priority: 88,
    when: { truthy: "dest.health.vaccines" },
    tags: ["sức khoẻ"], source: "dataset",
    title: "Hỏi bác sĩ về tiêm phòng: {{dest.health.vaccines}}",
    why: "Một số mũi cần hai liều cách nhau nhiều tuần, nên phải bắt đầu sớm. Danh sách này là gợi ý để hỏi, không phải chỉ định y tế.",
  }),
  r({
    id: "malaria", phase: "prepare", bucket: 90, priority: 86,
    when: { flag: "malaria" },
    tags: ["sức khoẻ"], source: "dataset",
    title: "Hỏi bác sĩ về thuốc phòng sốt rét",
    why: "Vùng này có nguy cơ sốt rét theo dữ liệu nội bộ. Thuốc phòng thường phải uống từ trước khi đi, nên đừng để sát ngày.",
  }),
  r({
    id: "altitude-prep", phase: "prepare", bucket: 90, priority: 87,
    when: { flag: "highAltitude" },
    tags: ["sức khoẻ"], source: "dataset",
    title: "Lên kế hoạch cho độ cao {{dest.health.altitude}} m",
    why: "Ở độ cao này, bệnh độ cao là rủi ro thật. Dành ngày đầu không làm gì, và hỏi bác sĩ về thuốc phòng trước khi đi.",
  }),
  r({
    id: "altitude-light", phase: "prepare", bucket: 30, priority: 60,
    when: { flag: "someAltitude" },
    tags: ["sức khoẻ"], source: "dataset",
    title: "Tính thêm một ngày thích nghi với độ cao {{dest.health.altitude}} m",
    why: "Chưa tới mức gây bệnh độ cao cho phần lớn người, nhưng đủ để ngày đầu mệt hơn dự tính.",
  }),
  r({
    id: "festival-book-early", phase: "prepare", bucket: 90, priority: 93,
    when: { flag: "hasFestival" },
    tags: ["lịch trình"], source: "dataset",
    title: "Đặt phòng và vé sớm — chuyến đi trùng dịp lễ",
    why: "Ngày của bạn trùng với lễ hội trong dữ liệu điểm đến. Dịp lễ làm giá phòng tăng, vé tàu xe kín và một số nơi đóng cửa.",
  }),
  r({
    id: "off-season-warn", phase: "prepare", bucket: 90, priority: 72,
    when: { not: { flag: "inBestSeason" } },
    tags: ["lịch trình"], source: "dataset",
    title: "Biết trước là bạn đi ngoài mùa đẹp nhất",
    why: "Tháng {{trip.month}} ở {{dest.name}} thường {{climate.label}}, nhiệt độ cao khoảng {{climate.high}} °C. {{dest.seasons.note}}",
  }),
  r({
    id: "flight-buffer-long", phase: "prepare", bucket: 90, priority: 65,
    when: { flag: "longTrip" },
    tags: ["lịch trình"], source: "rule",
    title: "Chia {{trip.days}} ngày thành hai hoặc ba chặng nghỉ",
    why: "Chuyến dài mà đi liền mạch thường kiệt sức ở ngày thứ bảy. Cài vào một ngày không có lịch sau mỗi bốn ngày.",
  }),

  // ---------------------------------------------------- prepare: 30 days
  r({
    id: "insurance-basic", phase: "prepare", bucket: 30, priority: 80,
    conflict: "insurance",
    tags: ["giấy tờ", "sức khoẻ"], source: "default",
    title: "Mua bảo hiểm du lịch có khoản y tế",
    why: "Một lần cấp cứu ở nước ngoài có thể đắt hơn cả chuyến đi. Giữ số hợp đồng ở cả bản in và bản ngoại tuyến trong điện thoại.",
  }),
  r({
    id: "insurance-evac", phase: "prepare", bucket: 30, priority: 90,
    when: { any: [{ flag: "highAltitude" }, { flag: "wantsTrekking" }, { flag: "wantsDiving" }] },
    conflict: "insurance",
    tags: ["giấy tờ", "sức khoẻ"], source: "rule",
    title: "Mua bảo hiểm có khoản di chuyển cấp cứu và hoạt động ngoài trời",
    why: "Trekking, lặn và độ cao thường nằm trong phần loại trừ của bảo hiểm phổ thông. Đọc đúng dòng loại trừ chứ không chỉ đọc mức bồi thường.",
  }),
  r({
    id: "insurance-us-cost", phase: "prepare", bucket: 30, priority: 92,
    when: { eq: ["dest.iso2", "US"] },
    tags: ["giấy tờ", "sức khoẻ"], source: "dataset",
    title: "Chọn mức bồi thường y tế cao cho Hoa Kỳ",
    why: "Chi phí y tế ở Hoa Kỳ cao hơn hầu hết mọi nơi; một chuyến xe cấp cứu có thể lên tới hàng nghìn đô-la.",
  }),
  r({
    id: "driving-permit", phase: "prepare", bucket: 30, priority: 85,
    when: { flag: "driving" },
    tags: ["giấy tờ", "di chuyển"], source: "rule",
    title: "Làm giấy phép lái xe quốc tế",
    why: "Không có giấy phép đúng loại thì bảo hiểm xe thuê mất hiệu lực, kể cả khi bên cho thuê vẫn giao xe. {{dest.driveNote}}",
  }),
  r({
    id: "driving-side", phase: "prepare", bucket: 14, priority: 78,
    when: { flag: "driveSideFlip" },
    tags: ["di chuyển"], source: "rule",
    title: "{{dest.name}} đi bên {{dest.drive}} — khác với nước bạn",
    why: "Đổi bên đường là nguyên nhân tai nạn hàng đầu của khách tự lái. Ngày đầu chỉ lái ban ngày và tránh giờ cao điểm.",
  }),
  r({
    id: "book-ahead", phase: "prepare", bucket: 30, priority: 76,
    tags: ["lịch trình"], source: "rule",
    title: "Đặt trước những chỗ không mua được tại cửa",
    why: "Ở {{dest.name}} có điểm bán vé theo khung giờ và nhà hàng phải đặt bàn. Lập danh sách và đặt hết trong một buổi.",
  }),
  r({
    id: "medication-list", phase: "prepare", bucket: 30, priority: 74,
    tags: ["sức khoẻ", "giấy tờ"], source: "default",
    title: "Chuẩn bị thuốc theo đơn kèm bản dịch",
    why: "Thuốc giữ nguyên bao bì gốc và mang theo đơn có tên hoạt chất. Một số nước cấm những loại thuốc rất thông thường ở nơi khác.",
  }),
  r({
    id: "medication-japan", phase: "prepare", bucket: 30, priority: 86,
    when: { eq: ["dest.iso2", "JP"] },
    tags: ["sức khoẻ", "giấy tờ"], source: "dataset",
    title: "Tra danh mục thuốc bị cấm của Nhật trước khi xếp thuốc",
    why: "Nhật cấm một số thuốc cảm và thuốc dị ứng rất phổ biến ở nơi khác. Bị giữ ở hải quan là chuyện đã xảy ra với khách du lịch.",
  }),
  r({
    id: "medication-gulf", phase: "prepare", bucket: 30, priority: 86,
    when: { in: ["dest.iso2", ["AE", "SG"]] },
    tags: ["sức khoẻ", "giấy tờ"], source: "dataset",
    title: "Mang đơn thuốc có công chứng cho thuốc kê đơn",
    why: "Một số thuốc giảm đau và thuốc ngủ bị kiểm soát ở đây; không có đơn thì bị coi là mang chất bị cấm.",
  }),
  r({
    id: "kids-documents", phase: "prepare", bucket: 30, priority: 84,
    when: { flag: "withKids" },
    tags: ["giấy tờ"], source: "rule",
    title: "Chuẩn bị giấy tờ cho trẻ đi cùng",
    why: "Nhiều nước yêu cầu giấy khai sinh có đủ tên cha mẹ, và giấy đồng ý nếu chỉ một người đi cùng trẻ.",
  }),
  r({
    id: "diet-cards", phase: "prepare", bucket: 30, priority: 82,
    when: { any: [{ flag: "anyAllergy" }, { flag: "halal" }, { flag: "vegan" }] },
    tags: ["ăn uống", "sức khoẻ"], source: "rule",
    title: "In thẻ ghi nhu cầu ăn bằng ngôn ngữ địa phương",
    why: "Ở {{dest.name}} tiếng nói chính là {{dest.languages}}. Một thẻ in sẵn hiệu quả hơn nhiều so với giải thích bằng tay ở quán đông.",
  }),
  r({
    id: "allergy-epipen", phase: "prepare", bucket: 30, priority: 88,
    when: { flag: "anyAllergy" },
    tags: ["sức khoẻ"], source: "rule",
    title: "Mang thuốc cấp cứu dị ứng và chỉ dẫn dùng",
    why: "Mang hai liều, chia ở hai hành lý khác nhau, và viết cách dùng bằng cả tiếng Anh để người khác giúp được.",
  }),
  r({
    id: "mobility-check", phase: "prepare", bucket: 30, priority: 84,
    when: { flag: "limitedMobility" },
    tags: ["tiếp cận"], source: "rule",
    title: "Xác nhận khả năng tiếp cận của từng nơi lưu trú và điểm đến",
    why: "Thông tin trên trang đặt phòng thường sai. Gọi điện và hỏi cụ thể: bao nhiêu bậc tới cửa, thang máy rộng bao nhiêu, nhà tắm có bậc không.",
  }),
  r({
    id: "wheelchair-cobbles", phase: "prepare", bucket: 30, priority: 86,
    when: { all: [{ flag: "wheelchair" }, { in: ["dest.region", ["Nam Âu", "Trung Âu", "Tây Âu"]] }] },
    tags: ["tiếp cận"], source: "rule",
    title: "Tính trước đường đá lát ở phố cổ",
    why: "Phố cổ châu Âu lát đá cuội và nhiều đoạn không có đường dốc. Hỏi nơi lưu trú về lối vào không bậc và tuyến đi êm nhất.",
  }),

  // ---------------------------------------------------- prepare: 14 days
  r({
    id: "money-cash", phase: "prepare", bucket: 14, priority: 80,
    when: { flag: "cashFirst" }, conflict: "money",
    tags: ["tiền"], source: "dataset",
    title: "Chuẩn bị tiền mặt — {{dest.name}} vẫn chủ yếu dùng tiền mặt",
    why: "Thẻ chỉ dùng được ở khách sạn và nhà hàng lớn. Đổi một phần trước, phần còn lại rút tại máy của ngân hàng.",
  }),
  r({
    id: "money-cards", phase: "prepare", bucket: 14, priority: 70,
    when: { flag: "cardsWidely" }, conflict: "money",
    tags: ["tiền"], source: "dataset",
    title: "Thẻ dùng được gần như mọi nơi, vẫn mang ít tiền mặt",
    why: "{{dest.name}} nhận thẻ rộng rãi, nhưng chợ nhỏ, taxi lẻ và phí vào cửa ở vài nơi vẫn cần tiền mặt {{dest.currency.name}}.",
  }),
  r({
    id: "money-mixed", phase: "prepare", bucket: 14, priority: 68,
    when: { all: [{ not: { flag: "cardsWidely" } }, { not: { flag: "cashFirst" } }] },
    conflict: "money",
    tags: ["tiền"], source: "dataset",
    title: "Mang cả thẻ và tiền mặt {{dest.currency.name}}",
    why: "Chỗ nhận thẻ và chỗ chỉ nhận tiền mặt nằm cạnh nhau ở {{dest.name}}. Hàng ăn đường phố gần như luôn là tiền mặt.",
  }),
  r({
    id: "bank-notice", phase: "prepare", bucket: 14, priority: 66,
    tags: ["tiền"], source: "default",
    title: "Báo ngân hàng về ngày đi và mang hai thẻ khác hệ thống",
    why: "Thẻ bị khoá vì giao dịch lạ là sự cố thường gặp nhất. Hai thẻ khác ngân hàng và khác hệ thống thanh toán là mức dự phòng tối thiểu.",
  }),
  r({
    id: "sim-esim", phase: "prepare", bucket: 14, priority: 72,
    tags: ["kết nối"], source: "rule",
    title: "Chuẩn bị eSIM hoặc SIM du lịch cho {{dest.country}}",
    why: "Có dữ liệu ngay khi hạ cánh giải quyết phần lớn rủi ro về taxi và tìm đường. eSIM cài trước khi bay; SIM vật lý mua ở quầy trong sân bay.",
  }),
  r({
    id: "plug-adapter", phase: "prepare", bucket: 14, priority: 75,
    when: { flag: "plugMismatch" },
    tags: ["hành lý"], source: "dataset",
    title: "Mang phích chuyển loại {{dest.plugs}}",
    why: "{{dest.name}} dùng ổ cắm loại {{dest.plugs}}, {{dest.voltage}}. Thiết bị của bạn không cắm trực tiếp được.",
  }),
  r({
    id: "voltage-check", phase: "prepare", bucket: 14, priority: 74,
    when: { flag: "voltageMismatch" },
    tags: ["hành lý"], source: "dataset",
    title: "Kiểm tra nhãn điện áp trên từng thiết bị — {{dest.voltage}}",
    why: "Điện áp ở đây khác nước bạn. Sạc điện thoại và máy tính thường chịu được cả hai, nhưng máy sấy tóc và máy cạo râu thì không.",
  }),
  r({
    id: "offline-maps", phase: "prepare", bucket: 14, priority: 64,
    tags: ["kết nối"], source: "default",
    title: "Tải bản đồ ngoại tuyến và lưu địa chỉ nơi ở",
    why: "Lưu địa chỉ bằng chữ viết địa phương để đưa cho tài xế. Ở {{dest.name}} tiếng nói chính là {{dest.languages}}.",
  }),
  r({
    id: "offline-maps-medina", phase: "prepare", bucket: 14, priority: 80,
    when: { in: ["dest.slug", ["marrakech-ma"]] },
    tags: ["kết nối"], source: "dataset",
    title: "Tải bản đồ ngoại tuyến của medina trước khi tới",
    why: "Ngõ trong medina không theo lưới và nhiều đoạn không có tên. Bản đồ ngoại tuyến là cách tránh phải nhờ người dẫn đường.",
  }),
  r({
    id: "docs-copies", phase: "prepare", bucket: 14, priority: 62,
    tags: ["giấy tờ"], source: "default",
    title: "Lưu bản chụp hộ chiếu, thị thực, bảo hiểm và vé ở hai nơi",
    why: "Một bản in để trong hành lý, một bản ảnh trong thư mục ngoại tuyến. Mất hộ chiếu mà có bản chụp thì làm giấy thông hành nhanh hơn nhiều.",
  }),

  // ---------------------------------------------------- prepare: packing (7 days)
  r({
    id: "pack-rain", phase: "prepare", bucket: 7, priority: 78,
    when: { flag: "wet" },
    tags: ["hành lý"], source: "rule",
    title: "Xếp áo mưa mỏng và túi chống nước cho đồ điện tử",
    why: "Tháng {{trip.month}} ở {{dest.name}} là tháng mưa. Dù gấp không đủ khi mưa kèm gió; áo mưa trùm giữ được ba lô.",
  }),
  r({
    id: "pack-monsoon-shoes", phase: "prepare", bucket: 7, priority: 70,
    when: { flag: "veryWet" },
    tags: ["hành lý"], source: "rule", conflict: "footwear",
    title: "Mang dép quai và một đôi giày khô dự phòng",
    why: "Vào tháng mưa nặng, phố có đoạn ngập tới mắt cá. Giày vải ướt một lần là ẩm suốt chuyến.",
  }),
  r({
    id: "pack-heat", phase: "prepare", bucket: 7, priority: 76,
    when: { flag: "hot" }, conflict: "clothing-top",
    tags: ["hành lý"], source: "rule",
    title: "Xếp áo sáng màu, dài tay, chất thoáng",
    why: "Nhiệt độ cao khoảng {{climate.high}} °C vào tháng {{trip.month}}. Áo dài tay mỏng mát hơn áo cộc dưới nắng trực tiếp.",
  }),
  r({
    id: "pack-extreme-heat", phase: "prepare", bucket: 7, priority: 86,
    when: { flag: "veryHot" },
    tags: ["hành lý", "sức khoẻ"], source: "rule",
    title: "Lên lịch tránh buổi trưa và mang muối bù nước",
    why: "Khoảng {{climate.high}} °C vào tháng {{trip.month}} nghĩa là từ 11 đến 16 giờ không nên ở ngoài trời. Dồn tham quan vào sáng sớm và chiều muộn.",
  }),
  r({
    id: "pack-cold", phase: "prepare", bucket: 7, priority: 80,
    when: { flag: "cold" }, conflict: "clothing-top",
    tags: ["hành lý"], source: "rule",
    title: "Xếp áo mặc nhiều lớp — đêm xuống khoảng {{climate.low}} °C",
    why: "Ba lớp mỏng giữ nhiệt tốt hơn một áo dày và dễ cởi khi vào trong nhà. Mũ và găng chiếm rất ít chỗ.",
  }),
  r({
    id: "pack-freezing", phase: "prepare", bucket: 7, priority: 90,
    when: { flag: "freezing" }, conflict: "clothing-top",
    tags: ["hành lý"], source: "rule",
    title: "Xếp áo khoác chịu được dưới 0 °C, kèm mũ, găng và khăn",
    why: "Đêm ở {{dest.name}} tháng {{trip.month}} xuống khoảng {{climate.low}} °C. Giày đi tuyết và tất len là phần người ta hay bỏ quên.",
  }),
  r({
    id: "pack-modest", phase: "prepare", bucket: 7, priority: 82,
    when: { flag: "dressModest" },
    tags: ["hành lý", "văn hoá"], source: "dataset",
    title: "Xếp một bộ che vai và đầu gối cho đền chùa",
    why: "{{dest.name}} có nơi thờ tự mà khách hở vai hoặc hở đầu gối sẽ không được vào. Một khăn mỏng vừa che được vai vừa che được đầu.",
  }),
  r({
    id: "pack-strict-dress", phase: "prepare", bucket: 7, priority: 88,
    when: { flag: "dressStrict" },
    tags: ["hành lý", "văn hoá"], source: "dataset",
    title: "Chọn trang phục kín cho cả chuyến, không chỉ cho đền",
    why: "Ở {{dest.name}} quy chuẩn trang phục áp dụng cả ở nơi công cộng và trung tâm thương mại, không riêng nơi thờ tự.",
  }),
  r({
    id: "pack-trek", phase: "prepare", bucket: 7, priority: 84,
    when: { flag: "wantsTrekking" }, conflict: "footwear",
    tags: ["hành lý"], source: "rule",
    title: "Mang giày trekking đã đi rã và tất chống phồng",
    why: "Bạn chọn trekking. Giày mới mua là cách nhanh nhất để mất một ngày vì phồng chân.",
  }),
  r({
    id: "pack-walk-shoes", phase: "prepare", bucket: 7, priority: 60,
    conflict: "footwear",
    tags: ["hành lý"], source: "default",
    title: "Một đôi giày đi bộ cả ngày là đủ",
    why: "Phần lớn chuyến đi thành phố là bảy đến mười hai ki-lô-mét đi bộ mỗi ngày. Một đôi tốt hơn ba đôi vừa phải.",
  }),
  r({
    id: "pack-beach", phase: "prepare", bucket: 7, priority: 58,
    when: { flag: "wantsBeaches" },
    tags: ["hành lý"], source: "rule",
    title: "Xếp đồ tắm, khăn nhanh khô và kem chống nắng không hại san hô",
    why: "Bạn chọn biển. Một số khu bảo tồn cấm kem chống nắng có oxybenzone, nên mua trước ở nhà sẽ rẻ hơn.",
  }),
  r({
    id: "pack-dive", phase: "prepare", bucket: 7, priority: 72,
    when: { flag: "wantsDiving" },
    tags: ["hành lý", "sức khoẻ"], source: "rule",
    title: "Mang chứng chỉ lặn và không bay trong vòng mười tám giờ sau khi lặn",
    why: "Trung tâm lặn sẽ đòi chứng chỉ bản gốc hoặc bản điện tử. Đặt buổi lặn cuối cách chuyến bay về ít nhất một ngày.",
  }),
  r({
    id: "pack-photo", phase: "prepare", bucket: 7, priority: 54,
    when: { flag: "wantsPhotography" },
    tags: ["hành lý"], source: "rule",
    title: "Mang thẻ nhớ dự phòng và pin thứ hai",
    why: "Bạn chọn chụp ảnh. Sạc ở nơi lưu trú không phải lúc nào cũng có, nhất là khi đi cả ngày.",
  }),
  r({
    id: "pack-kids", phase: "prepare", bucket: 7, priority: 80,
    when: { flag: "youngKids" },
    tags: ["hành lý"], source: "rule",
    title: "Xếp đồ cho trẻ nhỏ: thuốc hạ sốt, bù nước, đồ chơi im lặng",
    why: "Thuốc trẻ em ở nước ngoài có liều và tên khác. Mang đủ cho cả chuyến thay vì mua tại chỗ.",
  }),
  r({
    id: "pack-water-filter", phase: "prepare", bucket: 7, priority: 56,
    when: { all: [{ flag: "waterUnsafe" }, { flag: "budgetLow" }] }, conflict: "water",
    tags: ["hành lý", "sức khoẻ"], source: "rule",
    title: "Mang bình nước có lọc thay vì mua nước đóng bình",
    why: "Nước máy ở {{dest.name}} không uống được, nhưng một bình lọc rẻ hơn mua nước cả chuyến và bớt rác nhựa.",
  }),
  r({
    id: "pack-first-aid", phase: "prepare", bucket: 7, priority: 68,
    tags: ["hành lý", "sức khoẻ"], source: "default",
    title: "Túi thuốc nhỏ: bù nước, giảm đau, băng, thuốc tiêu hoá",
    why: "Vấn đề thường gặp nhất của khách du lịch là rối loạn tiêu hoá và phồng chân, cả hai đều xử lý được nếu có sẵn đồ.",
  }),
  r({
    id: "pack-light", phase: "prepare", bucket: 7, priority: 50,
    tags: ["hành lý"], source: "default",
    title: "Cân hành lý và để trống một phần cho đồ mang về",
    why: "Phí quá cân thường đắt hơn giá vé bổ sung mua trước. Để trống khoảng ba ki-lô-gam là đủ cho đồ mua ở {{dest.name}}.",
  }),

  // ---------------------------------------------------- prepare: 2 days and the day before
  r({
    id: "cash-small", phase: "prepare", bucket: 2, priority: 70,
    tags: ["tiền"], source: "rule",
    title: "Đổi một ít {{dest.currency.name}} để dùng trong giờ đầu",
    why: "Đủ cho một chuyến xe và một bữa ăn. Đổi phần lớn ở sân bay là tỉ giá kém nhất, nhưng không có đồng nào thì bất lợi hơn.",
  }),
  r({
    id: "confirm-bookings", phase: "prepare", bucket: 2, priority: 72,
    tags: ["lịch trình"], source: "default",
    title: "Gọi xác nhận lại nơi lưu trú và xe đón",
    why: "Một cuộc gọi phát hiện ra đặt phòng bị huỷ hoặc nhầm ngày, lúc còn kịp xử lý.",
  }),
  r({
    id: "weather-check", phase: "prepare", bucket: 2, priority: 60,
    tags: ["lịch trình"], source: "default",
    title: "Xem dự báo thời tiết và đổi thứ tự ngày nếu cần",
    why: "Số liệu khí hậu trong công cụ này là giá trị trung bình nhiều năm, không phải dự báo. Một ngày mưa to thì đổi ngày ngoài trời sang ngày khác.",
  }),
  r({
    id: "charge-download", phase: "prepare", bucket: 1, priority: 58,
    tags: ["kết nối"], source: "default",
    title: "Sạc đầy, tải sẵn bản đồ và vé vào bộ nhớ máy",
    why: "Vé ở dạng ảnh chụp dùng được khi không có mạng; vé trong ứng dụng cần đăng nhập thì không.",
  }),
  r({
    id: "airport-buffer", phase: "prepare", bucket: 1, priority: 76,
    tags: ["lịch trình"], source: "dataset",
    title: "Tính {{dest.departure.airportBuffer}} phút ở sân bay cho chuyến về",
    why: "Con số này là khoảng đệm hợp lý cho sân bay {{dest.name}}, gồm cả thủ tục hoàn thuế nếu có. Chiều đi thường cần ít hơn.",
  }),
  r({
    id: "final-doc-check", phase: "prepare", bucket: 1, priority: 94,
    tags: ["giấy tờ"], source: "default",
    title: "Kiểm tra lần cuối: hộ chiếu, thị thực, vé, bảo hiểm, thẻ",
    why: "Năm thứ này mà thiếu một thì không đi được. Soát trên tay, không soát trong đầu.",
  }),

  // ---------------------------------------------------- arrival
  r({
    id: "arrival-taxi-scam", phase: "arrival", priority: 94,
    tags: ["an toàn", "di chuyển"], source: "dataset",
    title: "Tránh bẫy xe ở sảnh đến",
    why: "{{dest.taxiScam}}",
  }),
  r({
    id: "arrival-money", phase: "arrival", priority: 82,
    tags: ["tiền"], source: "rule",
    title: "Rút {{dest.currency.name}} ở máy của ngân hàng trong nhà ga",
    why: "Tỉ giá máy rút tiền thường tốt hơn quầy đổi. Chọn trả bằng {{dest.currency.code}} chứ không chọn quy đổi sang tiền nước bạn.",
  }),
  r({
    id: "arrival-pass", phase: "arrival", priority: 80,
    when: { truthy: "dest.pass" },
    tags: ["di chuyển"], source: "dataset",
    title: "Mua {{dest.pass.name}}",
    why: "{{dest.pass.note}}",
  }),
  r({
    id: "arrival-no-pass", phase: "arrival", priority: 50,
    when: { not: { truthy: "dest.pass" } },
    tags: ["di chuyển"], source: "dataset",
    title: "Không có thẻ giao thông đáng mua ở đây",
    why: "Dữ liệu điểm đến không có thẻ hay vé gộp nào hợp với khách ngắn ngày. Trả từng chuyến hoặc thuê xe theo ngày.",
  }),
  r({
    id: "arrival-sim-pickup", phase: "arrival", priority: 72,
    tags: ["kết nối"], source: "default",
    title: "Kích hoạt eSIM hoặc lấy SIM trước khi rời nhà ga",
    why: "Quầy trong sân bay đắt hơn trong phố nhưng rẻ hơn việc đi lạc. Thử gọi và mở bản đồ trước khi ra khỏi cửa.",
  }),
  r({
    id: "arrival-first24-light", phase: "arrival", priority: 68,
    tags: ["lịch trình"], source: "rule",
    title: "Giữ 24 giờ đầu nhẹ nhàng",
    why: "Lệch giờ và chuyến bay dài làm ngày đầu kém hiệu quả. Một vòng đi bộ quanh nơi ở và một bữa gần đó là đủ.",
  }),
  r({
    id: "arrival-first24-altitude", phase: "arrival", priority: 92,
    when: { flag: "highAltitude" },
    tags: ["sức khoẻ"], source: "dataset",
    title: "Ngày đầu ở {{dest.health.altitude}} m: không leo, không rượu",
    why: "Đây là ngày hay xảy ra bệnh độ cao nhất. Uống nhiều nước, ăn nhẹ, và nếu đau đầu không giảm thì xuống thấp hơn.",
  }),
  r({
    id: "arrival-water", phase: "arrival", priority: 86,
    when: { flag: "waterUnsafe" }, conflict: "water",
    tags: ["sức khoẻ"], source: "dataset",
    title: "Không uống nước máy; mua nước bình ngay khi tới",
    why: "{{dest.health.note}}",
  }),
  r({
    id: "arrival-water-caution", phase: "arrival", priority: 70,
    when: { flag: "waterCaution" }, conflict: "water",
    tags: ["sức khoẻ"], source: "dataset",
    title: "Nước máy đã xử lý nhưng vài ngày đầu nên dùng nước bình",
    why: "{{dest.health.note}}",
  }),
  r({
    id: "arrival-hospital", phase: "arrival", priority: 78,
    tags: ["an toàn", "sức khoẻ"], source: "dataset",
    title: "Lưu bệnh viện gần nhất vào điện thoại",
    why: "{{dest.health.hospital}} Lưu địa chỉ ở dạng ngoại tuyến, không chỉ lưu tên.",
  }),
  r({
    id: "arrival-register", phase: "arrival", priority: 64,
    when: { in: ["dest.iso2", ["VN", "ID", "MA"]] },
    tags: ["giấy tờ"], source: "rule",
    title: "Kiểm tra việc khai báo lưu trú",
    why: "Ở một số nước, nơi lưu trú phải khai báo khách nước ngoài. Khách sạn làm thay, nhưng nhà cho thuê ngắn ngày thì nhiều khi không.",
  }),
  r({
    id: "arrival-language", phase: "arrival", priority: 56,
    when: { flag: "englishLimited" },
    tags: ["văn hoá"], source: "dataset",
    title: "Học năm câu bằng {{dest.languages}}",
    why: "Tiếng Anh ở {{dest.name}} không phổ biến rộng. Chào, cảm ơn, bao nhiêu tiền, không ăn được món này, và nhờ giúp — năm câu này đi được rất xa.",
  }),

  // ---------------------------------------------------- culture and safety
  r({
    id: "culture-dress", phase: "culture", priority: 88,
    when: { flag: "religiousSites" },
    tags: ["văn hoá"], source: "dataset",
    title: "Quy tắc ở nơi thờ tự",
    why: "Che vai và đầu gối, bỏ giày nếu thấy người khác bỏ, và không chụp ảnh khi đang có lễ. Đi vòng theo hướng người địa phương đi.",
  }),
  r({
    id: "culture-photo-people", phase: "culture", priority: 72,
    tags: ["văn hoá"], source: "default",
    title: "Xin phép trước khi chụp chân dung",
    why: "Ở nơi có nhiều khách du lịch, người bán hàng và người biểu diễn coi việc bị chụp là một giao dịch. Hỏi trước thì vừa lịch sự vừa tránh tranh cãi.",
  }),
  r({
    id: "culture-tipping", phase: "culture", priority: 66,
    tags: ["văn hoá", "tiền"], source: "default",
    title: "Tìm hiểu tập quán tiền tip trước bữa đầu tiên",
    why: "Tip quá nhiều và tip quá ít đều gây khó xử. Mức đúng khác nhau rất xa giữa các nước trong dữ liệu này.",
  }),
  r({
    id: "culture-emergency", phase: "culture", priority: 96,
    tags: ["an toàn"], source: "dataset",
    title: "Số cấp cứu: cảnh sát {{dest.emergency.police}}, cứu hoả {{dest.emergency.fire}}, cấp cứu {{dest.emergency.ambulance}}",
    why: "{{dest.emergency.note}}",
  }),
  r({
    id: "culture-solo-night", phase: "culture", priority: 74,
    when: { flag: "solo" },
    tags: ["an toàn"], source: "rule",
    title: "Gửi lịch trình cho một người ở nhà",
    why: "Đi một mình thì không ai biết bạn lẽ ra phải ở đâu. Một tin nhắn mỗi tối là đủ để người khác biết khi nào cần lo.",
  }),
  r({
    id: "culture-nightlife-drinks", phase: "culture", priority: 70,
    when: { flag: "wantsNightlife" },
    tags: ["an toàn"], source: "rule",
    title: "Không rời mắt khỏi đồ uống và tự đi về",
    why: "Bạn chọn đời sống về đêm. Phần lớn rủi ro về đêm với khách du lịch bắt đầu từ việc để người lạ gọi đồ hoặc dẫn đường về.",
  }),
  r({
    id: "culture-kids-crowd", phase: "culture", priority: 72,
    when: { flag: "youngKids" },
    tags: ["an toàn"], source: "rule",
    title: "Thống nhất điểm hẹn nếu bị tách ở chỗ đông",
    why: "Chợ và quảng trường ở {{dest.name}} rất đông. Viết số điện thoại của bạn vào thứ gì trẻ mang trên người.",
  }),
  r({
    id: "culture-laws", phase: "culture", priority: 84,
    when: { truthy: "dest.laws" },
    tags: ["pháp luật"], source: "dataset",
    title: "Những luật khách du lịch hay vi phạm ở {{dest.name}}",
    why: "Những điều này không hiển nhiên với người mới tới và đã dẫn tới xử phạt thật.",
  }),

  // ---------------------------------------------------- departure
  r({
    id: "departure-tax-refund", phase: "departure", priority: 80,
    tags: ["tiền", "cần xác minh"], source: "dataset",
    title: "Hoàn thuế",
    why: "{{dest.departure.taxRefund}}",
  }),
  r({
    id: "departure-prohibited", phase: "departure", priority: 88,
    when: { truthy: "dest.departure.prohibited" },
    tags: ["pháp luật"], source: "dataset",
    title: "Không mang về: {{dest.departure.prohibited}}",
    why: "Những thứ này bị giữ ở hải quan, và một số trường hợp là tội hình sự chứ không chỉ bị tịch thu.",
  }),
  r({
    id: "departure-souvenirs", phase: "departure", priority: 64,
    tags: ["mua sắm"], source: "dataset",
    title: "Đồ đáng mang về và mua ở đâu",
    why: "Mua ở nơi làm ra thì rẻ hơn và biết được nguồn. Để việc mua vào ngày gần cuối, sau khi đã biết giá thật.",
  }),
  r({
    id: "departure-weigh", phase: "departure", priority: 58,
    tags: ["hành lý"], source: "default",
    title: "Cân lại hành lý tối trước khi bay",
    why: "Phí quá cân ở sân bay thường cao gấp nhiều lần phí mua trước trên mạng.",
  }),
  r({
    id: "departure-leftover-cash", phase: "departure", priority: 54,
    tags: ["tiền"], source: "rule",
    title: "Dùng hết {{dest.currency.name}} còn lại",
    why: "Tiền lẻ và tiền xu thường không đổi lại được. Dùng ở sân bay hoặc cho vào hộp quyên góp trước khi qua cửa.",
  }),
  r({
    id: "departure-review-docs", phase: "departure", priority: 76,
    tags: ["giấy tờ"], source: "default",
    title: "Kiểm tra yêu cầu nhập cảnh của nước bạn khi về",
    why: "Một số nước yêu cầu khai báo thực phẩm, hàng mua và tiền mặt trên một mức nhất định. Khai thì mất vài phút, không khai thì bị phạt.",
  }),
  r({
    id: "departure-return-timing", phase: "departure", priority: 70,
    tags: ["lịch trình"], source: "dataset",
    title: "Giờ ra sân bay cho chuyến về",
    why: "Tính {{dest.departure.airportBuffer}} phút ở sân bay, cộng thời gian di chuyển từ nơi ở, cộng thêm giờ cao điểm nếu bay vào buổi sáng.",
  }),
]);

/**
 * Run a rule set over a fact bag and return the items it produces, already
 * de-duplicated and with conflicts resolved.
 *
 * Resolution order: rules whose condition holds are collected; items sharing a
 * `conflict` key keep only the highest priority one, and each loser is recorded
 * in `resolutions` so the interface can show why it is not in the list.
 * Identical item ids collapse to the first occurrence.
 *
 * @param {object} facts A fact bag from `deriveFacts`.
 * @param {readonly object[]} [rules] The rule set. Defaults to {@link RULES}.
 * @returns {{items: object[], resolutions: object[], fired: string[]}}
 *   `items` are `{id, phase, bucket, title, why, when, priority, tags, source, ruleId}`
 *   sorted by phase order then descending priority. `resolutions` are
 *   `{conflict, winner, loser, reason}`. `fired` lists the rule ids that matched.
 * @throws {TypeError} When `facts` is not an object.
 * @example
 * const { items, resolutions } = applyRules(facts);
 * items.filter((item) => item.phase === "prepare").length;
 */
export function applyRules(facts, rules = RULES) {
  if (facts === null || typeof facts !== "object") {
    throw new TypeError("applyRules: facts must be an object");
  }
  const list = Array.isArray(rules) ? rules : RULES;
  const fired = [];
  const produced = [];

  for (const rule of list) {
    if (!rule || typeof rule !== "object" || !rule.id) continue;
    if (!evaluate(rule.when, facts)) continue;
    fired.push(rule.id);
    const parts = Array.isArray(rule.items) && rule.items.length ? rule.items : [rule];
    for (const part of parts) {
      produced.push({
        id: part.id ?? rule.id,
        phase: part.phase ?? rule.phase ?? "prepare",
        bucket: part.bucket ?? rule.bucket ?? null,
        title: fillTemplate(part.title ?? rule.title ?? "", facts).trim(),
        why: fillTemplate(part.why ?? rule.why ?? "", facts).trim(),
        when: bucketLabel(part.bucket ?? rule.bucket ?? null, part.phase ?? rule.phase),
        priority: part.priority ?? rule.priority ?? 50,
        tags: [...(part.tags ?? rule.tags ?? [])],
        source: part.source ?? rule.source ?? "rule",
        conflict: part.conflict ?? rule.conflict ?? null,
        ruleId: rule.id,
      });
    }
  }

  // Conflicts: highest priority wins, ties break on rule order (stable).
  const resolutions = [];
  const winners = new Map();
  for (const item of produced) {
    if (!item.conflict) continue;
    const current = winners.get(item.conflict);
    if (!current || item.priority > current.priority) winners.set(item.conflict, item);
  }
  const kept = [];
  const seen = new Set();
  for (const item of produced) {
    if (item.conflict) {
      const winner = winners.get(item.conflict);
      if (winner !== item) {
        resolutions.push({
          conflict: item.conflict,
          winner: winner.id,
          loser: item.id,
          reason: `"${winner.title}" có mức ưu tiên ${winner.priority} cao hơn ${item.priority}`,
        });
        continue;
      }
    }
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    kept.push(item);
  }

  const phaseOrder = new Map(PHASES.map((phase, index) => [phase.id, index]));
  const bucketOrder = new Map(BUCKETS.map((bucket, index) => [bucket.days, index]));
  kept.sort((a, b) => {
    const phaseDelta = (phaseOrder.get(a.phase) ?? 99) - (phaseOrder.get(b.phase) ?? 99);
    if (phaseDelta !== 0) return phaseDelta;
    if (a.bucket !== b.bucket) {
      return (bucketOrder.get(a.bucket) ?? 99) - (bucketOrder.get(b.bucket) ?? 99);
    }
    return b.priority - a.priority;
  });

  return { items: kept, resolutions, fired };
}

function bucketLabel(bucket, phase) {
  if (bucket !== null && bucket !== undefined) {
    const found = BUCKETS.find((entry) => entry.days === bucket);
    if (found) return found.label;
  }
  if (phase === "arrival") return "24 giờ đầu";
  if (phase === "culture") return "Suốt chuyến";
  if (phase === "departure") return "Ngày cuối";
  return "Trước khi đi";
}
