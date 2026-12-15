// Giá dự trù bằng VND cho một phòng hoặc căn mỗi đêm. Nguồn công bố ở từng thẻ.
const HOTEL_DATA = {
  areas: {
    beach: "Gần biển Mỹ Khê / An Thượng",
    river: "Ven sông Hàn",
    center: "Trung tâm Hải Châu",
    airport: "Khu sân bay",
    resort: "Non Nước / ven biển phía nam",
    other: "Khu khác",
  },
  services: {
    breakfast: "Bữa sáng", pool: "Hồ bơi", kitchen: "Bếp riêng",
    spa: "Spa", parking: "Chỗ đỗ xe", twin: "Giường riêng", view: "Hướng biển",
  },
  tiers: {
    1: {low:230000, high:450000, rate:350000},
    2: {low:280000, high:680000, rate:480000},
    3: {low:450000, high:1150000, rate:720000},
    4: {low:980000, high:2800000, rate:1450000},
    5: {low:2200000, high:10400000, rate:3400000},
  },
  hotels: [
    {
      id:"la-beach", name:"La Beach Hotel", stars:1, equivalent:true, area:"beach", address:"22 Lê Bình, An Hải",
      source:"https://www.expedia.com/Da-Nang-Hotels-La-Beach-Hotel-Hotel.h39453737.Hotel-Information",
      priceSource:"https://www.klook.com/vi/hotels/detail/541581-la-beach-hotel/",
      services:["parking"],
      rooms:[
        {id:"twin",name:"Superior Twin",capacity:2,rate:420000,services:["twin"],estimated:true},
        {id:"family",name:"Family Deluxe",capacity:4,rate:690000,services:[],estimated:true},
      ],
    },
    {
      id:"san-san", name:"San San Hotel Đà Nẵng", stars:2, equivalent:true, area:"beach", address:"54 An Thượng 26, Ngũ Hành Sơn",
      source:"https://en.planetofhotels.com/vietnam/da-nang/san-san-hotel-da-nang",
      priceSource:"https://www.google.com/travel/hotels/entity/ChkI--O_9MuRpsk2Gg0vZy8xMWJ3NHM3ZDM5EAE",
      services:[],
      rooms:[
        {id:"double",name:"Superior Double",capacity:2,rate:310000,services:[]},
        {id:"family",name:"Family Suite",capacity:4,rate:560000,services:[],estimated:true},
      ],
    },
    {
      id:"my-khe", name:"My Khe Hotel", stars:3, area:"beach", address:"254 Võ Nguyên Giáp, An Hải",
      source:"https://www.google.com/travel/hotels/entity/ChcIsZr5pKj94qw0GgsvZy8xdGhmNjEwYxAB",
      services:[],
      rooms:[
        {id:"double",name:"Standard Double",capacity:2,rate:520000,services:["breakfast"]},
        {id:"triple",name:"Superior Triple",capacity:3,rate:610000,services:["breakfast"]},
        {id:"family",name:"Family Quadruple",capacity:4,rate:700000,services:["breakfast"]},
      ],
    },
    {
      id:"sala", name:"Sala Danang Beach Hotel", stars:4, area:"beach", address:"36–38 Lâm Hoành, An Hải",
      source:"https://salahotelgroup.com/en/saladanangbeachhotel/",
      priceSource:"https://khachsandanang.shop/sala-beach-hotel.html",
      services:["pool","spa"],
      rooms:[
        {id:"double",name:"Superior City View",capacity:2,rate:1200000,services:[]},
        {id:"family",name:"Family Suite · hai phòng thông nhau",capacity:4,rate:2600000,services:["twin"]},
        {id:"apartment",name:"Căn hộ hai phòng ngủ",capacity:4,rate:null,services:["kitchen","twin"]},
      ],
    },
    {
      id:"novotel-han", name:"Novotel Danang Premier Han River", stars:5, area:"river", address:"36–38 Bạch Đằng, Hải Châu",
      source:"https://www.novotel-danang-premier.com/rooms-suites/two-bedroom-apartment-balcony-han-river-view-1-king-bed-2-single-beds/",
      priceSource:"https://www.expedia.com.vn/Da-Nang-Khach-San-Novotel-Danang-Premier-Han-River.h5366211.Thong-tin-khach-san?chkin=2026-12-09&chkout=2026-12-10&top_cur=VND",
      services:["parking"],
      rooms:[{id:"apt2",name:"Căn hộ hai phòng ngủ",capacity:4,rate:8505000,services:["kitchen","twin"]}],
    },
    {
      id:"furama", name:"Furama Resort Đà Nẵng", stars:5, area:"resort", address:"105 Võ Nguyên Giáp, Ngũ Hành Sơn",
      source:"https://furamavietnam.com/vi/rack-rate-public-rate/",
      services:["pool","breakfast"],
      rateNote:"Bảng giá công bố năm 2026. Sức chứa dùng để tính là số khách đã gồm trong giá.",
      rooms:[
        {id:"garden",name:"Garden Superior",capacity:2,rate:8186000,services:[]},
        {id:"ocean",name:"Ocean Deluxe",capacity:2,rate:10395000,services:["view"]},
        {id:"villa2",name:"Villa hai phòng ngủ",capacity:4,rate:24222000,services:[]},
        {id:"villa3",name:"Villa ba phòng ngủ",capacity:6,rate:29222000,services:[]},
        {id:"villa4",name:"Villa bốn phòng ngủ",capacity:8,rate:53130000,services:["view"]},
      ],
    },
  ],
};
