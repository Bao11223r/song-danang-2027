const SPOKEN_DIGITS = {khong:0,mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,lam:5,sau:6,bay:7,tam:8,chin:9};

function numericText(input) {
  return normalized(input.replace(/\btôi\b/gi, "mình").replace(/₫/g, "đ")).replace(/[–—−]/g, "-").replace(/\bcua toi\b/g, "cua minh").replace(/\s+/g, " ");
}
function keepsNumberPrivate(text) {
  return /^(?:__skip_number|bo qua|thoi|de sau|noi sau|khong biet|chua biet|tuy ban|tuy song)[.!?]*$/.test(text)
    || /(?:khong|chua) (?:muon |tien |can )?(?:noi|chia se|tiet lo|tra loi|cung cap|cong khai)|(?:xin |cho minh )?bo qua(?: cau nay)?$|de rieng tu|giu rieng/.test(text);
}

function numberToken(text, money) {
  if (!/\d/.test(text)) {
    if (/\b(?:noi|de|hom|ngay|tuan|thang) sau\b/.test(text)) return null;
    text = text.replace(/\b((?:mot|hai|ba|bon|nam|sau|bay|tam|chin) (?:muoi|chuc)|muoi)(?: (mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin))?\b|\b(khong|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin)\b/, (_, tens, ones, single) =>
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

function readNumberReply(input, money = false, bareUnit = () => 1000) {
  const clean = numericText(input).replace(/^~\s*(?=\d)/, "khoang ");
  const text = money ? clean.replace(/\b(?:moi|mot|1|hang) thang\b/g, "").trim() : clean;
  if (money && typeof TypedIntent !== "undefined" && TypedIntent.nonMoney(text)) return null;
  if (keepsNumberPrivate(text) || (!/\d/.test(text) && /\b(?:chua biet|chua ro|chua chot|khong chac)\b/.test(text))) return {kind:"private"};
  if (money && /^(?:khong|khong mua|khong chi|khong can|du do roi)[.!?]*$/.test(text)) return {kind:"exact",low:0,high:0};
  if (/^(?:-\s*\d|am\s+)|\b(?:la|nhap|gop|dong|chi|thanh toan)\s*-\s*\d/.test(text)) return null;
  const value = (part, inherited = 0) => {
    if (!part) return NaN;
    if (!money) return part.number;
    const multiplier = part.unit || (part.grouped || part.number >= 10000 ? 1 : inherited || bareUnit(part.number));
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
  if (/\b(?:toi da|khong qua|duoi|chua toi|tro xuong|do lai)\b/.test(text)) return {kind:"max",high:n};
  if (/\b(?:tren|hon|tu (?=\d))\b/.test(text)) return {kind:"min",low:n};
  return {kind:/\b(?:khoang|tam|uoc chung|uoc luong|xap xi|chung)\b/.test(text) ? "approx" : "exact",low:n,high:n};
}

const NUMBER_FIELDS = {
  age: {field:"age",min:10,max:80,fallback:null},
  income: {field:"income",min:0,max:1e9,fallback:null,money:true},
  payday: {field:"payday",min:1,max:31,fallback:null,useHigh:true},
  room: {field:"room",min:1,max:4,fallback:2},
  months: {field:"months",min:1,fallback:null,useHigh:true},
  gear: {field:"gearAmt",min:0,max:100000000,fallback:0,money:true,useHigh:true},
  shopping: {field:"shopAmt",min:0,max:100000000,fallback:0,money:true,useHigh:true},
};

function incomeReply(input, occupation) {
  // Trong câu hỏi thu nhập, số ngắn diễn tả triệu đồng. Khoản góp vẫn dùng quy ước riêng.
  const shortIncome = amount => amount < (occupation === "student" ? 100 : 1000) ? 1e6 : 1e3;
  return readNumberReply(input, true, shortIncome);
}

function surveyNumber(step, input, u) {
  const config = NUMBER_FIELDS[step];
  const text = numericText(input);
  const min = config.min, max = step === "months" ? maxMonths(u) : config.max;
  const exact = n => ({kind:"exact",low:n,high:n});
  let reply;
  if (keepsNumberPrivate(text)) reply = {kind:"private"};
  else if (step === "income") {
    reply = /^(?:(?:minh|em) )?(?:hien |hien tai )?(?:chua|khong) co (?:thu nhap|luong|tien tieu)[.!?]*$/.test(text)
      ? exact(0) : incomeReply(input, u.profile.occupation);
  } else if (step === "payday" && !/\d/.test(text)) {
    const periods = [["dau thang",1],["giua thang",15],["cuoi thang",31]];
    const period = periods.find(([name]) => text.includes(name));
    if (period) reply = {kind:"approx",low:period[1],high:period[1]};
  } else if (step === "room" && !/\bkhong\b/.test(text) && /\b(?:o rieng|phong rieng|mot minh)\b/.test(text)) {
    reply = exact(1);
  } else if (step === "months" && !/\d/.test(text) && /\b(?:toi da|den luc di|truoc chuyen di|het han|lau nhat|cang som cang tot)\b/.test(text)) {
    reply = exact(text.includes("cang som") ? 1 : max);
  } else if (config.money && /\b(?:khong (?:can |dinh )?mua|khoi mua|da co du|co het roi|xai do cu|dung do cu)\b/.test(text)) {
    reply = exact(0);
  }
  reply ??= readNumberReply(input, config.money);
  const errors = {
    age:"Bạn nói lại tuổi giúp mình nha. Mình hỏi để chuẩn bị dự toán.",
    income:"Mình chưa rõ bạn muốn lấy mức thu nhập nào để tính. Bạn nói thêm giúp mình nha?",
    payday:"Mình chưa rõ ngày nhận tiền của bạn. Bạn thường nhận vào lúc nào trong tháng?",
    room:"Mình đang tính cho phòng từ một đến bốn người. Bạn định ở chung mấy người một phòng?",
    months:(hasDates(u) ? "Từ giờ đến chuyến đi mình" : "Mình") + " có thể chia tối đa " + max + " tháng. Bạn muốn góp trong bao lâu?",
    gear:"Bạn muốn để riêng bao nhiêu cho đồ đi biển?",
    shopping:"Bạn muốn dành bao nhiêu tiền mua quà?",
  };
  if (!reply) return {error:errors[step]};

  const {kind, low, high} = reply;
  const lower = Math.max(min, low ?? min), upper = Math.min(max, high ?? max);
  if (kind !== "private" && lower > upper) return {error:errors[step]};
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

function spokenMoney(amount) {
  return amount >= 1000000 && amount % 10000 === 0
    ? (amount / 1000000).toLocaleString("vi-VN") + " triệu" : fmt(amount);
}

function numericDecisionText(step, result, u) {
  const {reply, applied} = result;
  const {kind} = reply;
  if (kind === "exact" && step !== "income") return "";
  switch (step) {
    case "age":
      return kind === "private" ? "Mình bỏ qua tuổi và dùng giá vé phổ thông để dự trù nha." : "Mình ghi theo khoảng tuổi bạn nói và lấy giá vé phổ thông để dự trù.";
    case "income":
      if (kind === "private") return "Được, mình bỏ qua phần thu nhập và vẫn chia lịch góp cho bạn.";
      if (kind === "max") return "Mình sẽ lưu ý mức tối đa bạn vừa nói khi chia lịch góp.";
      if (applied === 0) return "Mình hiểu hiện bạn chưa có thu nhập. Mình sẽ chia lịch theo thời gian bạn chọn.";
      return "Mình tính theo " + spokenMoney(applied) + " mỗi tháng" + (kind === "range" ? " cho dễ dự trù nhé." : " nhé.");
    case "payday":
      return applied === 31 ? "Mình đặt lịch góp vào ngày cuối mỗi tháng."
        : "Mình lấy ngày " + (applied || TRIP.reminderDay) + " làm mốc góp nhé.";
    case "room":
      return "Mình tạm chia tiền phòng cho " + applied + " người.";
    case "months":
      return "Mình chia lịch góp trong " + (applied || maxMonths(u)) + " tháng để mỗi kỳ nhẹ hơn.";
    default:
      return kind === "private" ? "Mình để khoản tự chi này trống trong dự toán. Bạn có thể bổ sung sau." : "Mình tạm dự trù " + fmt(applied) + " cho khoản này.";
  }
}
