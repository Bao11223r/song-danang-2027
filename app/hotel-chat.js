const HotelChat = (() => {
  const steps = ["hotelStars","hotelArea","hotelServices","hotelMix","hotelSharing","hotelParty","hotelLimit","hotelPick"];
  const chips = entries => entries.map(([value,label]) => ({label,value:"__hotel:" + value}));
  const options = Object.entries;
  const findSelection = value => {
    const [hotelId, roomId] = value.split("/");
    const hotel = HOTEL_DATA.hotels.find(h => h.id === hotelId);
    return hotel?.rooms.some(r => r.id === roomId && r.rate) ? {hotelId,roomId} : undefined;
  };
  const matchesArea = (wanted, actual) => !wanted || wanted === "any" || wanted === actual ||
    (wanted === "beach" && actual === "resort") || (wanted === "center" && actual === "river");

  function next(profile) {
    const p = profile.lodging || {};
    for (const [index, key] of ["stars","area","services","mix","sharing","groups","limit","selection"].entries()) {
      if (key === "limit" && p.groups?.length === 0) continue;
      if (!Object.hasOwn(p,key)) return steps[index];
    }
    return null;
  }
  const servicesFor = (h, room) => [...new Set([...h.services, ...room.services])];

  function suggestions(p) {
    const rows = HOTEL_DATA.hotels.filter(h => (!p.stars || h.stars === p.stars) && matchesArea(p.area,h.area))
      .flatMap(h => h.rooms.filter(r => r.rate &&
        (p.services || []).every(s => servicesFor(h,r).includes(s)))
        .map(r => ({hotel:h,room:r,night:r.rate * Math.max(1,lodgingRooms(p.groups || [],Math.min(p.limit || r.capacity,r.capacity)).reduce((a,b)=>a+b.count,0))})));
    return rows.sort((a,b)=>a.night-b.night).slice(0,3);
  }
  function askHotel(step, q) {
    const p = surveyUser().profile.lodging || {};
    switch (step) {
      case "hotelStars":
        return q("Bạn muốn ở khách sạn mấy sao?", chips([...Object.entries(HOTEL_DATA.tiers).map(([k,v]) =>
          [k,k + " sao · " + short(v.low) + "–" + short(v.high) + "/đêm dự trù"]),["any","Linh hoạt"]]));
      case "hotelArea":
        return q("Bạn muốn ở gần biển, trung tâm hay khu nào khác?", chips([...options(HOTEL_DATA.areas),["any","Ở đâu cũng được"]]));
      case "hotelServices":
        return q("Có tiện ích nào bạn muốn có khi ở khách sạn không?" +
          `<div class="pick hotel-chat-services" aria-label="Tiện ích khách sạn">${options(HOTEL_DATA.services).map(([key,label]) =>
            `<button type="button" class="toggle" data-id="${key}" aria-pressed="false">${label}</button>`).join("")}</div>`,
          chips([["done","Tiếp tục"],["none","Không cần tiện ích cụ thể"]]));
      case "hotelMix":
        return q("Trong đoàn có cả nam và nữ không? Mình hỏi để xếp phòng theo cách bạn muốn.",
          chips([["both","Có cả nam và nữ"],["one","Cùng giới"],["private","Giữ riêng"]]));
      case "hotelSharing":
        return q("Đoàn muốn ở chung hay chia phòng nam và nữ?",
          chips([["together","Ở chung"],["separate","Chia nam và nữ"],["later","Chia sau"]]));
      case "hotelParty":
        return q(p.sharing === "separate" ? "Đoàn có bao nhiêu nam và bao nhiêu nữ?" : "Đoàn có bao nhiêu người đi, kể cả bạn?",
          chips([["later","Chưa chốt số người"]]));
      case "hotelLimit":
        return q("Bạn muốn tối đa mấy người mỗi phòng hoặc căn? Mình sẽ tính theo sức chứa của phòng bạn chọn.",
          chips([["any","Theo sức chứa phòng"]]));
      default: {
        const rows = suggestions(p);
        const choices = rows.map(({hotel:h,room:r})=>[h.id+"/"+r.id,h.name+" · "+r.name+" · "+short(r.rate)+"/đêm"]);
        const note = rows.length ? "Mình tìm được các phòng này. Bạn muốn lấy phòng nào để tính dự toán?"
          : "Chưa có phòng đã tra giá khớp hết yêu cầu. Bạn có thể xem danh bạ hoặc giữ dự trù tạm.";
        return q(note, chips([...choices,["browse","Xem khách sạn"],["estimate","Dùng dự trù tạm"]]));
      }
    }
  }

  const serviceWords = {breakfast:/an sang|bua sang|buffet/,pool:/ho boi|be boi/,kitchen:/\bbep\b|nau an/,spa:/spa|massage/,parking:/do xe|bai xe|giu xe/,twin:/giuong rieng|giuong don/,view:/view bien|huong bien|nhin ra bien/,
    beachfront:/sat bien|ngay mat bien/, riverView:/view song|huong song/, gardenView:/view vuon|huong vuon/,
    balcony:/ban cong/, bathtub:/bon tam/, gym:/gym|phong tap/, privatePool:/ho boi rieng|be boi rieng/,
    cityView:/view pho|view thanh pho|huong pho/, soundproof:/cach am/, connecting:/phong thong/,
    kidsClub:/khu vui choi tre em|kids club/, shuttle:/dua don san bay|don san bay/};
  const areaWords = {beach:/bien|my khe|an thuong/,river:/song han|ven song|bach dang/,center:/trung tam|hai chau|cho han/,airport:/san bay/,resort:/non nuoc|truong sa|resort/,other:/khu khac/};
  const anyWords = t => /tuy|linh hoat|dau cung duoc|sao cung duoc|chua chot|chua biet|bo qua/.test(t);
  const noWords = t => /^(khong|khong can|khong co)[.!?]*$/.test(t);
  function groupCounts(t) {
    const prefixed = [...t.matchAll(/\b(nam|nu)\s+(?:la\s+)?(\d{1,3})(?!\d)/g)];
    const suffixed = [...t.matchAll(/(\d{1,3})\s*(?:ban |nguoi )?(nam|nu)\b/g)];
    const after = Object.fromEntries(prefixed.map(([,label,n])=>[label,+n]));
    const before = Object.fromEntries(suffixed.map(([,n,label])=>[label,+n]));
    // "6 nam 1 phòng và 6 nữ 1 phòng": số đứng trước chữ nam/nữ được ưu tiên; chỉ dùng "nam 6, nữ 6" khi không có kiểu kia
    const {nam:men,nu:women} = before.nam && before.nu ? before : after.nam && after.nu ? after : before;
    return men > 0 && women > 0 && men + women <= 300 ? [men,women] : null;
  }

  function answerHotel(step,text,profile) {
    const p = profile.lodging ||= {};
    const t = normalized(text);
    const choice = t.startsWith("__hotel:") ? t.slice(8) : "";
    const count = readNumberReply(text);
    const exact = count?.kind === "exact" ? count.low : 0;
    const error = message => ({error:message});
    let intro = "";
    switch (step) {
      case "hotelStars": {
        const wordStars = /\b(mot|1) sao\b/.test(t) ? 1 : /\b(hai|2) sao\b/.test(t) ? 2 : /\b(ba|3) sao\b/.test(t) ? 3 : /\b(bon|4) sao\b/.test(t) ? 4 : /\b(nam|5) sao\b/.test(t) ? 5
          : /tiet kiem|gia re|\bre\b|binh dan|homestay|hostel|nha nghi|it tien|sinh vien/.test(t) ? 2
          : /vua phai|binh thuong|trung binh|tam trung|on ap/.test(t) ? 3
          : /cao cap|sang|xin|resort|nghi duong|thoai mai/.test(t) ? 4 : 0;
        const stars = Number(choice) || wordStars || exact;
        if (Number.isInteger(stars) && stars >= 1 && stars <= 5) p.stars = stars;
        else if (choice === "any" || anyWords(t)) p.stars = 0;
        else return error("Bạn thích chỗ ở hạng mấy sao, hay mình xem linh hoạt?");
        profile.budget ||= p.stars >= 4 ? "comfy" : p.stars === 3 ? "normal" : "save";
        break;
      }
      case "hotelArea": {
        const area = Object.keys(HOTEL_DATA.areas).includes(choice) ? choice :
          Object.keys(areaWords).sort((a,b) => (a==="beach")-(b==="beach")).find(k => areaWords[k].test(t));
        if (!area && choice !== "any" && !anyWords(t)) return error("Bạn muốn gần biển, ven sông, trung tâm hay gần sân bay?");
        p.area = area || "any";
        break;
      }
      case "hotelServices": {
        const picker = msgs.querySelector(".hotel-chat-services:not(.done)");
        const marked = [...(picker?.querySelectorAll(".on") || [])].map(el=>el.dataset.id);
        const typed = Object.keys(serviceWords).filter(k => serviceWords[k].test(t));
        const skipped = choice === "none" || anyWords(t) || noWords(t) || /^khong can\b|khong can tien ich|khong yeu cau|khong doi hoi|gi cung duoc/.test(t);
        if (!typed.length && choice !== "done" && !skipped)
          return error("Bạn chọn tiện ích ở trên hoặc nhắn mình tên tiện ích bạn muốn nhé.");
        p.services = skipped ? [] : [...new Set([...marked,...typed])];
        picker?.classList.add("done");
        break;
      }
      case "hotelMix":
        if (choice === "one" || /chi (?:co )?(?:nam|nu)|toan (?:la )?(?:nam|nu)|cung gioi|khong co (?:nam|nu)/.test(t) || noWords(t)) {
          p.mix = "one";
          p.sharing = "together";
        } else if (choice === "both" || /(?:nam.*nu|nu.*nam)|^co[.!?]*$/.test(t)) p.mix = "both";
        else if (choice === "private" || anyWords(t) || keepsNumberPrivate(t)) p.mix = "private";
        else return error("Đoàn có cả nam và nữ, hay bạn muốn bỏ qua thông tin này?");
        break;
      case "hotelSharing":
        if (choice === "separate" || /tach|chia rieng|chia nam|nam.*phong.*nu|rieng/.test(t) && !/khong tach|khong chia|giu rieng/.test(t)) p.sharing = "separate";
        else if (choice === "together" || /o chung|chung phong|chung nhau|khong tach|khong chia/.test(t)) p.sharing = "together";
        else if (choice === "later" || /chia sau|chua chia|chua quyet dinh/.test(t) || anyWords(t) || keepsNumberPrivate(t)) { p.sharing = "later"; p.groups = []; }
        else return error("Bạn muốn cho cả đoàn ở chung hay tách nam và nữ ra các phòng riêng?");
        break;
      case "hotelParty":
        if (choice === "later" || anyWords(t) || keepsNumberPrivate(t)) p.groups = [];
        else if (p.sharing === "separate") {
          const groups = groupCounts(t);
          if (!groups) return error("Bạn cho mình số nam và số nữ để mình chia phòng riêng nhé.");
          p.groups = groups;
        } else if (Number.isInteger(exact) && exact >= 1 && exact <= 300) p.groups = [exact];
        else if (["range","approx"].includes(count?.kind) && Number.isInteger(count.high) && count.high >= 1 && count.high <= 300) {
          p.groups = [count.high];
          intro = `Mình tạm giữ chỗ cho ${count.high} người theo con số bạn vừa nhắn nhé.`;
        }
        else return error("Bạn chốt được tổng cộng bao nhiêu người đi chưa?");
        break;
      case "hotelLimit": {
        // "6 nam 1 phòng và 6 nữ 1 phòng", "mỗi phòng 6 người", "6 người/phòng"
        const perRoom = [...t.matchAll(/(\d{1,2})\s*(?:nguoi|nam|nu|ban|dua)?\s*(?:o\s*)?(?:chung\s*)?(?:1|mot)\s*phong/g), ...t.matchAll(/moi phong\s*(\d{1,2})/g), ...t.matchAll(/(\d{1,2})\s*(?:nguoi|khach)\s*(?:\/\s*|moi\s*|mot\s*)phong/g)].map((m)=>+m[1]);
        const cap = perRoom.length ? Math.max(...perRoom) : count?.kind === "max" ? count.high : exact;
        if (choice === "any" || anyWords(t) || /suc chua|theo phong/.test(t)) p.limit = 16;
        else if (Number.isInteger(cap) && cap >= 1 && cap <= 16) p.limit = cap;
        else return error("Bạn muốn tối đa bao nhiêu người mỗi phòng hoặc để mình theo sức chứa của phòng?");
        break;
      }
      default: {
        if (choice === "browse" || /xem danh|xem khach san/.test(t)) return {browse:true};
        const hotel = HOTEL_DATA.hotels.find(h => t.includes(normalized(h.name)));
        const selected = choice ? findSelection(choice) : hotel && suggestions(p).find(x => x.hotel.id === hotel.id);
        if (selected) p.selection = choice ? selected : {hotelId:selected.hotel.id,roomId:selected.room.id};
        else if (p.selection) return {};
        else if (choice === "estimate" || anyWords(t) || /du tru|tinh tam/.test(t)) p.selection = null;
        else return error("Bạn chọn một phòng, xem thêm trong Khám phá hoặc dùng dự trù tạm nhé.");
        const estimate = lodgingEstimate(profile, STAY_TIERS, HOTEL_DATA);
        profile.room = estimate.capacity;
        intro = estimate.pending ? "Mình chưa chia phòng vì đoàn chưa chốt số người."
          : "Mình tính " + estimate.rooms + " phòng hoặc căn cho " + estimate.guests + " người.";
        break;
      }
    }
    return {intro};
  }
  return {steps,next,ask:askHotel,answer:answerHotel,matchesArea,servicesFor,findSelection,groupCounts};
})();
