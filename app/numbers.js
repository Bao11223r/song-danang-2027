const SPOKEN_DIGITS = {khong:0,mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,lam:5,sau:6,bay:7,tam:8,chin:9};

function numericText(input) {
  return normalized(input.replace(/\btôi\b/gi, "mình").replace(/₫/g, "đ")).replace(/[–—−]/g, "-");
}
function keepsNumberPrivate(text) {
  return /^(?:__skip_number|bo qua|de sau|noi sau|khong biet|chua biet|tuy ban|tuy song)[.!?]*$/.test(text)
    || /(?:khong|chua) (?:muon |tien |can )?(?:noi|chia se|tiet lo|tra loi|cung cap|cong khai)|(?:xin |cho minh )?bo qua(?: cau nay)?$|de rieng tu|giu rieng/.test(text);
}

function numberToken(text, money) {
  if (!/\d/.test(text)) {
    if (/\b(?:noi|de|hom|ngay|tuan|thang) sau\b/.test(text)) return null;
    text = text.replace(/\b((?:hai|ba|bon|nam|sau|bay|tam|chin) muoi|muoi)(?: (mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin))?\b|\b(khong|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin)\b/, (_, tens, ones, single) =>
      String(single ? SPOKEN_DIGITS[single] : (tens === "muoi" ? 10 : SPOKEN_DIGITS[tens.split(" ")[0]] * 10) + (SPOKEN_DIGITS[ones] ?? 0)));
  }
  const pattern = money
    ? /(\d+(?:[.,]\d+)*)(?:\s*(trieu|tr|cu|m)(?=$|[^a-z])(?:\s*(ruoi|\d{1,3})(?![\d.,]))?|\s*(nghin|ngan|k|vnd|dong|d)(?![a-z]))?/g
    : /(\d+(?:[.,]\d+)*)/g;
  const matches = [...text.matchAll(pattern)];
  if (matches.length !== 1) return null;
  const [, digits, million, fraction, small] = matches[0];
  const unit = million ? 1e6 : /^(k|ngan|nghin)$/.test(small || "") ? 1000 : small ? 1 : 0;
  const grouped = money && unit !== 1e6 && /^\d{1,3}(?:[.,]\d{3})+$/.test(digits);
  const number = Number(grouped ? digits.replace(/[.,]/g, "") : digits.replace(",", "."));
  if (!Number.isFinite(number)) return null;
  return {number, unit, fraction, grouped};
}

function readNumberReply(input, money = false) {
  const clean = numericText(input);
  const text = money ? clean.replace(/\b(?:moi|mot|1) thang\b/g, "").trim() : clean;
  if (keepsNumberPrivate(text) || (!/\d/.test(text) && /\b(?:chua biet|chua ro|chua chot|khong chac)\b/.test(text))) return {kind:"private"};
  if (money && /^(?:khong|khong mua|khong chi|khong can|du do roi)[.!?]*$/.test(text)) return {kind:"exact",low:0,high:0};
  if (/^(?:-\s*\d|am\s+)|\b(?:la|nhap|gop|dong|chi|thanh toan)\s*-\s*\d/.test(text)) return null;
  const value = (part, inherited = 0) => {
    if (!part) return NaN;
    if (!money) return part.number;
    const multiplier = part.unit || (part.grouped || part.number >= 10000 ? 1 : inherited || 1000);
    const fraction = part.fraction === "ruoi" ? 500000 : part.fraction ? Number(part.fraction.padEnd(3,"0")) * 1000 : 0;
    return Math.round(part.number * multiplier + fraction);
  };
  const parts = text.split(/\s*[-~]\s*|\s+(?:cho den|den|toi(?! da\b| thieu\b)|hoac)\s+/);
  if (parts.length === 2) {
    // Người dùng có thể nói từ hoặc giới thiệu khoản tiền trước đầu khoảng.
    const first = numberToken(parts[0].replace(/\btu\s+(?=\S)/g,""), money);
    const second = numberToken(parts[1], money);
    const low = value(first, second?.unit), high = value(second, first?.unit);
    return Number.isSafeInteger(low) && Number.isSafeInteger(high) && low <= high ? {kind:low === high ? "exact" : "range",low,high} : null;
  }
  if (parts.length !== 1) return null;
  const n = value(numberToken(text, money));
  if (!Number.isSafeInteger(n)) return null;
  if (/\b(?:it nhat|toi thieu|tro len|khong duoi)\b/.test(text)) return {kind:"min",low:n};
  if (/\btren duoi\b/.test(text)) return {kind:"approx",low:n,high:n};
  if (/\b(?:toi da|khong qua|duoi|tro xuong|do lai)\b/.test(text)) return {kind:"max",high:n};
  if (/\b(?:tren|tu (?=\d))\b/.test(text)) return {kind:"min",low:n};
  return {kind:/\b(?:khoang|tam|uoc chung|uoc luong|chung)\b/.test(text) ? "approx" : "exact",low:n,high:n};
}

const NUMBER_FIELDS = {
  age: {field:"age",min:10,max:80,example:"22 hoặc 21–23",fallback:null},
  income: {field:"income",min:100000,max:1e9,example:"5–7 triệu",fallback:null,money:true},
  payday: {field:"payday",min:1,max:28,example:"ngày 10 hoặc 10–12",fallback:null,useHigh:true},
  room: {field:"room",min:1,max:4,example:"2 hoặc 2–3 người",fallback:2},
  months: {field:"months",min:1,example:"3 hoặc 3–5 tháng",fallback:null,useHigh:true},
  gear: {field:"gearAmt",min:0,max:100000000,example:"300–500k",fallback:0,money:true,useHigh:true},
  shopping: {field:"shopAmt",min:0,max:100000000,example:"200–350k",fallback:0,money:true,useHigh:true},
};

function surveyNumber(step, input, u) {
  const config = NUMBER_FIELDS[step];
  const text = numericText(input);
  const min = config.min, max = step === "months" ? maxMonths(u) : config.max;
  const reply = step === "room" && /\b(?:o rieng|phong rieng|mot minh)\b/.test(text)
    ? {kind:"exact",low:1,high:1}
    : step === "months" && /\b(?:toi da|den luc di|het han|lau nhat)\b/.test(text) && !/\d/.test(text)
      ? {kind:"exact",low:max,high:max}
      : readNumberReply(input, config.money);
  const error = config.money
    ? "Bạn cho mình một số tiền có đơn vị, ví dụ " + config.example + ". Có thể chọn Bỏ qua."
    : "Bạn nhập trong khoảng " + min + "–" + max + ", hoặc chọn Bỏ qua nha.";
  if (!reply) return {error};

  const {kind, low, high} = reply;
  const lower = Math.max(min, low ?? min), upper = Math.min(max, high ?? max);
  if (kind !== "private" && (lower > upper || (step === "income" && high === 0))) return {error};
  let applied = kind === "private" ? config.fallback : config.useHigh ? (high == null ? lower : upper) : lower;
  if (step === "age" && (kind === "range" || kind === "min" || kind === "max")) applied = null;
  if (step === "income" && kind === "max") applied = null;
  if (step === "room" && kind === "max") applied = upper;
  return {reply, applied, field:config.field};
}

function applySurveyNumber(profile, {reply, applied, field}) {
  profile[field] = applied;
  if (reply.kind === "exact") delete profile[field + "Answer"];
  else profile[field + "Answer"] = reply;
  if (field === "gearAmt") profile.gear = applied > 0 ? "some" : "none";
  if (field === "shopAmt") profile.shopping = applied > 0;
}

function numberDescription(profile, field, format = String) {
  const answer = profile[field + "Answer"];
  if (!answer) return Number.isFinite(profile[field]) ? format(profile[field]) : "Chưa nhập";
  if (answer.kind === "private") return "Không chia sẻ";
  if (answer.kind === "range") return format(answer.low) + "–" + format(answer.high);
  if (answer.kind === "max") return "Tối đa " + format(answer.high);
  if (answer.kind === "min") return "Từ " + format(answer.low);
  return "Khoảng " + format(answer.low);
}

function numericDecisionText(step, result, u) {
  const {reply, applied} = result;
  const {kind} = reply;
  if (kind === "exact") return "";
  switch (step) {
    case "age":
      return kind === "private" ? "Mình bỏ qua tuổi và dùng giá vé phổ thông để dự trù nha." : "Mình ghi theo khoảng tuổi bạn nói và lấy giá vé phổ thông để dự trù.";
    case "income":
      if (kind === "private") return "Bạn có thể giữ riêng thu nhập. Mình sẽ chia lịch theo mục tiêu quỹ và thời gian bạn chọn.";
      if (kind === "max") return "Mình sẽ dùng mức trần này để báo nếu tiền góp dự kiến quá cao.";
      return "Mình tạm lấy " + fmt(applied) + " mỗi tháng để tính mức góp vừa sức.";
    case "payday":
      return "Mình dùng ngày " + (applied || TRIP.reminderDay) + " làm mốc góp mỗi tháng.";
    case "room":
      return "Mình tạm chia tiền phòng cho " + applied + " người.";
    case "months":
      return "Mình chia lịch góp trong " + (applied || maxMonths(u)) + " tháng để mỗi kỳ nhẹ hơn.";
    default:
      return kind === "private" ? "Mình để khoản tự chi này trống trong dự toán. Bạn có thể bổ sung sau." : "Mình tạm dự trù " + fmt(applied) + " cho khoản này.";
  }
}
