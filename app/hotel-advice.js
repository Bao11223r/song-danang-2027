const HotelAdvice = (() => {
  const styles = {
    pair: {label:"Cặp đôi", pattern:/\b(cap doi|hai dua|minh va nguoi yeu|ban trai|ban gai|nguoi yeu|vo chong|trang mat)\b/, guests:2},
    friends: {label:"Nhóm bạn", pattern:/\b(ban be|nhom ban|hoi ban|hoi tui|hoi chung minh|di voi ban|team|ban than|nhom (?:toi|minh|tui|chung toi|chung minh|em|anh)|ca nhom|doan (?:toi|minh|chung toi)|ca doan|chung toi|bon toi|bon minh|tui toi|tui minh)\b/},
    family: {label:"Gia đình", pattern:/\b(gia dinh|tre em|con nho|em be|bo me|ong ba|di voi con)\b/},
    solo: {label:"Đi một mình", pattern:/\b(mot minh|di rieng minh|solo)\b/, guests:1},
  };
  const areas = {
    resort:/\b(non nuoc|truong sa|ven bien phia nam|khu nghi duong)\b/,
    airport:/\b(gan san bay|khu san bay)\b/,
    river:/\b(ven song|gan song|song han|bach dang|cau rong)\b/,
    center:/\b(trung tam|hai chau|cho han)\b/,
    beach:/\b(gan bien|sat bien|my khe|an thuong|ven bien|bien my an)\b/,
  };
  const amenities = {
    breakfast:/\b(an sang|bua sang|buffet sang|bao sang)\b/g, pool:/\b(ho boi|be boi)\b(?! rieng)/g,
    privatePool:/\b(ho boi|be boi) rieng\b/g, kitchen:/\b(bep|nau an|tu nau)\b/g,
    spa:/\b(spa|massage)\b/g, parking:/\b(do xe|bai xe|giu xe)\b/g,
    twin:/\b(giuong rieng|giuong don|twin|moi nguoi mot giuong)\b/g,
    view:/\b((?:view|huong|nhin ra|ngam) bien)\b/g, beachfront:/\b(sat bien|ngay mat bien|doi dien bien)\b/g,
    riverView:/\b((?:view|huong|nhin ra|ngam) song)\b/g, gardenView:/\b((?:view|huong|nhin ra) vuon)\b/g,
    cityView:/\b(?:view|huong|nhin ra) (?:pho|thanh pho)\b/g,
    balcony:/\bban cong\b/g, bathtub:/\bbon tam\b/g, gym:/\b(gym|phong tap)\b/g,
    soundproof:/\bcach am\b/g, connecting:/\b(phong thong nhau|phong thong)\b/g,
    kidsClub:/\b(kids club|khu (?:vui choi|choi) (?:cho )?(?:tre em|tre nho|cac be|be))\b/g,
    shuttle:/\b(dua don san bay|don san bay|xe dua don)\b/g,
  };
  const types = {
    apartment:{label:"Căn hộ",pattern:/\b(can ho|apartment)\b/},
    villa:{label:"Villa",pattern:/\b(villa|biet thu)\b/},
    room:{label:"Phòng khách sạn",pattern:/\bchi (?:can |muon )?phong khach san\b/},
  };
  const scopes = {roomNight:["phòng/đêm",false,false],groupNight:["đoàn/đêm",true,false],
    groupTotal:["đoàn/cả kỳ",true,true],personTotal:["người/cả kỳ",true,true],personNight:["người/đêm",true,false],
    roomTotal:["phòng/cả kỳ",false,true]};
  const hotelTopic = /\b(khach san|cho o|phong nghi|phong o|phong khach san|phong nao|can ho|resort|villa|homestay)\b/;
  const adviceTopic = /\b(tu van|goi y|de xuat|phu hop|chon (?:giup|minh)|nen (?:o|chon|dat)|o (?:dau|loai nao)|hop voi|nao hop)\b/;
  const flexible = /^(?:linh hoat|chua (?:biet|chot|ro)|tuy ban|dau cung duoc|bo qua|khong can)[.!?]*$/;
  const budgetWords = /\b(ngan sach|toi da|khong qua|tam gia|tien phong|chi phi|gia|re hon|duoi)\b/;
  const recheck = /^(?:(?:co |chon |goi y )?(?:re hon|gan hon|tiet kiem hon|view bien|view song|o trung tam|them lua chon)(?:\b.*)?|(?:con )?cho nao khac|xem them)[.!?]*$/;
  const number = "(?:\\d+(?:[.,]\\d+)*|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)";
  const digits = n => +n || ({mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,sau:6,bay:7,tam:8,chin:9,muoi:10})[n];
  const people = new RegExp("\\b(" + number + ")(?:\\s*(?:–|—|-|den)\\s*(" + number + "))?\\s+(?:nguoi|khach|thanh vien|dua)\\b","i");
  const nights = new RegExp("\\b(" + number + ")\\s*(?:dem\\b|d\\b)");
  const unit = "(?:trieu|tr|cu|m|nghin|ngan|k|dong|vnd|d)(?![a-z])";
  const amount = new RegExp("(?:\\d+(?:[.,]\\d+)*\\s*(?:" + unit + ")?\\s*(?:den|toi(?! da\\b)|[-~–—])\\s*)?\\d+(?:[.,]\\d+)*\\s*" + unit + "(?:\\s*ruoi|\\d{1,3}(?![\\d.,]))?","i");
  const startChips = [["pair","Cặp đôi"],["friends","Nhóm bạn"],["family","Gia đình"],["solo","Một mình"]];
  let state;

  const command = (value,label) => ({label,value:"__advice:" + value});
  const options = pairs => pairs.map(([value,label])=>command(value,label));
  const stop = () => command("cancel","Dừng tư vấn");
  const owns = () => state?.user === U();
  const inProgress = () => owns() && state.stage !== "results";
  const futureNights = prefs => prefs.nights ?? (prefs.isolated ? 0 : currentTrip().confirmed ? currentTrip().nights : 0);

  function inferScope(t, prefs) {
    const night = /(?:\/\s*dem|moi dem|mot dem|hang dem|1 dem|tung dem|qua dem)/.test(t);
    const entire = /\b(?:ca ky|ca chuyen|ca dot|toan ky|tong tien|tong ngan sach)\b/.test(t) || !night && nights.test(t);
    const perPerson = /(?:\/\s*nguoi|(?:moi|mot|tren dau) nguoi|tinh dau nguoi)/.test(t);
    const room = /(?:\/\s*phong|moi phong|mot phong|tung phong)/.test(t);
    const group = /\b(?:ca (?:doan|nhom|nha|hoi)|cho (?:doan|nhom)|tong)\b/.test(t);
    if (perPerson) return night ? "personNight" : entire ? "personTotal" : "";
    if (room || prefs.singleRoom && !group) return night ? "roomNight" : entire ? "roomTotal" : "";
    if (group || (prefs.guests === 1 || prefs.guests === 2) && !prefs.separate)
      return night ? "groupNight" : entire ? "groupTotal" : "";
    return "";
  }

  function parse(text, step, prefs) {
    const t = normalized(text).replace(/₫/g,"d");
    const update = {};
    const style = Object.entries(styles).find(([,v])=>v.pattern.test(t));
    if (style) {
      update.style = style[0];
      if (style[1].guests) update.guests = style[1].guests;
    }
    const roomLimit = t.match(/\b(\d{1,2}) (?:nguoi|khach)\s*(?:\/\s*phong|moi phong|mot phong)\b/);
    if (roomLimit && +roomLimit[1]>=1 && +roomLimit[1]<=16) update.limit = +roomLimit[1];
    if (/\bmoi nguoi (?:mot|1) phong\b/.test(t)) update.limit = 1;
    const count = t.replace(roomLimit?.[0] || "","").match(people);
    if (count && digits(count[2] || count[1]) <= 300) update.guests = digits(count[2] || count[1]);
    const adults = t.match(/\b(\d{1,3}) (?:nguoi lon|nguoi truong thanh)\b/);
    const children = t.match(/\b(\d{1,3}) (?:tre em|tre nho|be)\b/);
    if (adults && children && +adults[1] + +children[1] <= 300) update.guests = +adults[1] + +children[1];
    if (!count && (step === "guests" || prefs.isolated && step === "party") && /^\d{1,3}$/.test(t) && +t > 0 && +t <= 300) update.guests = +t;
    const duration = t.match(nights);
    if (duration && digits(duration[1]) > 0 && digits(duration[1]) <= 60 && (step === "duration" || !/(?:\/|moi|mot|1)\s*dem\b/.test(t)))
      update.nights = digits(duration[1]);
    if (step === "duration" && /^\d{1,2}$/.test(t) && +t > 0 && +t <= 60) update.nights = +t;
    if (/\b(o chung|khong tach|khong chia phong)\b/.test(t)) Object.assign(update,{separate:false,groups:null});
    else if (/\b(tach (?:phong|nam|nam nu)|chia (?:rieng|nam)|nam rieng|nu rieng)\b/.test(t)) update.separate = true;
    const split = HotelChat.groupCounts(t);
    if (split) {
      update.guests = split.reduce((a,b)=>a+b,0);
      if (update.separate ?? prefs.separate) update.groups = split;
    }
    const stars = t.match(/\b([1-5])\s*sao\b/);
    if (stars) update.stars = +stars[1];
    if (/\b(?:khong quan trong|khong can chon) (?:hang|sao)\b/.test(t)) update.stars = 0;
    const area = Object.keys(areas).find(id=>areas[id].test(t));
    if (area) update.area = area;
    if (/\b(?:o dau cung duoc|khu nao cung duoc|khong can gan bien)\b/.test(t)) update.area = "any";
    const type = Object.entries(types).find(([,v])=>v.pattern.test(t));
    if (type) update.type = type[0];
    if (/\b(?:loai nao cung duoc|khong can (?:villa|can ho))\b/.test(t)) update.type = null;
    const requests = Object.entries(amenities).flatMap(([id,re])=>[...t.matchAll(re)].map(match=>{
      const prefix = t.slice(0,match.index).split(/[,.;]|\b(?:nhung|con|muon|uu tien|bat buoc)\b/).at(-1);
      return {id,remove:/\b(?:khong can|khong thich|bo)\b/.test(prefix) || id==="twin" && /\b(?:khong|chang) (?:doi hoi |yeu cau )?$/.test(prefix)};
    }));
    if (requests.length) {
      const wanted = new Set(prefs.services);
      for (const hit of requests) {
        if (hit.remove) wanted.delete(hit.id); else wanted.add(hit.id);
      }
      update.services = [...wanted];
    }
    if (/\b(?:khong can|bo qua) tien ich\b/.test(t)) update.services = [];
    if (/\b(yen tinh|nghi duong|thu gian|nghi ngoi)\b/.test(t)) update.calm = true;
    if (/\b(tiet kiem|re hon|gia re|it ton)\b/.test(t)) update.cheap = true;
    if (area || type || requests.length || update.calm || stars || step === "prefs" && flexible.test(t)) update.described = true;

    const explicit = t.match(amount);
    const bare = (step === "budget" || step === "scope" || budgetWords.test(t)) &&
      t.replace(people,"").replace(nights,"").replace(/\b[1-5]\s*sao\b/,"");
    const raw = explicit?.[0] || bare;
    if (step === "budget" && (keepsNumberPrivate(t) || flexible.test(t) || /\bkhong gioi han\b/.test(t))) update.budget = null;
    else if (raw && /\d/.test(raw)) {
      const money = readNumberReply(raw,true,n=>n < 100 ? 1e6 : 1e3);
      const max = money?.high ?? money?.low;
      if (max >= 10000 && max <= 1e9)
        update.budget = {max,low:money.kind==="range" ? money.low : null,
          scope:inferScope(t,{...prefs,...update}) || (step === "results" ? prefs.budget?.scope : "") || ""};
    }
    if (!update.budget && prefs.budget && step === "scope") {
      const scope = inferScope(t,prefs);
      if (scope) update.budget = {...prefs.budget,scope};
    }
    return update;
  }

  // Những gì Sóng đã biết về người dùng: dùng luôn, khỏi hỏi lại
  function fromProfile() {
    const p = P(), l = p.lodging || {}, out = {}, basis = [];
    const team = typeof Team !== "undefined" && Team.summaryForOverview ? Team.summaryForOverview() : null;
    const sum = (l.groups || []).reduce((a,b)=>a+b,0);
    const couple = typeof Team !== "undefined" && Team.isCouple && Team.isCouple() && (!sum || sum === 2);
    const guests = sum || (couple ? 2 : 0) || team?.size || team?.count || 0;
    if (guests) { out.guests = guests; basis.push(guests + " người"); }
    else if (p.onboarded && Array.isArray(l.groups) && !l.groups.length) out.unknownParty = true;
    if (couple) out.style = "pair"; else if (guests === 1) out.style = "solo"; else if (guests >= 2) out.style = "friends";
    if (l.sharing === "separate" && l.groups?.length === 2) Object.assign(out, {separate:true, groups:[...l.groups]});
    if (l.limit && l.limit < 16) out.limit = l.limit;
    const hint = typeof HotelHint !== "undefined" ? HotelHint.suggest(p) : null;
    if (l.stars && hint && hint.stars < l.stars) { out.stars = hint.stars; basis.push(hint.stars + " sao (vừa túi tiền hiện tại hơn " + l.stars + " sao)"); }
    else if (l.stars) { out.stars = l.stars; basis.push(l.stars + " sao"); }
    if (l.area) { out.area = l.area; out.described = true; if (l.area !== "any") basis.push(HOTEL_DATA.areas[l.area]); }
    if (l.services?.length) { out.services = [...l.services]; basis.push(l.services.map(id=>HOTEL_DATA.services[id]).join(", ").toLowerCase()); }
    if (p.onboarded || l.area) out.budget = null; // chưa có ngân sách riêng cho phòng: không hỏi, xếp theo giá
    out.cheap = p.budget === "save" || p.occupation === "student";
    if (out.cheap) basis.push("ưu tiên tiết kiệm");
    if (!out.described && typeof HotelHint !== "undefined") {
      const s = HotelHint.suggest(p);
      Object.assign(out, {area:s.area, described:true});
      basis.push(HOTEL_DATA.areas[s.area] + " (hợp sở thích của bạn)");
    }
    return {prefs:out, basis};
  }

  function begin(text = "", options = {}) {
    if (!U()) return;
    const resume = owns() && flow === "hotelAdvice" ? state.resume : flow;
    const isolated = !!options.isolated;
    const known = isolated ? {prefs:{isolated:true},basis:[]} : fromProfile();
    state = {user:U(), resume, prefs:{services:[], ...known.prefs}, basis:known.basis, stage:"start", shown:0, offered:new Set(), at:Date.now()};
    if(isolated){
      // User-provided facts only; never copy saved party, stars, money or dates.
      if(options.guests)state.prefs.guests=options.guests;
      for(const d of options.details||[])Object.assign(state.prefs,parse(d,"start",state.prefs));
    }
    switchTab("chat");
    const said = parse(text,"start",state.prefs);
    if (said.style === "friends" && !said.guests && state.prefs.guests <= 2) { delete state.prefs.guests; state.basis = state.basis.filter((x)=>!/ người$/.test(x)); }
    if(isolated && said.separate===true && !/\b(?:nam|nu|chia rieng)\b/.test(normalized(text)))delete said.separate;
    Object.assign(state.prefs,said);
    advance();
  }
  function startExternal(text, options={}) { begin(text,{...options,isolated:true}); }
  function question(stage, message, choices = []) {
    state.stage = stage; state.at=Date.now();
    flow = "hotelAdvice";
    bot(message,[...choices,stop()]);
  }

  function advance() {
    const p = state.prefs;
    if (p.style === undefined && !p.guests)
      return question("party",p.isolated?"Mình tư vấn riêng cho người bạn đang tìm hộ, không dùng hồ sơ của bạn. Họ đi theo nhóm bạn, gia đình, cặp đôi hay một mình? Có bao nhiêu người?":"Bạn đi với ai và khoảng bao nhiêu người? Nếu đã có mức tiền hoặc kiểu chỗ ở thích, bạn cứ kể luôn nhé.",
        options([...startChips,["partyLater","Chưa chốt đoàn"]]));
    if (p.separate && !p.groups)
      return question("split","Đoàn có bao nhiêu nam và bao nhiêu nữ để mình tính phòng tách riêng?",
        options([["together","Tạm tính ở chung"],["partyLater","Chưa chốt đoàn"]]));
    if (!p.guests && !p.unknownParty)
      return question("guests",p.isolated?"Đoàn cần tư vấn có bao nhiêu người?":"Nhóm mình có khoảng bao nhiêu người? Mình cần số đó để tính giá cho cả đoàn.",
        options([["partyLater","Chưa chốt số người"]]));
    if(p.isolated && p.guests>1 && p.separate===undefined)
      return question("sharing","Đoàn có cả nam và nữ không? Bạn muốn tính ở chung (hoặc cùng giới) hay chia nam và nữ riêng?",
        options([["together","Ở chung / cùng giới"],["separate","Tách nam nữ"]]));
    if (p.budget === undefined)
      return question("budget","Bạn muốn dành khoảng bao nhiêu cho chỗ ở? Có thể nói theo phòng, theo người hoặc cho cả đoàn.",
        options([["budgetLater","Chưa đặt ngân sách"],["save","Ưu tiên tiết kiệm"]]));
    if (p.budget && !p.budget.scope)
      return question("scope",`Mức ${esc(fmt(p.budget.max))} bạn tính cho mỗi phòng một đêm hay cho cả chuyến?`,
        options([["roomNight","Mỗi phòng/đêm"],["groupNight","Cả đoàn/đêm"],["groupTotal","Cả đoàn/cả kỳ"],
          ["personTotal","Mỗi người/cả kỳ"],["personNight","Mỗi người/đêm"]]));
    if (p.budget && scopes[p.budget.scope][2] && !futureNights(p) && p.nights !== 0)
      return question("duration","Bạn dự kiến ngủ lại Đà Nẵng mấy đêm để mình so với mức tiền cả kỳ?",
        options([["nightsLater","Chưa chốt số đêm"]]));
    if (!p.described)
      return question("prefs","Bạn thích gần biển, ven sông, giữa trung tâm hay muốn nghỉ yên tĩnh? Có tiện ích nào bạn muốn ưu tiên?",
        options([["area:beach","Gần biển"],["area:river","Ven sông Hàn"],["area:center","Trung tâm"],
          ["area:resort","Khu nghỉ dưỡng"],["area:airport","Gần sân bay"],["area:any","Linh hoạt"]]));
    state.shown = 0;
    state.offered.clear();
    show();
  }

  function roomLimitFor(room,features,prefs) {
    const beds = prefs.services.includes("twin") && features.includes("twin") ? room.beds || 2 : room.capacity;
    return Math.min(prefs.limit || room.capacity,room.capacity,beds);
  }

  function priceOf(room,p,roomCount,guests) {
    const trip = currentTrip();
    const duration = futureNights(p);
    if (!room.rate) return {rate:null,groupNight:null,total:null,each:null};
    const useDates = !p.isolated && trip.confirmed && duration === trip.nights && duration > 0;
    const calendar = useDates ? estimateHotelNights(trip,room.rate,guests,roomCount) : [];
    const rate = calendar.length ? Math.max(...calendar.map(date=>date.room)) : room.rate;
    const total = calendar.length ? calendar.reduce((sum,date)=>sum+date.groupCost,0) : duration ? rate * roomCount * duration : null;
    return {rate,groupNight:rate*roomCount,total,each:total == null ? null : Math.ceil(total/guests/1000)*1000};
  }

  function assess(hotel,room,p) {
    const features = HotelChat.servicesFor(hotel,room);
    const capacity = roomLimitFor(room,features,p);
    const guests = p.guests || 1;
    const layout = lodgingRooms(p.groups || [guests],capacity);
    const rooms = layout.reduce((a,b)=>a+b.count,0);
    const price = priceOf(room,p,rooms,guests);
    const mismatch = p.services.filter(id=>!features.includes(id));
    if (!HotelChat.matchesArea(p.area,hotel.area)) mismatch.push("khu vực ưu tiên");
    if (p.stars && hotel.stars !== p.stars) mismatch.push(p.stars+" sao");
    if (p.type && (room.type || "room") !== p.type) mismatch.push(types[p.type].label);
    const budget = p.budget;
    const comparable = budget ? ({
      roomNight:price.rate,groupNight:p.guests ? price.groupNight : null,groupTotal:p.guests ? price.total : null,
      personNight:price.groupNight != null && p.guests ? Math.ceil(price.groupNight/guests/1000)*1000 : null,
      personTotal:p.guests ? price.each : null,roomTotal:price.total == null ? null : price.total/rooms,
    })[budget.scope] : null;
    const over = comparable != null && budget ? Math.max(0,comparable-budget.max) : 0;
    const styleFit = p.style === "pair" && capacity===2 && room.beds===1 ? 3
      : ["friends","family"].includes(p.style) && p.guests >= 3 && rooms===1 ? 3
      : p.style === "solo" && (room.type || "room") === "room" ? 2 : 0;
    const calm = p.calm && (features.includes("soundproof") || hotel.area === "resort") ? 2 : 0;
    const range = budget?.low && comparable >= budget.low ? 1 : 0;
    return {hotel,room,guests,capacity,rooms,price,mismatch,over,comparable,features,
      fit:(p.cheap ? 0 : styleFit + calm) + range};
  }

  function sortOptions(rows) {
    const compare = (a,b) => a.mismatch.length-b.mismatch.length ||
      Number(a.over>0)-Number(b.over>0) || a.over-b.over ||
      Number(a.price.rate===null)-Number(b.price.rate===null) ||
      b.fit-a.fit || (a.price.groupNight ?? Infinity)-(b.price.groupNight ?? Infinity) || a.rooms-b.rooms;
    const ranked = rows.sort(compare), first=[], rest=[], seen=new Set();
    for (const row of ranked) {
      (seen.has(row.hotel.id) ? rest : first).push(row);
      seen.add(row.hotel.id);
    }
    return [...first,...rest];
  }

  function explain(row,p) {
    const {hotel,room,capacity,rooms,features,price,over,comparable,mismatch} = row;
    const tags = [HOTEL_DATA.areas[hotel.area]];
    const wanted = p.services.filter(id=>features.includes(id));
    const highlights = wanted.length ? wanted : features.filter(id=>["view","riverView","balcony","pool","privatePool","kitchen","twin","breakfast","soundproof"].includes(id)).slice(0,3);
    if (p.style==="pair" && room.beds===1 && capacity===2) tags.push("Giường đôi");
    if (p.style==="family" && room.type==="apartment") tags.push("Phòng ngủ riêng");
    if (p.style==="friends" && room.beds>1) tags.push(room.beds+" giường/phòng");
    if (p.calm && hotel.area==="resort") tags.push("Yên tĩnh");
    tags.push(...highlights.map(id=>HOTEL_DATA.services[id]));
    const rate = price.rate == null ? `<span class="ha-price ask">Hỏi giá</span>` : `<span class="ha-price">${short(price.rate)}<small>/${room.type==="villa"||room.type==="apartment"?"căn":"phòng"}/đêm</small></span>`;
    const split = p.separate && p.groups?.length === 2 ? " · " + p.groups.map((n,i)=>`${p.isolated?(i===0?"Nam":"Nữ"):(i===0?"Nhóm 1":"Nhóm 2")}: ${n} khách, ${Math.ceil(n/capacity)} phòng`).join("; ") : "";
    const unit = room.type==="villa"||room.type==="apartment"?"căn":"phòng";
    const roomLine = [esc(room.name), `${capacity} người/${unit}`, p.guests ? `cần ${rooms} ${unit}` : ""].filter(Boolean).join(" · ") + split;
    const total = price.groupNight == null || !p.guests || rooms===1 && price.total==null ? "" :
      price.total != null ? `Cả đoàn ${futureNights(p)} đêm: <b>${fmt(price.total)}</b> · ${short(price.each)}/người`
        : `Cả đoàn: <b>${fmt(price.groupNight)}</b>/đêm`;
    const warn = [];
    if (over) warn.push(`Vượt ${short(over)}/${scopes[p.budget.scope][0]}`);
    if (mismatch.length) warn.push("Không có " + mismatch.map(x=>HOTEL_DATA.services[x] || x).join(", ").toLowerCase());
    const ok = !over && p.budget && comparable!=null ? `<div class="ha-ok">Trong mức dự trù</div>` : "";
    return `<li class="ha-card">
      <div class="ha-top"><b class="ha-name">${esc(hotel.name)}${hotel.stars ? `<small> ${hotel.stars}★</small>` : ""}</b>${rate}</div>
      <div class="ha-room">${roomLine}</div>
      ${total ? `<div class="ha-total">${total}</div>` : ""}
      <div class="ha-tags">${tags.filter(Boolean).slice(0,4).map(x=>`<i>${esc(x)}</i>`).join("")}</div>
      ${warn.length ? `<div class="ha-warn">${esc(warn.join(" · "))}</div>` : ok}
      <div class="ha-links"><a href="${esc(room.source || hotel.source)}" target="_blank" rel="noopener noreferrer">Thông tin ↗</a><a href="${esc(HotelCatalog.bookingLink(hotel, {isolated:!!p.isolated}))}" target="_blank" rel="noopener noreferrer">Tra giá theo ngày ↗</a></div></li>`;
  }

  function show() {
    const p = state.prefs;
    state.stage = "results"; state.at=Date.now();
    flow = null;
    const rows = HOTEL_DATA.hotels.flatMap(h=>h.rooms.map(r=>assess(h,r,p)));
    const matches = rows.filter(r=>!r.mismatch.length && !r.over && r.price.rate!=null && (!p.budget || r.comparable!=null));
    const unpriced = rows.filter(r=>!r.mismatch.length && (r.price.rate==null || p.budget && r.comparable==null));
    const near = rows.filter(r=>!matches.includes(r) && !unpriced.includes(r));
    const ordered = [...sortOptions(matches),...sortOptions(unpriced),...sortOptions(near)];
    const chosen = ordered.slice(state.shown,state.shown+3);
    state.shown += chosen.length;
    const audience = p.style ? " cho " + styles[p.style].label.toLowerCase() : "";
    const headline = state.shown > chosen.length ? "Mình gửi thêm vài lựa chọn nhé."
      : matches.length ? `Mình lọc được các phòng này${audience}.`
      : "Mình chưa có phòng vừa khớp yêu cầu vừa xác nhận được theo mức dự trù. Bạn xem các phương án gần nhất nhé.";
    const notes = ["Giá dùng để dự trù, tùy ngày và điều kiện đặt phòng."];
    if (typeof DataAge !== "undefined" && DataAge.stale()) notes.push(DataAge.note());
    if (!p.isolated && currentTrip().confirmed && futureNights(p) === currentTrip().nights && futureNights(p)>0)
      notes.push("Mức mỗi đêm dùng đêm cao nhất trong lịch đi.");
    if (p.budget && chosen.some(r=>r.comparable==null)) notes.push("Mục chưa đủ giá, số đêm hoặc số khách cần kiểm tra thêm.");
    if (!p.guests) notes.push("Đoàn chưa chốt số người, mình tạm so một phòng.");
    for (const r of chosen) state.offered.add(r.hotel.id+"/"+r.room.id);
    const actions = p.isolated ? [] : chosen.flatMap((r,index)=>r.price.rate!=null ? [
      command("pick:"+r.hotel.id+"/"+r.room.id,`Chọn phương án ${index+1}`)
    ] : []);
    state.last = chosen;
    const basis = p.isolated ? `<span class="hint">Tư vấn riêng cho ${p.guests||"đoàn chưa chốt số"}${p.guests?" người":""}; không thay đổi hồ sơ hay quỹ của bạn.</span>` : state.basis?.length && state.shown === chosen.length
      ? `<span class="hint">💡 Theo hồ sơ của bạn: ${esc(state.basis.join(" · "))}</span>` : "";
    const tweaks = [["tweak:cheap","💸 Rẻ hơn"], ...(p.area !== "beach" ? [["tweak:beach","🌊 Gần biển"]] : []),
      ...(p.area !== "center" ? [["tweak:center","🏙️ Trung tâm"]] : []),
      ...(!p.services.includes("pool") ? [["tweak:pool","🏊 Có hồ bơi"]] : []),
      ...(!p.services.includes("breakfast") ? [["tweak:breakfast","🍳 Có bữa sáng"]] : [])];
    bot(`${headline}${basis}<ol class="hotel-advice-results">${chosen.map(r=>explain(r,p)).join("")}</ol>
       <span class="hint fine">${esc(notes.join(" "))} Muốn khác thì bấm nút dưới hoặc nhắn, ví dụ “view biển”, “dưới 500k một đêm”.</span>`,
      [...actions,...options(tweaks.slice(0,3)),...options([...(state.shown<ordered.length ? [["more","Xem thêm phòng"]] : []),
        ...(p.isolated ? [] : [["browse","Xem danh bạ"]]),["restart","Tư vấn lại"],...(p.isolated?[["cancel","Dừng tư vấn"]]:[])])]);
  }

  function routeAdvice(text) {
    if(owns()&&state.prefs.isolated&&Date.now()-state.at>10*60e3&&flow!=="hotelAdvice")state=null;
    const t = normalized(text);
    let choice = t.startsWith("__advice:") ? t.slice(9) : "";
    const ordinal = t.match(/^chon (?:(?:phuong an|phong) )?([1-3]|dau tien|thu hai|thu ba)[.!?]*$/);
    if (ordinal && owns() && state.stage==="results") {
      if(state.prefs.isolated) { bot("Đây là tư vấn riêng. Bạn có thể mở liên kết phương án để xem hoặc gửi cho người thân; mình không đưa vào kế hoạch của nhóm bạn.",menuChips()); return true; }
      const index = Number(ordinal[1]) || {"dau tien":1,"thu hai":2,"thu ba":3}[ordinal[1]];
      const row = state.last?.[index-1];
      if (row?.price.rate!=null) choice = "pick:"+row.hotel.id+"/"+row.room.id;
      else {
        bot("Phòng này cần báo giá trước khi đưa vào dự toán. Bạn mở Thông tin phòng hoặc Tra giá theo ngày ngay trên thẻ nhé.");
        return true;
      }
    }
    if (choice==="start" || choice==="restart") { begin("",{isolated:choice==="restart"&&owns()&&state.prefs.isolated}); return true; }
    const active = inProgress() && flow === "hotelAdvice";
    if (active && !choice && /^(?:minh |toi )?(?:da )?(?:gop|dong|nop|chuyen) (?:them )?\d/.test(t)) {
      flow = null; state=null;
      return false;
    }
    const follow = owns() && state.stage === "results" && !flow && (choice || recheck.test(t) || state.prefs.isolated && /^(?:\d{1,3} (?:nguoi|khach)|[1-5] sao|duoi \d|gan bien|trung tam|ven song)\b/.test(t) ||
      /^(?:doi sang|uu tien|khong can|them|bo|tang len|giam con|ngan sach|them ngan sach|moi nguoi|moi phong)\b/.test(t) &&
      (hotelTopic.test(t)||budgetWords.test(t)||Object.keys(parse(text,"results",state.prefs)).length>0));
    if (!active && !follow) {
      if (choice) return true;
      if (hotelTopic.test(t) && (adviceTopic.test(t) ||
          /\b(tim|chon|can|nao re|nao dep)\b/.test(t) && Object.keys(parse(text,"start",{services:[]})).length)) {
        begin(text);
        return true;
      }
      return false;
    }
    if (choice==="cancel" || active && /^(?:thoi|huy|dung tu van)[.!?]*$/.test(t)) {
      const resume = state.resume;
      state = null;
      flow = resume;
      if (resume && STEPS.includes(resume)) ask(resume);
      else bot("Khi nào muốn xem tiếp, cứ nhắn mình nhé.",menuChips());
      return true;
    }
    if (follow && (choice==="more" || /^(?:xem them|(?:con )?cho nao khac)[.!?]*$/.test(t))) { show(); return true; }
    if (choice==="browse") {
      if(state.prefs.isolated){bot("Hãy xem liên kết thông tin và tra giá ở mỗi phương án; tư vấn riêng không mở biểu mẫu sửa hồ sơ.",menuChips());return true;}
      HotelCatalog.open(state.prefs);
      return true;
    }
    if (choice.startsWith("pick:") && state.offered.has(choice.slice(5))) {
      if(state.prefs.isolated){bot("Tư vấn riêng: mình chưa thay đổi hồ sơ hay quỹ của bạn.",menuChips());return true;}
      const selection = HotelChat.findSelection(choice.slice(5));
      if (selection) {
        const hotel = HOTEL_DATA.hotels.find(h=>h.id===selection.hotelId);
        const room = hotel.rooms.find(r=>r.id===selection.roomId);
        const limit = roomLimitFor(room,HotelChat.servicesFor(hotel,room),state.prefs);
        state = null;
        chooseLodging(hotel,selection,limit);
      }
      return true;
    }
    const p = state.prefs;
    if (choice.startsWith("tweak:")) {
      const k = choice.slice(6);
      if (k === "cheap") { p.cheap = true; p.stars = 0; state.basis = [...(state.basis || []).filter(x=>!/sao$/.test(x)), "rẻ nhất trước"]; }
      else if (k === "beach" || k === "center") { p.area = k; p.described = true; state.basis = [...(state.basis || []).filter(x=>!/biển|sông|trung tâm|sân bay|non nước|khu/i.test(x)), HOTEL_DATA.areas[k]]; }
      else if (k === "pool" || k === "breakfast") { p.services = [...new Set([...p.services, k])]; state.basis = [...(state.basis || []), HOTEL_DATA.services[k].toLowerCase()]; }
      state.shown = 0;
      advance();
      return true;
    }
    if (Object.hasOwn(styles,choice)) Object.assign(p,{style:choice,guests:styles[choice].guests});
    else if (choice.startsWith("area:") && (Object.hasOwn(areas,choice.slice(5)) || choice==="area:any"))
      Object.assign(p,{area:choice.slice(5),described:true});
    else if (choice==="partyLater") Object.assign(p,{style:p.style || null,unknownParty:true,guests:null,separate:false,groups:null});
    else if (choice==="together") Object.assign(p,{separate:false,groups:null});
    else if (choice==="separate") Object.assign(p,{separate:true,groups:null});
    else if (choice==="budgetLater" || choice==="save") Object.assign(p,{budget:null,cheap:choice==="save"});
    else if (Object.hasOwn(scopes,choice) && p.budget) p.budget.scope = choice;
    else if (choice==="nightsLater") p.nights = 0;
    else {
      const changes = parse(text,state.stage,p);
      if(p.isolated && state.stage==="sharing"){
        if(/^(?:cung gioi|toan nam|toan nu|chi nam|chi nu|khong|o chung|khong can tach)[.!?]*$/.test(t))Object.assign(changes,{separate:false,groups:null});
        else if(/\b(?:tach|chia rieng|nam mot phong|nu mot phong)\b/.test(t))changes.separate=true;
      }
      // If a split is chosen, the two counts must sum to the confirmed party size.
      if(p.isolated && state.stage==="split" && changes.groups && p.guests && changes.groups.reduce((a,b)=>a+b,0)!==p.guests){
        return question("split","Hai nhóm cộng lại chưa bằng "+p.guests+" người. Bạn xác nhận lại số nam và số nữ nhé.",options([["together","Tạm tính ở chung"]]));
      }
      if (!Object.keys(changes).length && state.stage==="guests" && (keepsNumberPrivate(t)||flexible.test(t))) p.unknownParty = true;
      else if (!Object.keys(changes).length && state.stage==="party" && (keepsNumberPrivate(t)||flexible.test(t)))
        Object.assign(p,{style:null,unknownParty:true});
      else if (!Object.keys(changes).length && state.stage==="duration" && flexible.test(t)) p.nights = 0;
      else {
        if(p.isolated && changes.guests && changes.guests!==p.guests && !changes.groups && p.separate)changes.groups=null;
        Object.assign(p,changes);
      }
    }
    advance();
    return true;
  }

  function reset() { state = null; capacityContext = null; }
  // Xếp hạng nhanh để gợi ý ngay trong lúc khảo sát (không mở luồng tư vấn)
  function top(prefs, n = 3) {
    const p = {services:[], ...prefs};
    const rows = HOTEL_DATA.hotels.flatMap(h=>h.rooms.map(r=>assess(h,r,p))).filter(r=>r.price.rate!=null);
    // Hạng sao và khu ở quan trọng hơn tiện ích; người tiết kiệm thì rẻ trước
    const core = r => (p.stars ? 3*Math.abs(r.hotel.stars-p.stars) : 0) + (HotelChat.matchesArea(p.area,r.hotel.area) ? 0 : 2);
    const extras = r => p.services.filter(id=>!r.features.includes(id)).length;
    const each = r => (r.price.groupNight ?? r.price.rate) / Math.max(1, p.guests || r.capacity);
    // Người tiết kiệm: giá trước, tiện ích chỉ để phân hạng khi giá gần nhau
    rows.sort((a,b)=>core(a)-core(b) || (p.cheap
      ? (Math.abs(each(a)-each(b)) > 60000 ? each(a)-each(b) : extras(a)-extras(b) || each(a)-each(b))
      : extras(a)-extras(b) || b.fit-a.fit || each(a)-each(b)));
    const seen = new Set(), picked = rows.filter(r=>!seen.has(r.hotel.id) && seen.add(r.hotel.id));
    return picked.slice(0,n).map(r=>({id:r.hotel.id+"/"+r.room.id, label:`${r.hotel.name} · ${r.room.name} · ${short(r.price.rate)}/đêm${p.guests > 1 ? ` (~${short(Math.ceil(each(r)/1000)*1000)}/người)` : ""}`, html:explain(r,p), exact:!r.mismatch.length}));
  }
  const shown = () => (owns() && state?.last ? state.last.map((r)=>r.hotel) : []);

  let capacityContext=null;
  function capacityQuery(text, options={}) {
    if (typeof TypedIntent === "undefined") return false;
    let req=options.request||TypedIntent.roomCapacity(text);
    let t=normalized(text).replace(/\s+/g," ");
    if(!req && capacityContext?.owner===U() && Date.now()-capacityContext.at<10*60e3 &&
      /^(?:khong yeu cau gi(?: them)?|khong can gi them|khong can tien ich|o dau cung duoc|khong can gan bien|sao nao cung duoc)[.!?]*$/.test(t)){
      const label={room:"phong",villa:"villa",apartment:"can ho"}[capacityContext.kind];
      t=label+" "+capacityContext.guests+" nguoi khong yeu cau gi them";
      req=TypedIntent.roomCapacity(t);
    }
    if(!req){capacityContext=null;return false;}
    // Edits, reservations and actual spending are not read-only price enquiries.
    if(/\b(?:doi|sua|cap nhat|dat phong|thanh toan|da tra|da chi|huy phong)\b/.test(t))return false;
    const prefs={services:[],area:"any",stars:0,budget:null,described:true,guests:req.guests,groups:null,separate:false,cheap:true,isolated:true,singleRoom:true};
    // Mỗi lượt chỉ cập nhật điều user vừa nói, không đọc hồ sơ và không dùng ngày đi của nhóm.
    const details=options.details||[t.replace(req.phrase," ")];
    for(const detail of details){
      const said=parse(detail,prefs.budget&&!prefs.budget.scope?"scope":"start",prefs);
      if(said.budget&&!TypedIntent.explicitCurrency(detail)){
        if(prefs.budget&&!prefs.budget.scope&&said.budget.scope)said.budget={...prefs.budget,scope:said.budget.scope};
        else delete said.budget;
      }
      if(/\b(?:khong gioi han|khong can ngan sach|bo ngan sach)\b/.test(detail))said.budget=null;
      Object.assign(prefs,said,{guests:req.guests,groups:null,separate:false});
    }
    delete prefs.limit;
    if(prefs.budget&&!prefs.budget.scope){
      bot("Mức "+fmt(prefs.budget.max)+" tính cho một phòng mỗi đêm, mỗi người hay cả chuyến? Bạn chỉ cần trả lời “mỗi phòng mỗi đêm” hoặc “cả chuyến”.",menuChips());
      return true;
    }
    if(prefs.budget&&scopes[prefs.budget.scope]?.[2]&&!futureNights(prefs)){
      bot("Bạn dự kiến ở lại mấy đêm để mình tính đúng tổng ngân sách "+fmt(prefs.budget.max)+"? Mình không dùng lịch đi trong hồ sơ của bạn.",menuChips());
      return true;
    }
    // One room is a hard constraint. Apartments/villas are separately labelled alternatives.
    const rows=HOTEL_DATA.hotels.flatMap(h=>h.rooms.filter(r=>Number.isInteger(r.capacity)&&r.capacity>=req.guests).map(r=>assess(h,r,prefs)));
    const eligible=rows.filter(r=>r.rooms===1&&!r.mismatch.length&&!r.over&&(!prefs.budget||r.comparable!=null));
    const kind=r=>r.room.type||"room";
    const connected=r=>r.features.includes("connecting")||/thong nhau/.test(normalized(r.room.name));
    const matches=eligible.filter(r=>kind(r)===req.kind&&(req.kind!=="room"||!connected(r)));
    const alternatives=eligible.filter(r=>req.kind==="room"&&kind(r)!=="room"&&["apartment","villa"].includes(kind(r)));
    const rank=rr=>[...rr].sort((a,b)=>(a.price.rate??Infinity)-(b.price.rate??Infinity)||a.capacity-b.capacity).slice(0,5);
    const render=rr=>rank(rr).map(r=>{
      const rate=r.price.rate==null?"chưa có giá, cần hỏi trực tiếp":fmt(r.price.rate)+"/"+(kind(r)==="room"?"phòng":"căn")+"/đêm"+(r.price.total!=null?" · "+fmt(r.price.total)+" / "+futureNights(prefs)+" đêm":"");
      return "• <b>"+esc(r.hotel.name)+"</b> — "+esc(r.room.name)+" · "+r.capacity+" người/"+(kind(r)==="room"?"phòng":"căn")+" · "+rate+"<br>📍 "+esc(r.hotel.address||"Đà Nẵng")+" · <a href=\""+esc(r.room.source||r.hotel.source)+"\" target=\"_blank\" rel=\"noopener noreferrer\">Thông tin ↗</a>";
    }).join("<br>");
    const type=req.kind==="room"?"phòng":req.kind==="villa"?"villa":"căn hộ";
    let message=(options.external?"Mình hiểu bạn đang tìm hộ người khác. Không cần sửa nhóm hay hồ sơ của bạn.<br>":"")+"Mình hiểu: bạn cần <b>một "+type+" chứa "+req.guests+" người</b>, không tự chia thành nhiều phòng. Mình chỉ dùng yêu cầu trong tin nhắn này, không lấy tiện ích cũ trong hồ sơ.";
    if(prefs.budget)message+="<br>Ngân sách: "+fmt(prefs.budget.max)+"/"+scopes[prefs.budget.scope][0]+".";
    if(matches.length)message+="<br><br>"+render(matches);
    else message+="<br>Danh mục hiện tại chưa có "+type+" đáp ứng đủ yêu cầu này. Không có nghĩa là ngoài thực tế không tồn tại.";
    if(alternatives.length)message+="<br><br><b>Phương án khác nếu bạn chấp nhận thuê cả căn (không phải một phòng):</b><br>"+render(alternatives);
    message+="<br><span class=\"hint\">Sức chứa và giá dự trù theo danh mục, chưa xác nhận phòng trống hay giá ngày đi. "+esc(DataAge.note())+"</span>";
    if(flow==="hotelAdvice")flow=null;
    state=null;
    capacityContext={owner:U(),guests:req.guests,kind:req.kind,at:Date.now()};
    bot(message,[{label:"Tìm lại",value:type+" "+req.guests+" người giá bao nhiêu"},{label:"Tư vấn chia phòng",value:"tư vấn chia phòng khách sạn cho "+req.guests+" người"},...menuChips().slice(0,2)]);
    return true;
  }

  function externalActive(){return owns()&&state.prefs.isolated&&Date.now()-state.at<=10*60e3;}
  function isExternalFollowup(text){
    if(!externalActive())return false;
    if(flow==="hotelAdvice")return true;
    const t=normalized(text);
    return state.stage==="results" && (t.startsWith("__advice:")||recheck.test(t)||/^(?:\d{1,3} (?:nguoi|khach)|[1-5] sao|duoi \d|gan bien|trung tam|ven song)\b/.test(t)||/^(?:chon|doi sang|uu tien|khong can|them|bo|tang len|giam con|ngan sach|them ngan sach|moi nguoi|moi phong)\b/.test(t));
  }
  return {route:routeAdvice,start:begin,startExternal,externalActive,isExternalFollowup,reset,top,fromProfile,shown,capacityQuery};
})();
