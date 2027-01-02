/* Ảnh thật từ Wikimedia Commons, đã xem từng ảnh và đối chiếu tên. Chỉ tải khi cần (vn-load.js).
   VN_PHOTO_FILES: "2 ký tự đầu của md5 tên tệp + tệp|tác giả|giấy phép|bề ngang nếu dưới 1280". VN_PHOTOS: khóa → số thứ tự tệp, kèm "~chú thích" khi ảnh không chụp đúng mục đó
   mà chụp nơi gần nhất có ảnh (tên nơi trong ảnh) hoặc món cùng loại ("Ảnh minh họa"). Giấy phép: s4 = CC BY-SA 4.0, b4 = CC BY 4.0, 0 = CC0, p = phạm vi công cộng, px = giấy phép Pexels (tệp ghi "--" rồi tới đường dẫn đầy đủ). */
const VN_PHOTO_FILES = `
6aHang_Sửng_Sốt_3.jpg|Mike Colvin|b2
5dĐảo_Ti_Tốp.jpg|NKSTTSSHNVN|s4
e7Quang_Ninh_Museum_entrance_hall.jpg|Hoangkid|s4
dfBai_Chay_beach,_Ha_Long,_Vietnam,_20240129_0915_3958.jpg|Jakub Hałun|b4
b5Hang_luồn_vịnh_Lan_Hạ_Cát_Bà.jpg|Tuyencabr|s4
36Vườn_Quốc_gia_Cát_Bà.jpg|Tuyencabr|s4
3aPháo_đài_Thần_công_Cát_Bà.jpg|Tuyencabr|s4
6eLàng_chài_Cái_Bèo_1.jpg|Goodmorninghpvn|p
33Bai_tam_Dao_Khi.JPG|Viethavvh|p
59Bãi_đá_Cầu_Mỵ.jpg|Motbit|s4
3bBãi_biển_Sầm_Sơn_chụp_từ_hòn_Cổ_Giải.jpg|Bách Trần|0
d1Hon_Trong_Mai.jpg|Hungda|s3
d2Đền_Độc_Cước.jpg|Bùi Thụy Đào Nguyên|s4
3cCổng_Bắc_thành_nhà_Hồ_.jpg|Gieng Cung|s4
a4Bãi_biển_Cửa_Lò..jpg|Bùi Thụy Đào Nguyên|s3
92Toàn_cảnh_Đà_Nẵng_từ_đỉnh_bàn_cờ_bán_đảo_Sơn_Trà.png|LuatgiaNguyenNgoc|s4
0aSun_World_Ba_Na_Hills_aerial_overview_sunset_Da_Nang_Vietnam.jpg|Vivu Vietnam|s4
96Cho_Con_DN_corner.JPG|Dragfyre|s3
0eBãi_tắm_đảo_bé_Lý_Sơn.jpg|Đôi Ta Đi|s4
6dKy_Co_beach,_Quy_Nhon_city,_Binh_Dinh_province,_Vietnam.jpg|Lê Hồ Bắc|s4
52Eo_Gió_-_Nhơn_Lý.jpg|Hưng Hồ Bá|b2
350040323_Thap_Doi_Cham_Hindu_complex,_Quy_Nhon,_Binh_Dinh_Vietnam_281.jpg|Ms Sarah Welch|0
af0040323_Thap_Banh_It_complex,_Nhon_Hoa,_Binh_Dinh_Vietnam_001.jpg|Ms Sarah Welch|0
7fBasalt_rocks_at_Gành_Đá_Đĩa.jpg|Prince Roy|b2
aaMũi_Điện_(41910099355).jpg|Tran Anh Khoa (zorrotran)|s2
38Thap_Nhan_Hindu_temple,_Tuy_Hoa,_Phu_Yen_province,_Vietnam_23.jpg|Ms Sarah Welch|0
70Đầm_Ô_Loan,_An_Hiệp,_Tuy_An,_Phú_Yên.jpeg|Linhcandng|s3
ecNhà_thờ_Mằng_Lăng_-_Phú_Yên.jpg|Đông Hồ|s2
12Tháp_Bà_PONAGAR_-_panoramio.jpg|Makarenko Sasha|s3
5aHon_Mun_island_(Hòn_Mun),_Cam_Ranh,_Nha_Trang,_Việt_Nam_20140518_105634_(taken_with_Samsung_Galaxy_Note_3).jpg|Nguyen Hung Vu|b2
32Hòn_chồng_Nha_Trang_năm_2016_(5).jpg|Phương Huy|p
05Viện_Hải_Dương_học_Nha_Trang_(Bảo_tàng_Hải_dương_học).jpg|Phương Huy|p
59Chùa_Long_Sơn_Nha_Trang_-_panoramio.jpg|Lam Tr Th|s3
11Nha_Trang_Bay_and_Vinwonders._Nha_Trang,_Vietnam._June_2025.jpg|Rayrayokocha|b4
afNha_Trang_Chợ_Đầm_market_-_panoramio.jpg|The Erica Chang|b3
a6Vịnh_Vĩnh_Hy_ở_Ninh_Thuận,_tháng_7_năm_2012_(25).jpg|Phương Huy|s4
76Hang_Rái_in_Ninh_Thuan_Province,_Vietnam.jpg|P.T.Đ|s4
2bPo_Klong_Garai_06.jpg|Dragfyre|s3
c4Đồi_cát_Nam_Cương.jpg|Transson|s4
2aLàng_gốm_Bầu_Trúc,_Phước_Dân,_Ninh_Phước.jpg|Windrain|s4
6bNinh_Chu_Beach_(Bãi_biển_ninh_chữ_Ninh_Thuận_)_-_panoramio.jpg|Lam Tr Th|s3
66Đồi_cát_bay_Phan_Thiết.jpg|Liftold|s3
96Bàu_Trắng_(28680306740).jpg|Hưng Hồ Bá|b2
79Suối_Tiên_(Mũi_Né).jpg|Ian Armstrong|s2|800
6fLàng_chài_ở_Mũi_Né,_Phan_Thiết,_Bình_Thuận.JPG|Đông Sơn|s3
feTháp_Po_Sah_Inu,_Phan_Thiết,_Bình_Thuận.JPG|Dongson*vmvn|s3
9aHải_đăng_Kê_Gà_-_Bình_Thuận.JPG|Tokeisan|b3
62Tượng_Chúa_Kitô_Vua_ở_Vũng_Tàu_2016_(02).jpg|ManlyBoys|p
49Ảnh_đẹp_Vũng_Tàu_-_Biển_bãi_sau_-_Gần_Hòn_Bà.jpg|Willyvu|s4
03Hải_đăng_Vũng_Tàu.JPG|Hoangvantoanajc|s3
2cMũi_Nghinh_Phong.JPG|Hoangvantoanajc|s3
91Vung_Tau_Bach_Dinh.JPG|BrightRaven|s3
d5Nhà_tù_Côn_Đảo.JPG|Tycho, shansov.net|s3
dfNghĩa_Trang_Hàng_Dương_Võ_Thị_Sáu_Côn_Đảo_Vũng_Tàu_(02-09-2014)_-_panoramio.jpg|Lam Tr Th|s3
5cHòn_Bảy_Cạnh_Côn_Đảo_-_panoramio.jpg|Tuderna|b3
3dCôn_Đảo_National_Park.jpg|Tycho, shansov.net|s3
0bBãi_Sao_Beach.jpg|Prince Roy|b2
21Cap-treo-hon-thom-3.jpg|Vivu Vietnam|s4
0eDinh_Cậu,_Dương_Đông,_Phú_Quốc,_Kien_giang_-_panoramio.jpg|trungydang|b3
5bNhà_tù_Phú_Quốc,_An_thới,_Kiên_Giang,_Vietnam_-_panoramio.jpg|trungydang|b3
dd2023-07-30_Grand_World_Phú_Quốc_211957.jpg|松岡明芳|s4
6eSuối_Tranh_Phú_Quốc_(37732306046).jpg|Sketyl none|b2
70Fansipan_Summit_3143m_aerial_view_Sa_Pa_Lao_Cai_Vietnam.jpg|Vivu Vietnam|s4
36Trong_bản_Cát_Cát.png|Bùi Thụy Đào Nguyên|s4
afĐèo_Ô_Quy_Hồ_1.JPG|Liftold|b3
94Nui_Ham_Rong_mua_xuan.jpg|wtpwt|s3|1146
f4Nhà_thờ_đá_Sa_Pa.jpg|Bùi Thụy Đào Nguyên|s3
00Cột_cờ_Lũng_Cú_-_Hà_Giang.JPG|Leminhel|p
2aDeo_Ma_Pi_Leng,Pai_Lung,_Meo_vac,_Hagiang,_vn_-_panoramio.jpg|trungydang|b3
33Khu_pho_co,_tt_Dong_van,_tinh_Hagiang_Việt_Nam_-_panoramio.jpg|trungydang|b3
3dDinh_thự_vua_Mèo_họ_Vương_-_Vuong’s_Palace,_Đồng_Văn.jpg|Khánh Hmoong|b2
69Hmong_Girl_in_PhoCao_HaGiang_2005.JPG|BacLuong|p
5aThung_lũng_mận_Nà_Ka.png|Motbit|s4
e1Bach_Long_glassbridge_2022.jpg|DangTungDuong|s4
55Nhảy_dù_lượn_từ_đèo_Khau_Phạ_ngắm_bản_Lìm_mông.jpg|Motbit|s4
1eSống_lưng_khủng_long_Tà_Xùa.jpg|NKSTTSSHNVN|s4
22Núi_non_Tà_Xùa_1_-NKS.jpg|NKSTTSSHNVN|s4
deThac_Ban_Gioc.jpg|Caobangpro|b3
1bĐộng_Ngườm_Ngao.jpg|Bùi Thụy Đào Nguyên|s4
03Pác_Bó.jpg|Tycho, shansov.net|s3
55Núi_Mắt_Thần.jpg|Nông Minh Tuấn|0
56Thác_Bạc_Tây_Thiên_-_panoramio.jpg|Nguyen Tam|s3
f7Cánh_đồng_bản_Lác.jpg|Motbit|s4
a3Hố_bộc_phá_ở_đồi_A1.jpg|Ioe2015|s4
72Đèo_Pha_Đin_-_panoramio.jpg|ChieuTimViet|b3
63Hồ_Xuân_Hương,_Đà_Lạt_(2).JPG|Prenn|s3
07Thác_Datanla,_Đà_Lạt.JPG|Prenn|s3
79Ga_Đà_Lạt_2022.jpg|Huynhdat1909|s4
42Lầu_trống_thiền_viện_Trúc_Lâm,_Đà_Lạt_(3).JPG|Prenn|s3
b1Đà_Lạt_th2n2022_(chợ_đêm)_(2).jpg|Phương Huy|s4
7dĐồi_chè_Cầu_Đất,_tháng_11_năm_2011_-_1.jpg|ℍmoong|b2
bcChiec-thuyen-ngap-nuoc-o-ho-dak-ke-mang-den.jpg|Đào Phúc Quang Vũ|s4
ddNhà_thờ_gỗ_Kon_Tum.jpg|Bùi Thụy Đào Nguyên|s4
6aThác_Dray_Nur-Buôn_Ma_Thuật_-_panoramio.jpg|Bich Le|b3
90Buôn_Đôn_1.jpg|Alohaohana1994|s3
4bHồ_Lắk.JPG|Daaé|p
cdBuon_ako_dhong_khu_sinh_thai_1.JPG|Key2015|s4
6eBietdien1.JPG|Dotuanhungdaklak|s3
daBiển_Hồ_-_Pleiku,_Gia_Lai,_Việt_Nam.jpg|Pxchanh|0
a4Chùa_Minh_Thành_-_panoramio.jpg|VŨ HÙNG|s3|800
8eTòa_Thánh_Cao_Đài_ở_Tây_Ninh.jpeg|ZebraX|p
2aLò_Gò-Xa_Mát_2026-07-05_115940.jpg|Tkin VN014|s4
b6Một_hồ_nước_tại_Ma_Thiên_Lãnh.jpg|Khangdora2809|s4
96Hồ_Hoàn_Kiếm,_Hà_Nội_003.JPG|Phan Minh Tuấn|s4
d0Điêu_khắc_hổ_trên_ngôi_đình_ở_Phố_cổ_Hà_Nội_năm_2017_(8).jpg|Phương Huy|s4
76Văn_Miếu_Môn_VMQTG.jpg|Trung geo|s4
fbLăng_chủ_tịch_Hồ_Chí_Minh_về_đêm.jpg|Hoangvantoanajc|s3
a9Newone_-_chiều_hè_Hồ_Tây_03.jpg|Newone|s4
b3Nhà_Hát_Lớn,_Hà_Nội_001.JPG|Phan Minh Tuấn|s4
1aHoa_Lo_Prison_(Maison_Centrale),_Hanoi_(6923115824).jpg|David McKelvey|b2
84Nhà_thờ_Đức_Bà_Sài_Gòn_-_panoramio.jpg|Tuderna|b3
84Bảo_tàng_chứng_tích_chiến_tranh,_tp_Ho_chi_minh_vietnam,_vo_Van_tan_-_panoramio.jpg|trungydang|b3
84Phố_đi_bộ_Nguyễn_Huệ_trong_sự_kiện_HIFF_2024.jpg|Khangdora2809|b4
49Khu_du_lich_Địa_Đạo_Củ_chi,_Phú_Hiệp,Phú_Mỹ_Hưng,_tphcmvn_-_panoramio.jpg|trungydang|b3
14Landmark_81_in_2021.jpg|Joefrance1995|s4|1060
4aNhà_hát_thành_phố_Hải_Phòng_(2019).png|Akira|s4
d1Khu_du_lịch_Đồ_Sơn,_Đồ_Sơn,_Hải_Phòng,_Vietnam_-_panoramio.jpg|duymanh.do89|s3
35Hải_Phòng_-_Thousand-armed_Avalokitsvara_altar_at_Dư_Hàng_Pagoda_Feb_2024.jpg|BigDom|s4
2cChùa_Thiên_Mụ_-_Huế_(2024)_-_img_09.jpg|Chainwit.|b4
3bLĂNG_KHẢI_ĐỊNH,_TP_HUẾ_-_panoramio.jpg|VŨ HÙNG|s3|1278
d3Xung_Khiêm_Tạ,_Lăng_Tự_Đức,_TP_Huế_-_panoramio.jpg|VŨ HÙNG|s3|920
67Nhà_Hàng_Nổi_Sông_Hương_(Sông_Hương_Floating_Restaurant)_Hue_(2024).jpg|Chainwit.|b4
d5Dong_Ba_Market_(Hue)_-_Chợ_Đông_Ba_Huế_(July_2024)_-_img_02.jpg|Chainwit.|b4
1bPhá_Tam_Giang.jpg|19|s4
4dHội_An,_Chùa_Cầu,_2020-01_CN-02.jpg|Steffen Schmitz|s4
9cPhố_cổ_Hội_An_-_panoramio.jpg|VCTBR|b3
49Hội_An_2024_-_Fujian_Assembly_Hall_(Hội_quán_Phúc_Kiến_,_會安福建會館)_-_img_01.jpg|Chainwit.|b4
0bTrang_An_Landscape_Complex,_Ninh_Binh_Province,_Vietnam,_20240202_1456_5313.jpg|Jakub Hałun|b4
b8Tam_Cốc-Bích_Động_in_Ninh_Binh_province.jpg|travel oriented|s2
2fView_from_Hang_Mua.jpg|Shyamal|s4
c3Cổng_Đông_Cố_đô_Hoa_Lư,_Ninh_Bình.jpeg|Linhcandng|s3
b1Cổng_chính_chùa_Bái_Đính_-_panoramio.jpg|ChieuTimViet|b3
0aKhung_cảnh_thiên_nhiên_tươi_đẹp_bên_trong_Vườn_Quốc_gia_Cúc_Phương_tại_Ninh_Bình,_Việt_Nam.jpg|Peter Jackal|s4|800
21Đền_Đô_-_14061132515.jpg|Cuong PM|b2
edChùa_Dâu.jpg|BFDI21O|0
55Chùa_Bút_Tháp_1.jpg|BFDI21O|0
1aĐền_Hùng,_Phú_Thọ_(1).jpg|Johnlemon|s2|1024
bdXuan_Son_2.JPG|Viethavvh|p
09Thành_cổ_Quảng_Trị_4.jpg|Bùi Thụy Đào Nguyên|s3
b2Bom_đạn_Mỹ_ở_địa_đạo_Vịnh_Mốc.JPG|LÊ TẤN LỘC|s3|1024
baBenhai04.JPG|Đỗ Tuấn Hưng|s3|1280
7bDi_tích_sân_bay_Tà_Cơn_th5n2023_(cây_cối)_(4).jpg|Phương Huy|0
96Dong_Hoi_Phong_Nha_grotten.jpg|Andre Hospers|b4
53Paradise_cave.JPG|Tycho, shansov.net|s3
91Ba_Be_Lake_7.jpg|Pilip|s2|1280
3cDau_Dank_Waterfall_2014.jpg|Ekrem Canli|s3
b4Động_Nười_Xưa.jpg|Khoitran1957|s4
7aBiển_Lăng_Cô.JPG|LÊ TẤN LỘC|s3|1024
08CHỢ_NỔI_CÁi_Răng,_Ninh_Kiều,_Cần_Thơ,_Việt_Nam_-_panoramio.jpg|trungydang|b3
fdBến_Ninh_Kiều,_Cần_Thơ.JPG|Phương Huy|p
8dNhà_cổ_Bình_Thủy_2.jpg|Thuydaonguyen|b3
20Thiền_viện_Trúc_Lâm_Phương_Nam.jpg|Bùi Thụy Đào Nguyên|s3
deCầu_Cần_thơ_Tân_An,_Ninh_Kiều,_Cần_Thơ,_Việt_Nam_-_panoramio.jpg|trungydang|b3
53Rưng_tRàm_TRà_sư,_tinh_Biên_An_giang,_Vietnam_-_panoramio.jpg|trungydang|b3
99Miếu_Bà_Chúa_Xứ_Núi_Sam.jpg|Bùi Thụy Đào Nguyên|s3
e0Chùa_Vạn_Linh_trên_đỉnh_núi_Cấm.jpg|Bùi Thụy Đào Nguyên|s3
59Chợ_nổi_Long_Xuyên.jpg|Bùi Thụy Đào Nguyên|s3
9bHồ_đá_đối_Tà_pạ,Huyện_tri_tôn,Chau_doc_.Angiang_-_panoramio.jpg|trungydang|b3
e1Làng_hoa_Tân_Quy_Đông.jpg|Bùi Thụy Đào Nguyên|s3
a7Vườn_Quốc_Gia_Tràm_Chim,_Phú_Hiệp,Tam_Nong,_Đồng_tháp,_Vietnam_-_panoramio.jpg|trungydang|b3
85Vật_dụng_trong_Nhà_Cổ_Huỳnh_Thủy_Lê_(2).jpg|Bùi Thụy Đào Nguyên|s3
f7Tượng_Nguyễn_Sinh_Sắc_trong_khu_di_tích.jpg|Bùi Thụy Đào Nguyên|s3
96Rừng_tràm_Gáo_Giồng,_Đồng_Tháp_-_panoramio.jpg|Dinh Ngoc Binh|s3
3cTàu_du_lịch_cặp_bến_cồn_Phụng.jpg|Bùi Thụy Đào Nguyên|s3
e5Bến_tàu_cồn_Quy.jpg|Bùi Thụy Đào Nguyên|s3
02Mộ_Nguyễn_Đình_Chiểu_và_vợ.jpg|Bùi Thụy Đào Nguyên|s3
80Cu-lao-thoi-son.jpg|Trainghiemdi|s4|966
60Kiến_trúc_Chùa_Vĩnh_Tràng,_Mỹ_Tho_4.jpg|Kwozyn|0
e4Trại_rắn_Đồng_Tâm.JPG|Hoangvantoanajc|s3
2cChùa_Dơi_Sóc_Trăng_(40553739771).jpg|Mai Lan|s2
63Chùa_Chén_Kiểu.jpg|Bùi Thụy Đào Nguyên|s3
f4Tượng_phật_nằm_tại_Sóc_Trăng_1.jpg|Huynhdat1909|s4
3eChợ_nổi_Ngã_Năm,_Sóc_Trăng.jpg|Huỳnh Hoàng Nhật Duy|s4|720
20Cù_Lao_Dung,_Sóc_Trăng.jpg|NDS|s3|1024
18Ao_Bà_Om,_Trà_Vinh.jpg|ASM|s3
0eChùa_Âng.jpg|Bùi Thụy Đào Nguyên|s3
01Cổng_chùa_Hang_(Trà_Vinh).jpg|Bùi Thụy Đào Nguyên|s3
95Biển_Ba_Động,_Trà_Vinh.jpg|Baoothersks|b4
bdChùa_Vàm_Ray.jpg|TruongVienNinh|0|800
81Mui_Ca_Mau_005.JPG|Ctvn wikiviet|p
a5Hòn_Đá_Bạc_(2).jpg|Vietic2|b4
84Nhà_Công_tử_Bạc_Liêu,_TX.Bạc_Liêu.jpg|Dongson.vmvn|s3|1024
56Khu_lưu_niệm_Đờn_ca_tài_tử_Nam_Bộ.jpg|Bùi Thụy Đào Nguyên|s3
86Nhà_Thờ_Tắc_Sậy_-_Bạc_Liêu_-_panoramio.jpg|sonpano|s3
6dKhu_bảo_tồn_loài_–_sinh_cảnh_Vườn_chim_Bạc_Liêu.jpg|Huỳnh Hoàng Nhật Duy|s4|1280
9fChùa_Xiêm_Cán_Bạc_Liêu.webp|SoThien694|b4|1015
35Thạch_Động.jpg|Bùi Thụy Đào Nguyên|s3
47Mũi_Nai_(5501968645).jpg|ilf_|s2
ffLăng_Tổng_Trấn_Hà_Tiên_-_Mạc_Cửu_(52352815996).jpg|Kien Mike|p
95Trên_núi_Đá_Dựng.jpg|Bùi Thụy Đào Nguyên|s3
01Di_tích_bia_chủ_quyền_quần_đảo_Hải_Tặc.jpg|Đỗ Doãn Hoàng|s3|1272
43Asia_Cruise_Junk_in_Halong_bay.JPG|Arianos|p
ebHalong_Bay_-_Flickr_-_tuanleanh5561.jpg|Le Anh Tuan|p
fcChùa_Hoa_Yên.jpg|Bùi Thụy Đào Nguyên|s3
4fCat_Co_1_Beach-Cát_Bà_Island-Andres_Larin.jpg|Saaremees|s4
34Cau_My_Stone_Reef_(37043433116).jpg|Hòa Nguyễn|b2
e7Bãi_biển_Hồng_Vàn.jpg|Phuotcafe|s4
51Alone_front_of_Co_To_beach,_Viet_Nam_(160620021).jpg|Tuấn Nguyễn|s3
57Bãi_biển_Sầm_Sơn_ở_Thanh_Hóa.jpg|Bùi Thụy Đào Nguyên|s3
88Hòn_Ngư,_Cửa_Lò,_Nghệ_An.jpeg|Linhcandng|s3
82Kim_Lien_Monuments_Park.JPG|Liftold|s3
e5My_Khe_Beach_Danang_Coastline.jpg|Jpatokal|s4
6fDa_Nang_Dragon_Bridge_2020_IMG_3909.jpg|Kuroczynski|s4
29Buddhist_temple_complex_on_the_Thuy_Son,_Da_Nang_Marble_Mountains_(2024)_-_img_02.jpg|Chainwit.|b4
b9Hồ_Thới_Lới_(An_Hải-Lý_Sơn-Quảng_Ngãi)_-_panoramio.jpg|Nghiem DangVi|b3
7fLy_Son_Island_19_-_panoramio.jpg|Kim Yong Soo|b3
4cLy_Son_Island_20_-_panoramio.jpg|Kim Yong Soo|b3
efLy_Son3.jpg|BertholdD|s3|1024
d8Ly_Son_Island_01_-_panoramio.jpg|Kim Yong Soo|b3
00Quy_Nhon_Beach_Phuong_Mai_Peninsula.jpg|VeeWin|s4
5cNhơn_Hải,_Quy_Nhơn_-_33275233023.jpg|Trường Sơn|0
b5Bãi_Xép_2.jpg|Christophe95|s4
15Sheep-3023520.jpg|Quangpraha|0
6aChualinhsonphuquy.jpg|Thái Nhi|p
6cCable_cars_to_Cloud_Lake_Theme_Park_in_Vung_Tau.jpg|Phó Nháy|p
77Bai_Truoc_Vung_Tau.jpg|NDTK08|b4
4fPulo_Condore_island_beach.jpg|Tycho, shansov.net|s3
4dPhu_Quoc_jungle_2025.jpg|Elmschrat|0
efCau_Cang_Dao_nam_du,_xa_An_Sơn,huyen_Kiên_Hải,_tỉnh_Kiên_Giang,_Việt_Nam,01-07-2016-Dyt_-_panoramio.jpg|trungydang|b3
b5Bai_Cay_Men,Dao_nam_du.Xa_An_Sơn,huyen_Kiên_Hải,_tỉnh_Kiên_Giang,_Việt_Nam,02-07-2016-Dyt_-_panoramio.jpg|trungydang|b3
fbBia_tuong_niemdan_lang_chai_dao_Nam_du,xa_An_Sơn,huyen_Kiên_Hải,_tỉnh_Kiên_Giang,_Việt_Nam,02-07-16-Dyt_-_panoramio.jpg|trungydang|b3
26Cay_co_thu,_Dao_Nam_du,_Xa_An_Sơn,HUyen_Kiên_Hải,_tỉnh_Kiên_Giang,_Việt_Nam,02-07-2016-Dyt_-_panoramio.jpg|trungydang|b3
efCau_cang_Dao_cu_tron-quan_Dao_nam_du._xa_An_Sơn,_Huyen_Kiên_Hải,_tỉnh_Kiên_Giang,_Việt_Nam,02-07-16-Dyt_-_panoramio.jpg|trungydang|b3
49Tandem_paragliding_over_rice_terraces,_Muong_Hoa_Valley,_Sa_Pa.jpg|Sapa Paragliding|s4
36Ta_Van_Muong_Ha_vallei_(84346).jpg|Andre Hospers|b4
c3Sông_Nho_Quế_2022_-_NKS.jpg|NKSTTSSHNVN|s4
9eTt._Tam_Sơn,_Quản_Bạ,_Hà_Giang,_Vietnam_-_panoramio.jpg|trungydang|b3
71Moc-chau-tea-doi-2094890_960_720.jpg|ToanNguyen|0|960
e9Thacdaiyem.jpg|ePi.Longo|s2|640
d9Pha_Luong.jpg|Dangquynhle|s4|960
bfRice_terrace.png|Hoang Giang Hai|b2|900
9dLapantan.jpg|jihadv|b2|1024
26Tu_Le,_Yen_Bai.jpg|Vietnam Photo Tours, An Bui|b2
56KHAU_PHẠ_MÙA_NƯỚC_ĐỔ_-_panoramio.jpg|VŨ HÙNG|s3|1157
61On_cloud_in_Ta_Xua.jpg|HaiLit|0
2aThị_trấn_Tam_Đảo_-_NKS.jpg|NKSTTSSHNVN|s4
67Tam_Đảo_TT.jpg|NKSTTSSHNVN|s4
f7Ba_dinh_nui_Tam_Dao.jpg|Nhcuong81|b3
31Khu_du_lịch_Tam_Đảo.jpg|Viethavvh|p
adStilt-House-construction-Mai-Chau,-Vietnam.jpg|Steven C. Price|s4
d9Hoa_Binh_lake.jpg|Tttrung|s4
0aPù_Luông_-_02.jpg|Benjamin Smith|s4
7dBunker_of_Colonel_de_Castries_-_Dien_Bien_Phu_-_Vietnam_-_02_(48168824237).jpg|Adam Jones|s2
48The_Victory_Monument_of_Dien_Bien_Phu_(front).jpg|Ioe2015|s4
60Đà_Lạt_năm_2018,_con_đường_đất_sét_(tạo_hình_đỉnh_Langbiang)_(7).jpg|Phương Huy|s4
1dThe_statue_of_Our_Lady_of_Fatima_in_Mang_Den.jpg|Liverpoolmylove|s4
a7Cuoc-song-nguoi-dong-bao-tai-lang-kon-pring-thi-tran-mang-den-kon-tum-03.jpg|Đào Phúc Quang Vũ|s4
30Pleiku_Square.jpg|Genghiskhan|s3|1200
81Cao_nguyên_Mơ_Nông,_Đắk_Nông.jpg|Dongson.vmvn|s3|1024
b9Thác_Gia_Vĩ.jpg|Trantrungluong|s4|960
e1Thác_Lưu_Ly_thơ_mộng.jpg|Hjhj2|s4|720
c7Ba_Den_Mountain_summit_temple_illuminated_night_fog_Tay_Ninh_Vietnam.jpg|Vivu Vietnam|s4
8fDau_Tieng_Lake_-_50767513742.png|Cuong Tran|p
41Thang_Long_Citadel.jpg|Minhle817|s4|800
daPalacio_de_la_Reunificación,_Ciudad_Ho_Chi_Minh,_Vietnam,_2013-08-14,_DD_37.JPG|Diego Delso|s3
f5Ben_Thanh,_Ciudad_Ho_Chi_Minh,_Vietnam,_2013-08-14,_DD_01.JPG|Diego Delso|s3
afHCMC_Binh_Tay.jpg|Lerdsuwa|s3
92Chợ_Sắt_Hải_Phòng_-_panoramio.jpg|An Nguyễn Hải|s3
abMeridian_Gate,_Hue_(I).jpg|Supanut Arunoprayote|b4
17Hue_Vietnam_Tomb-of-Emperor-Minh-Mang-01.jpg|CEphoto, Uwe Aranas|s3
82Basket_Boat_and_the_Bamboo_forest_(Unsplash).jpg|Chester Ho|0
b02024-11-23_An_Bang_Beach_in_Hoi_An_in_November.jpg|Alexkom000|b4
f32024_-_Mỹ_Sơn_Sanctuary_Temple_E7_-_img_01.jpg|Chainwit.|b4
41Van_Long_Nature_Reserve_Riet_Grotten_Kalksteen_Ninh_Binh_(94589).jpg|Andre Hospers|b4
04Amitabha_of_Phat_Tich_pagoda_(reproduction),_Bac_Ninh_province,_1057_AD_DSC04838.JPG|Daderot|0
d9Quan_Ho-Ensemble.JPG|Chrisvomberg|s3|1280
7aAoChau3.JPG|Bùi Thế Tâm|s3
95Nghĩa_trang_liệt_sĩ_Trường_Sơn.JPG|Liftold|s3
cdBiển_Cửa_Việt_th4n2023_(bãi_biển,_từng_con_sóng_vỗ_bờ)_(4).jpg|Phương Huy|0
e1Rau_muống_biển_ở_Nhật_Lệ.jpg|Bùi Thụy Đào Nguyên|s3
47Ba_Be_Lake_6464.jpg|Daniel Vaulot|s25|1024
3fPac_Ngoi_homestay.JPG|Ba Be National Park|s3
77Hua-Ma-Cave.png|Hadesvn|s4
b7Primates_-_Endangered_Primate_Rescue_Center,_Cuc_Phuong_National_Park_(37610616456).jpg|U.S. Government Accountability Office|p
58Thousand_year_old_tree_in_Cuc_Phuong_National_Park,_Vietnam.jpg|TomFitzhenry|s4
a32024-03-26-tcc_cuc_phuong_entrance-2946.jpg|Superbass|s4
baCuc.Phuong.National.Park.jpg|Wikimedia Commons|p
6dCat_Tien_Nat_Park_C_2021-11-06_by_1April1950.jpg|1April1950|s4
8cGolden-cheeked_gibbon_female_CTNP.jpg|Roy Bateman|s4
ffCat_Tien_Park,_Vietnam,_Tree_canopy_over_blue_sky.jpg|Vyacheslav Argenberg|b4
9eVietnam_Birding_Tours_-_Vietnam_wildlife_Tours_Cat_Tien_National_Park.png|Wikimedia Commons|0|800
18Cat_Tien_National_Park,_Vietnam.jpg|Vyacheslav Argenberg|b2
45BenCu_forest_structure_23Dec08.jpg|Roy Bateman|s4
ebMiệt_vườn_Phong_Điền_Cần_Thơ_-_panoramio.jpg|Tuderna|b3
0bMosquée_de_la_communauté_cham_(Chau_Doc,_Vietnam)_(6620620155).jpg|dalbera|b2
f9Sen_ở_xã_Tấn_Kiều.jpg|Bùi Thụy Đào Nguyên|s3
66Buồng_dừa_Bến_Tre,_ng26th9n2022_(1).jpg|Phương Huy|0
1dLàm_kẹo_dừa_trên_cồn_Phụng.jpg|Bùi Thụy Đào Nguyên|s3
6cĐông_Hòa_Hiệp,_Cái_Bè,_Tiền_Giang,_Vietnam_-_panoramio.jpg|trungydang|b3
83Cau_Beton,_bien_Tan_thanh,_Go_cong_Dong_,_Tien_giang_-_panoramio.jpg|trungydang|b3
99Kênh_Trà_Vinh.jpg|Bùi Thụy Đào Nguyên|s3
1bChuối_tại_rừng_U_Minh_hạ.jpg|TuanUt|s4
03Intricate_prop_root_system_of_mangrove_tree_in_Ca_Mau_Vietnam.jpg|Nevillenguyen310|s4
f0Camau0205.jpg|Nguyentaithuyen|s4|1063
f0Golden_sunrise_reflection_on_river_in_Ca_Mau_captured_on_March_22_2026.jpg|Nevillenguyen310|s4
47Bạc_Liêu_windpower_farm.jpg|Tycho, shansov.net|s3
91Hồ_Đông_Hồ.jpg|Bùi Thụy Đào Nguyên|s3
83Chả_mực_Hạ_Long,_Quảng_Ninh,_Việt_Nam.jpg|Quyentruongrohgf|s4
a9Guangzhou-Beihai-shaochong-0459.jpg|Vmenkov|s3
deBún_bò_chả_và_mực_luộc_cho_bé_Na_(Cropped).jpg|Phương Huy|p
fcLive_seafood_for_sale_in_Phu_Quoc_night_market_Vietnam_5.jpg|FrogsLegs71|s3
1fNem_cua_bể_Hà_Nội_tại_Nguyễn_Sơn,_Tân_Phú,_tháng_9_năm_2018_(3).jpg|Phương Huy|p
10Phan_Thiết_ng25th7n2023_(mực_một_nắng_Phan_Thiết)_(2).jpg|Phương Huy|0
d8Cầu_gai_Nha_Trang.jpg|Phương Huy|p
40Chuối_ốc_đậu.jpg|Thang Nguyen|s2
cfNem_chua.jpg|Ron Diggity|b2
cbGỏi_Cá_Trích.jpg|OlBoes|s4
34Banh_Khoai_(4265580561).jpg|Charles Haynes|s2|627
1dSúp_lươn_&_bánh_mướt.jpg|Hoangkid|s4
57Mì_Quảng,_Da_Nang,_Vietnam.jpg|Christopher Crouzet|s4
17Bánh_tráng_cuốn_thịt_heo_(18521).jpg|Lê Huỳnh Bộ|s4
6aBun_cha_ca.jpg|Everyday English|s4
b9Ensaladang_Lato_(Seaweed_Salad)_-_Philippines_2.jpg|Obsidian Soul|s4
e5Bánh_xèo_1.jpg|Kent Wang|s2
b0Bun_cha_ca_rau_can.jpg|Nguyen Thi Quynh Tram|b3
8bHải_sản_ở_Đại_Sth_ng3th8n2023_(đầu_cá_ngừ_đại_dương)_(2).jpg|Phương Huy|0
c7Bánh_hỏi_trình_bày_trên_đĩa.jpg|Ngô Trung|s3
c5Com_ga_Viet_Nam_voi_ga_luoc_com_vang_va_nuoc_cham.jpg|Taikhuong04|s4
77Mẹt_nem_nướng_Nha_Trang.jpg|Letruongan1122|s4|960
88Bánh_căn_in_phan_rang,_vietnam.jpg|Saigon Time|0
d0Vườn_Nho_ở_Phan_Rang,_Ninh_Thuận.JPG|Đông Sơn|s3
ffBánh_canh_cua.jpg|SauceSupreme|b2
90Mucmotnang.jpg|johnlemon|s2
87Bánh_canh_cá_lóc_(bánh_canh_bột_mì)_ở_P1_Đông_Hà,_Tết_năm_2019_(2).jpg|Phương Huy|s4
5aBánh_khọt_by_Nguyenhai314.jpg|Nguyenhai314|s4
23Mút_hạt_bàng_ở_Côn_Đảo_(hàng_xách_tay)_(1).jpg|Phương Huy|p
2eGrilled_Sea_Urchin_Japanese_YakiUni.jp.jpg|サフィル|s4
41Ẩm_thực_Thanh_Hoá.JPG|Gió Đông|p
9dMón_cúng_Tết_năm_2019_tại_Đông_Hà_(Mực_tươi_luộc)_(2).jpg|Phương Huy|s4
4aỐc_len.jpg|Bùi Thụy Đào Nguyên|s3
80Thắng_cố.jpg|Alpha|s2
19Lợn_mán_mẹt.jpg|Viethavvh|s3
5fKhu_ẩm_thực_Bến_Nghé_ng13th8n2023_(cá_nướng_Tây_Bắc_Pa_tỉnh_tộp)_(6).jpg|Phương Huy|s4
97Bánh_cuốn_nhân_thịt.JPG|Casablanca1911|p
00Khu_ẩm_thực_Bến_Nghé_ng13th8n2023_(cá_nướng_Tây_Bắc_Pa_tỉnh_tộp)_(7).jpg|Phương Huy|s4
afXôi_nếp_cẩm（Quay_phim_tại_Khe_Rạn,Con_Cuông,Nghệ_An）.jpg|KoheiU|0|1108
11Gà_cậu_Cảm_(gà_mái_lông_đen)_(5).jpg|Phương Huy|p
05Che_Shan_tuyet.JPG|VuThiAnh|p
b2Bánh_cuốn_Thanh_Trì.jpg|Casablanca1911|p
d1Peking_duck_by_Mr_Wabu_in_Beijing.jpg|Mr Wabu|s2
fbChestnuts_roasted.jpg|Achromatic|b3|1280
b2Stir_fried_chayote_shoots_in_Taiwan.jpg|LWYang|b2
e3Cơm_lam_Tây_Nguyên.jpg|Lam Nguyen|b2|1024
fdXôi_ngũ_sắc.JPG|Khương Việt Hà|p
02Newone_-_lẩu_gà,_sườn_và_rượu_đinh_lăng.jpg|Newone|s4
fdBánh_tráng_nướng_TP._Hồ_Chí_Minh_-_street_food_in_Ho_Chi_Minh_City,_Vietnam.jpg|Light Write|s2
afSoy_milk_(2).jpg|LinasD|s3|937
2aCá_tầm_sống_Đà_Lạt_ở_Siêu_thị_AEON_ng16th11n2022.jpg|Phương Huy|0
7bRượu_cần_Con_Cuông,_Nghe_An.jpg|KoheiU|0
89BÚN_ĐỎ_ĐẮK_LẮK.jpg|Nlam.94|s4|1000
ffVietnamese_Hot_Drip_Coffee_-_The_Big_Bowl.jpg|Andy Li|0
03Banh_cuon_nhan_thit_cha_lua,_Banh_Cuon_Thang_Long.jpg|Ser Amantio di Nicolao|s4
eaPhở_khô_Gia_Lai_ở_Tân_Phú,_phần_nạm_bò_(1).jpg|Phương Huy|p
cdCá_lăng_đuôi_đỏ_Gò_Vấp.jpg|Phương Huy|p
caBò_tơ_Nhân_Phát_LVQ_ng25th4n2021_(món_bò_tơ_hấp)_(3).jpg|Phương Huy|0
10Pho_ga_(noodle_soup_with_chicken),_Hanoi_(6945821707).jpg|David McKelvey|b2
6aBún_chả_Hàng_Mành.jpg|Larry|s2
b7Chả_cá_Lã_Vọng_Hà_Nội_tháng_2_năm_2018_(1).jpg|Phương Huy|s4
22Cà_phê_trứng.jpg|travel oriented|s2
abCơm_tấm_SG_(cơm_sườn)_ng27th9n2020_(1).jpg|Phương Huy|0
83Bowl_of_Hu_Tieu_in_Bui_Vien_Street.jpg|GiveMeMollusks|0
19Bánh_mì.jpg|Stu Spivack|s2
feBánh_đa_cua_Hải_Phòng_(27.2_(3).jpg|Phương Huy|s4
0dBanh_my_que.jpg|TieuThanh1990|s4
56Bún_bò_Huế_-_Huế_(2024)_01.jpg|Chainwit.|b4
97Com_Hen_at_Hue_Vietnam.JPG|Tonbi ko|s3|1200
0dBánh_bèo_chén.jpg|Nha Nghi La|b2|1280
05Lễ_hội_ẩm_thực_Cửa_Việt_th4n2023_đặc_sản_món_chè_Huế_(1).jpg|Phương Huy|s4
4eCao_lầu_Hội_An_(2024).jpg|Chainwit.|b4
d5Grilled_Lemongrass_Chicken_Bánh_Mì_with_Sate_Sauce,_Viet_Sub,_Vancouver,_BC.jpg|StoppedTime|0
41Bánh_bao_bánh_vạc_-_hoi_an_(2024).jpg|Chainwit.|b4
4eCơm_cháy_Ninh_Bình.JPG|Nguyễn Thanh Quang|s3
d7Mien_luon_Hang_Dieu.JPG|Rungbachduong|s3
82Nem_chua_Yen_Mac.jpg|Hoangvantoanajc|s3
7bBánh_phu_thê.jpg|Lucas Jans|s2|1071
63Nem_thính_Thanh_Hóa.JPG|Hungda|s3
66Món_ăn_Tết_2023_(bánh_canh_bột_mì_Đông_Hà_gọi_là_cháo_cá)_(1).jpg|Phương Huy|s4
52Nhà_mình_Lễ_30th4n2023_(bánh_ướt_Phương_Lang)_(4).jpg|Phương Huy|s4
0dBún_hến_Mai_Xá_năm_2018.jpg|Phương Huy|s4
30Thịt_trâu_gác_bếp_Lam_Sơn_Food.jpg|Cabokho|s4
a1Bánh_bèo,_Bánh_ít_trần,_Bánh_bột_lọc_trần.jpg|Alpha|s2
7cLẩu_cá_dầy_khoai_môn_tại_Đông_Hà,_Tết_năm_2019_(7).jpg|Phương Huy|s4
c0Mam_tom_chua_di_Can.jpg|Blemo25|s4|896
9fRau_sắng.jpg|Viethavvh|s3
aeLễ_hội_ẩm_thực_Cửa_Việt_th4n2023_đặc_sản_Gio_An,_cơm_lam_ống_tre_(2).jpg|Phương Huy|s4
d4Pomelos_am_Baum_Vietnam.JPG|Grossbildjaeger|s3
4cLive_seafood_for_sale_in_Phu_Quoc_night_market_Vietnam_4.jpg|FrogsLegs71|s3
40Hàu_nướng_phô_mai_năm_2016_với_e.Hy_(3).jpg|Phương Huy|s4
16Préparation_et_friture_de_bánh_cống_à_Cân_Thơ.jpg|Vietcuongdao|s4
c9Hu-Tieu-Kho-2008.jpg|Kham Tran|s3|1024
0dNem_chua_Lai_Vung.jpg|TUIBAJAVE|s4
faCá_lóc_nướng_trui.JPG|Memberofc1|s3
1eSản_xuất_kẹo_dừa_ở_cồn_Quy.jpg|Bùi Thụy Đào Nguyên|s3
e6Bánh_xèo_with_pork_sausage_and_shrimp_served_with_various_garnishes.jpg|Ser Amantio di Nicolao|s4
2aHu_Tieu_Nam_Vang.jpg|Dianne Flor Reyno|b2
97Khu_nghỉ_dưỡng_ở_Cái_Bè_(Đồ_ăn,_cá_tai_tượng_chiên_xù)_(1).jpg|Phương Huy|s4
80Trái_vú_sữa_còn_xanh.jpg|Bùi Thụy Đào Nguyên|s3
b5Bún_nước_lèo.jpg|SauceSupreme|b2
4cBánh_pía.JPG|Nguyễn Thanh Quang|s3
1eBanh_tet.jpg|viviandnguyen_|s2|1000
9aDừa_sáp_Cầu_Kè,_Trà_Vinh.jpg|Dongson.vmvn|s3|1024
14Cua_Cà_Mau_bán_trên_đường_NS,_ng30th7n2023_(3).jpg|Phương Huy|s4
f0Ba_khía_muối.jpg|Baoothersks|s4|1161
00Bun-Bo-Hue-from-Huong-Giang-2011.jpg|Kham Tran|b3
f8The_Museum_of_Dien_Bien_Phu_Victory_(front,_2022).jpg|Ioe2015|s4
64Tranh_Ông_Tơ_-_Bà_Nguyệt_dân_gian_Đông_Hồ.jpg|Làng tranh Đông Hồ|p|1062
b6Ba_Be_Lake_-_Puong_cave.JPG|Ba Be National Park|s3
--https://images.pexels.com/photos/37443359/pexels-photo-37443359.jpeg|Bảo Cá|px
`.trim().split("\n");
const VN_PHOTOS = {
  "halong": 1, "halong-s0": 191, "halong-s1": 0, "halong-s2": 1, "halong-s3": 2, "halong-s4": "192~Vịnh Hạ Long", "halong-s5": 3, "halong-s6": 193, "halong-f0": 297, "halong-f1": "298~Ảnh minh họa", "halong-f2": "299~Ảnh minh họa",
  "catba": 194, "catba-s0": 4, "catba-s1": 5, "catba-s2": 6, "catba-s3": 194, "catba-s4": 7, "catba-s5": 8, "catba-f2": "300~Ảnh minh họa", "catba-f3": "301~Ảnh minh họa",
  "coto": 196, "coto-s0": "195~Bãi đá Cầu Mỵ", "coto-s1": 196, "coto-s2": "197~Biển Cô Tô", "coto-s3": 9, "coto-s4": "195~Bãi đá Cầu Mỵ", "coto-s5": "197~Biển Cô Tô", "coto-f0": "302~Ảnh minh họa", "coto-f1": "298~Ảnh minh họa", "coto-f2": "303~Ảnh minh họa", "coto-f3": "304~Chuối ốc đậu",
  "samson": 10, "samson-s0": 10, "samson-s1": 11, "samson-s2": 12, "samson-s3": "198~Bãi biển Sầm Sơn", "samson-s4": 13, "samson-f0": "305~Ảnh minh họa", "samson-f2": "306~Ảnh minh họa", "samson-f3": "307~Ảnh minh họa",
  "cualo": 199, "cualo-s0": 14, "cualo-s1": "14~Bãi biển Cửa Lò", "cualo-s2": 199, "cualo-s3": 200, "cualo-s4": "199~Hòn Ngư", "cualo-f2": 308,
  "danang": 201, "danang-s0": 201, "danang-s1": 202, "danang-s2": 15, "danang-s3": 203, "danang-s4": 16, "danang-s5": 17, "danang-f0": 309, "danang-f1": 310, "danang-f2": 311,
  "lyson": 18, "lyson-s0": 204, "lyson-s1": "205~Đảo Lý Sơn", "lyson-s2": "206~Đảo Lý Sơn", "lyson-s3": "207~Đảo Lý Sơn", "lyson-s4": 18, "lyson-s5": "208~Đảo Lý Sơn", "lyson-f1": "312~Ảnh minh họa", "lyson-f3": "304~Ảnh minh họa",
  "quynhon": 19, "quynhon-s0": 19, "quynhon-s1": 20, "quynhon-s2": "209~Biển Quy Nhơn", "quynhon-s3": 21, "quynhon-s4": "210~Biển Nhơn Hải", "quynhon-s5": "209~Biển Quy Nhơn", "quynhon-s6": 22, "quynhon-f0": "313~Ảnh minh họa", "quynhon-f1": 314, "quynhon-f3": "305~Ảnh minh họa",
  "phuyen": 23, "phuyen-s0": 23, "phuyen-s1": 211, "phuyen-s2": 24, "phuyen-s3": 25, "phuyen-s4": 26, "phuyen-s5": "211~Bãi Xép", "phuyen-s6": 27, "phuyen-f0": "315~Ảnh minh họa", "phuyen-f2": "316~Ảnh minh họa", "phuyen-f3": "317~Ảnh minh họa",
  "nhatrang": 33, "nhatrang-s0": 28, "nhatrang-s1": 29, "nhatrang-s2": 30, "nhatrang-s3": 31, "nhatrang-s4": 32, "nhatrang-s5": 33, "nhatrang-s6": 34, "nhatrang-f0": "318~Ảnh minh họa", "nhatrang-f1": "314~Ảnh minh họa", "nhatrang-f2": "319~Ảnh minh họa",
  "phanrang": 35, "phanrang-s0": 35, "phanrang-s1": 36, "phanrang-s2": 37, "phanrang-s3": 38, "phanrang-s4": 39, "phanrang-s5": 40, "phanrang-s6": "212~Đồng cừu Ninh Thuận", "phanrang-f0": 319, "phanrang-f2": 320, "phanrang-f3": "313~Ảnh minh họa",
  "phanthiet": 42, "phanthiet-s0": 41, "phanthiet-s1": 42, "phanthiet-s2": 43, "phanthiet-s3": 44, "phanthiet-s4": 45, "phanthiet-s5": 46, "phanthiet-f1": "321~Ảnh minh họa", "phanthiet-f2": "322~Ảnh minh họa",
  "phuquy": 213, "phuquy-s0": "213~Đảo Phú Quý", "phuquy-s1": "213~Đảo Phú Quý", "phuquy-s2": "213~Đảo Phú Quý", "phuquy-s3": "213~Đảo Phú Quý", "phuquy-s4": 213, "phuquy-s5": "213~Đảo Phú Quý", "phuquy-f3": "323~Ảnh minh họa",
  "vungtau": 215, "vungtau-s0": 47, "vungtau-s1": 48, "vungtau-s2": 49, "vungtau-s3": 50, "vungtau-s4": 51, "vungtau-s5": 214, "vungtau-s6": 215, "vungtau-f0": 324, "vungtau-f3": "300~Ảnh minh họa",
  "condao": 54, "condao-s0": "216~Biển Côn Đảo", "condao-s1": 52, "condao-s2": 53, "condao-s3": 54, "condao-s4": 55, "condao-s5": "54~Hòn Bảy Cạnh", "condao-f1": 325,
  "phuquoc": 57, "phuquoc-s0": 56, "phuquoc-s1": 57, "phuquoc-s2": 217, "phuquoc-s3": 58, "phuquoc-s4": 59, "phuquoc-s5": 60, "phuquoc-s6": 61, "phuquoc-f0": 306, "phuquoc-f2": "326~Ảnh minh họa", "phuquoc-f3": "327~Ảnh minh họa",
  "namdu": 218, "namdu-s0": "218~Cầu cảng Nam Du", "namdu-s1": 219, "namdu-s2": "220~Quần đảo Nam Du", "namdu-s3": "221~Quần đảo Nam Du", "namdu-s4": "222~Quần đảo Nam Du", "namdu-f0": "326~Ảnh minh họa", "namdu-f2": "328~Ảnh minh họa", "namdu-f3": 329,
  "sapa": 62, "sapa-s0": 62, "sapa-s1": 63, "sapa-s2": 64, "sapa-s3": 223, "sapa-s4": 65, "sapa-s5": 66, "sapa-s6": 224, "sapa-f0": 330, "sapa-f2": "331~Ảnh minh họa", "sapa-f3": "332~Ảnh minh họa",
  "hagiang": 225, "hagiang-s0": 67, "hagiang-s1": 68, "hagiang-s2": 225, "hagiang-s3": 69, "hagiang-s4": 70, "hagiang-s5": 226, "hagiang-s6": 71, "hagiang-f1": "333~Ảnh minh họa",
  "mocchau": 227, "mocchau-s0": 227, "mocchau-s1": 228, "mocchau-s2": "227~Đồi chè Mộc Châu", "mocchau-s3": 72, "mocchau-s4": 73, "mocchau-s5": 229, "mocchau-f1": "334~Ảnh minh họa",
  "mucangchai": 230, "mucangchai-s0": "230~Ruộng bậc thang Mù Cang Chải", "mucangchai-s1": 74, "mucangchai-s2": 231, "mucangchai-s3": 74, "mucangchai-s4": 232, "mucangchai-s5": "233~Ruộng bậc thang Khau Phạ", "mucangchai-f0": "335~Ảnh minh họa", "mucangchai-f2": "336~Ảnh minh họa",
  "taxua": 76, "taxua-s0": 75, "taxua-s1": "76~Biển mây Tà Xùa", "taxua-s2": "234~Biển mây Tà Xùa", "taxua-s3": "76~Núi non Tà Xùa", "taxua-s4": "75~Sống lưng khủng long", "taxua-f0": 337, "taxua-f1": "336~Ảnh minh họa", "taxua-f3": "331~Ảnh minh họa",
  "caobang": 77, "caobang-s0": 77, "caobang-s1": 78, "caobang-s2": 79, "caobang-s3": "80~Núi Mắt Thần", "caobang-s4": 80, "caobang-s5": "77~Thác Bản Giốc", "caobang-f0": "338~Ảnh minh họa", "caobang-f1": "339~Ảnh minh họa", "caobang-f3": "340~Ảnh minh họa",
  "tamdao": 235, "tamdao-s0": "235~Thị trấn Tam Đảo", "tamdao-s1": "81~Thác Bạc, Tây Thiên", "tamdao-s2": "236~Thị trấn Tam Đảo", "tamdao-s3": "237~Dãy Tam Đảo", "tamdao-s4": "238~Khu du lịch Tam Đảo", "tamdao-f0": "341~Ảnh minh họa", "tamdao-f2": 331,
  "maichau": 82, "maichau-s0": 82, "maichau-s1": "82~Bản Lác", "maichau-s2": "82~Bản Lác", "maichau-s3": "239~Nhà sàn Mai Châu", "maichau-s4": 240, "maichau-s5": 241, "maichau-f0": "342~Ảnh minh họa", "maichau-f1": 331, "maichau-f2": 343, "maichau-f3": "334~Ảnh minh họa",
  "dienbien": 84, "dienbien-s0": 83, "dienbien-s1": 404, "dienbien-s2": 242, "dienbien-s3": 243, "dienbien-s4": 84, "dienbien-s5": "84~Đèo Pha Đin", "dienbien-f0": "335~Ảnh minh họa", "dienbien-f1": 334, "dienbien-f2": "336~Ảnh minh họa",
  "dalat": 87, "dalat-s0": 85, "dalat-s1": 407, "dalat-s2": 86, "dalat-s3": 87, "dalat-s4": 88, "dalat-s5": 89, "dalat-s6": 90, "dalat-f0": "344~Ảnh minh họa", "dalat-f1": "345~Ảnh minh họa", "dalat-f2": "319~Ảnh minh họa", "dalat-f3": "346~Ảnh minh họa",
  "mangden": 91, "mangden-s0": 91, "mangden-s1": "91~Hồ Đắk Ke", "mangden-s2": 245, "mangden-s3": "91~Hồ Đắk Ke", "mangden-s4": "246~Làng Kon Pring, Măng Đen", "mangden-s5": 92, "mangden-f0": "342~Ảnh minh họa", "mangden-f2": 347, "mangden-f3": "348~Ảnh minh họa",
  "buonmathuot": 93, "buonmathuot-s0": 93, "buonmathuot-s1": "97~Bảo tàng Đắk Lắk", "buonmathuot-s2": 94, "buonmathuot-s3": 95, "buonmathuot-s4": 96, "buonmathuot-s5": 97, "buonmathuot-f0": 349, "buonmathuot-f1": "350~Ảnh minh họa", "buonmathuot-f2": "342~Ảnh minh họa", "buonmathuot-f3": "351~Ảnh minh họa",
  "pleiku": 98, "pleiku-s0": 98, "pleiku-s1": "98~Biển Hồ", "pleiku-s2": 99, "pleiku-s3": "98~Biển Hồ", "pleiku-s4": "98~Biển Hồ", "pleiku-s5": 247, "pleiku-f0": 352, "pleiku-f3": "342~Ảnh minh họa",
  "daknong": 250, "daknong-s0": "248~Cao nguyên M'Nông", "daknong-s1": "249~Thác Gia Vĩ", "daknong-s2": "248~Cao nguyên M'Nông", "daknong-s3": "250~Thác Lưu Ly", "daknong-f0": "353~Ảnh minh họa", "daknong-f1": 342,
  "tayninh": 251, "tayninh-s0": 251, "tayninh-s1": 100, "tayninh-s2": 252, "tayninh-s3": 101, "tayninh-s4": 102, "tayninh-f1": "321~Ảnh minh họa", "tayninh-f3": 354,
  "hanoi": 108, "hanoi-s0": 103, "hanoi-s1": "104~Tượng hổ ở đình trong phố cổ", "hanoi-s2": 105, "hanoi-s3": 106, "hanoi-s4": 253, "hanoi-s5": 107, "hanoi-s6": 108, "hanoi-s7": 109, "hanoi-f0": 355, "hanoi-f1": 356, "hanoi-f2": 357, "hanoi-f3": 358,
  "hcm": 110, "hcm-s0": 254, "hcm-s1": 110, "hcm-s2": 255, "hcm-s3": 111, "hcm-s4": 112, "hcm-s5": 113, "hcm-s6": 256, "hcm-s7": 114, "hcm-f0": 359, "hcm-f1": 360, "hcm-f2": 361, "hcm-f3": "304~Chuối ốc đậu",
  "haiphong": 116, "haiphong-s0": 115, "haiphong-s1": "115~Nhà hát thành phố", "haiphong-s2": "257~Chợ Sắt", "haiphong-s3": 116, "haiphong-s4": "115~Nhà hát thành phố", "haiphong-s5": 117, "haiphong-f0": 362, "haiphong-f1": "363~Ảnh minh họa", "haiphong-f2": "301~Ảnh minh họa",
  "hue": 258, "hue-s0": 258, "hue-s1": 118, "hue-s2": 119, "hue-s3": 120, "hue-s4": 259, "hue-s5": "121~Nhà hàng nổi trên sông Hương", "hue-s6": 122, "hue-s7": 123, "hue-f0": 364, "hue-f1": 365, "hue-f2": 366, "hue-f3": "367~Ảnh minh họa",
  "hoian": 124, "hoian-s0": 124, "hoian-s1": 125, "hoian-s2": 126, "hoian-s3": 260, "hoian-s4": 261, "hoian-s5": "125~Phố cổ Hội An", "hoian-s6": 262, "hoian-f0": 368, "hoian-f1": "369~Ảnh minh họa", "hoian-f2": 317, "hoian-f3": 370,
  "ninhbinh": 128, "ninhbinh-s0": 127, "ninhbinh-s1": 128, "ninhbinh-s2": 129, "ninhbinh-s3": 130, "ninhbinh-s4": 131, "ninhbinh-s5": 263, "ninhbinh-s6": 132, "ninhbinh-f0": 371, "ninhbinh-f2": 372, "ninhbinh-f3": 373,
  "bacninh": 135, "bacninh-s0": 133, "bacninh-s1": 134, "bacninh-s2": 135, "bacninh-s3": "264~Tượng chùa Phật Tích (bản phục chế)", "bacninh-s4": 405, "bacninh-s5": "265~Hát quan họ", "bacninh-f0": 374, "bacninh-f1": "375~Ảnh minh họa",
  "phutho": 136, "phutho-s0": 136, "phutho-s1": "136~Đền Hùng", "phutho-s2": 137, "phutho-s3": "137~Vườn quốc gia Xuân Sơn", "phutho-s4": 266,
  "quangtri": 138, "quangtri-s0": 138, "quangtri-s1": 139, "quangtri-s2": 140, "quangtri-s3": 267, "quangtri-s4": "268~Biển Cửa Việt", "quangtri-s5": 141, "quangtri-f0": "376~Ảnh minh họa", "quangtri-f1": 377, "quangtri-f2": 378, "quangtri-f3": "379~Ảnh minh họa",
  "phongnha": 143, "phongnha-s0": 142, "phongnha-s1": 143, "phongnha-s2": "142~Động Phong Nha", "phongnha-s3": "142~Động Phong Nha", "phongnha-s4": "143~Động Thiên Đường", "phongnha-s5": "269~Rau muống biển ở Nhật Lệ", "phongnha-s6": "269~Biển Nhật Lệ", "phongnha-f0": "376~Ảnh minh họa", "phongnha-f1": 380, "phongnha-f2": "381~Ảnh minh họa",
  "babe": 270, "babe-s0": 144, "babe-s1": 406, "babe-s2": "270~Hồ Ba Bể", "babe-s3": 145, "babe-s4": 271, "babe-s5": 272, "babe-f0": "334~Ảnh minh họa", "babe-f1": 382, "babe-f3": "343~Ảnh minh họa",
  "cucphuong": 276, "cucphuong-s0": 273, "cucphuong-s1": 146, "cucphuong-s2": 274, "cucphuong-s3": 275, "cucphuong-s4": "276~Rừng Cúc Phương", "cucphuong-f0": "342~Ảnh minh họa", "cucphuong-f3": 383,
  "cattien": 277, "cattien-s0": 277, "cattien-s1": "278~Vượn má vàng ở Cát Tiên", "cattien-s2": "279~Rừng Cát Tiên", "cattien-s3": "280~Chim ở Cát Tiên", "cattien-s4": "281~Vườn quốc gia Cát Tiên", "cattien-s5": 282, "cattien-f0": "353~Ảnh minh họa", "cattien-f1": "384~Ảnh minh họa", "cattien-f3": "385~Ảnh minh họa",
  "bachma": 147, "bachma-s0": "147~Biển Lăng Cô", "bachma-s1": "147~Biển Lăng Cô", "bachma-s2": "147~Biển Lăng Cô", "bachma-s3": 147, "bachma-s4": "147~Biển Lăng Cô", "bachma-f0": "386~Ảnh minh họa", "bachma-f1": "387~Ảnh minh họa", "bachma-f2": 321,
  "cantho": 148, "cantho-s0": 148, "cantho-s1": 149, "cantho-s2": 150, "cantho-s3": 151, "cantho-s4": 283, "cantho-s5": 152, "cantho-f1": 388, "cantho-f3": "318~Ảnh minh họa",
  "angiang": 153, "angiang-s0": 153, "angiang-s1": 154, "angiang-s2": 155, "angiang-s3": 156, "angiang-s4": 284, "angiang-s5": 157, "angiang-f0": "311~Ảnh minh họa",
  "dongthap": 285, "dongthap-s0": 158, "dongthap-s1": 159, "dongthap-s2": 160, "dongthap-s3": 161, "dongthap-s4": 285, "dongthap-s5": 162, "dongthap-f0": "389~Ảnh minh họa", "dongthap-f1": 390, "dongthap-f2": "391~Ảnh minh họa",
  "bentre": 163, "bentre-s0": 163, "bentre-s1": "286~Dừa Bến Tre", "bentre-s2": 287, "bentre-s3": 164, "bentre-s4": "164~Cồn Quy", "bentre-s5": 165, "bentre-f0": 392, "bentre-f2": "393~Ảnh minh họa",
  "tiengiang": 166, "tiengiang-s0": 166, "tiengiang-s1": 167, "tiengiang-s2": 168, "tiengiang-s3": 288, "tiengiang-s4": 289, "tiengiang-f0": "394~Ảnh minh họa", "tiengiang-f1": 395, "tiengiang-f3": 396,
  "soctrang": 170, "soctrang-s0": 169, "soctrang-s1": 170, "soctrang-s2": 171, "soctrang-s3": 172, "soctrang-s4": 173, "soctrang-f0": 397, "soctrang-f1": 398, "soctrang-f3": "388~Ảnh minh họa",
  "travinh": 174, "travinh-s0": 174, "travinh-s1": 175, "travinh-s2": 176, "travinh-s3": "290~Kênh Trà Vinh", "travinh-s4": 177, "travinh-s5": 178, "travinh-f0": 397, "travinh-f1": "399~Ảnh minh họa", "travinh-f3": 400,
  "camau": 179, "camau-s0": 179, "camau-s1": "291~Cây chuối ở rừng U Minh Hạ", "camau-s2": 180, "camau-s3": "292~Rừng đước Cà Mau", "camau-s4": 293, "camau-s5": "294~Sông nước Cà Mau", "camau-f0": 401, "camau-f1": 402,
  "baclieu": 295, "baclieu-s0": 181, "baclieu-s1": 295, "baclieu-s2": 182, "baclieu-s3": 183, "baclieu-s4": 184, "baclieu-s5": 185, "baclieu-f0": "403~Ảnh minh họa", "baclieu-f2": 402,
  "hatien": 187, "hatien-s0": 186, "hatien-s1": 187, "hatien-s2": 188, "hatien-s3": 189, "hatien-s4": 296, "hatien-s5": 190, "hatien-f2": "327~Ảnh minh họa", "hatien-f3": "321~Ảnh minh họa",
};
/* Trang có ảnh đúng nơi đó, do chủ dự án tìm. Ảnh có bản quyền nên chỉ dẫn link, không chép và không nhúng. Khóa → địa chỉ trang. */
const VN_PHOTO_LINKS = {
  "halong-s4": "https://vi.wikipedia.org/wiki/N%C3%BAi_B%C3%A0i_Th%C6%A1",
  "coto-s0": "https://ecotour.com.vn/hai-dang-co-to",
  "coto-s2": "https://luhanhvietnam.com.vn/du-lich/ve-dep-hoang-so-cua-bai-tam-van-chay-co-to.html",
  "coto-s4": "https://vnexpress.net/cam-nang-du-lich-co-to-4478268.html",
  "coto-s5": "https://hitour.vn/tin-tuc-du-lich-co-to/diem-den-co-to/con-duong-tinh-yeu-co-to",
  "samson-s3": "https://ticotravel.com.vn/chua-co-tien-thanh-hoa/",
  "cualo-s1": "https://vinpearl.com/vi/dao-lan-chau-cua-lo-kham-pha-hon-ngoc-xanh-cua-nghe-an",
  "cualo-s4": "https://commons.wikimedia.org/wiki/File:%C4%90%E1%BB%93i_ch%C3%A8_Thanh_Ch%C6%B0%C6%A1ng.jpg",
  "lyson-s1": "https://www.gettyimages.com/detail/photo/to-vo-gate-the-stone-gate-arch-on-ly-son-island-royalty-free-image/2226355772",
  "lyson-s2": "https://www.gettyimages.com/detail/photo/hang-cau-ly-son-island-scenic-coastal-panorama-royalty-free-image/2300281773",
  "lyson-s3": "https://www.gettyimages.com/detail/photo/chua-hang-beach-coastline-on-ly-son-island-vietnam-royalty-free-image/2300283972",
  "lyson-s5": "https://www.gettyimages.com/detail/photo/vietnam-national-flag-tower-on-ly-son-island-royalty-free-image/1690845257",
  "quynhon-s2": "https://vi.wikipedia.org/wiki/Gh%E1%BB%81nh_R%C3%A1ng_Ti%C3%AAn_Sa",
  "quynhon-s4": "https://saigonstartravel.com/tour-hon-kho-1-ngay",
  "quynhon-s5": "https://www.gettyimages.com/detail/photo/xep-beach-near-quy-nhon-city-vietnam-royalty-free-image/608592874",
  "phuyen-s5": "https://www.gettyimages.com/detail/photo/aerial-view-of-hon-yen-island-phu-yen-province-royalty-free-image/2153405987",
  "phanrang-s6": "https://vinpearl.com/vi/dong-cuu-an-hoa-ninh-thuan-khanh-hoa",
  "phuquy-s0": "https://www.gettyimages.com/detail/photo/phu-quy-island-lighthouse-one-of-the-largest-royalty-free-image/1488128202",
  "phuquy-s1": "https://www.gettyimages.com/detail/photo/doc-phuot-coastal-road-overlooking-hon-tranh-island-royalty-free-image/2285253358",
  "phuquy-s2": "https://vinpearl.com/vi/bai-nho-phu-quy",
  "phuquy-s5": "https://datviettour.com.vn/tour-du-lich-dao-phu-quy-2n2d-2390",
  "condao-s0": "https://www.gettyimages.com/detail/photo/beautiful-dam-trau-beach-in-con-dao-island-vietnam-royalty-free-image/1492045619",
  "condao-s5": "https://huengaynay.vn/dich-vu-du-lich/kham-pha-mui-ca-map-con-dao-voi-nhung-ve-dep-hung-vi-119280.html",
  "namdu-s0": "https://vi.wikipedia.org/wiki/Qu%E1%BA%A7n_%C4%91%E1%BA%A3o_Nam_Du",
  "namdu-s2": "https://www.traveloka.com/vi-vn/explore/destination/choi-gi-o-nam-du-hon-mau/58917",
  "namdu-s3": "https://zoomtravel.vn/hai-bo-dap.html",
  "namdu-s4": "https://sunworld.vn/vi/hon-thom/cam-nang-du-lich/hai-dang-nam-du-diem-ngam-tron-ve-dep-bien-dao-tu-dinh-hon-lon-35439",
  "mocchau-s2": "https://www.bachhoaxanh.com/kinh-nghiem-hay/trai-nghiem-du-lich-rung-thong-ban-ang-chi-tiet-nhat-1567994",
  "mucangchai-s0": "https://mia.vn/cam-nang-du-lich/doi-mam-xoi-la-pan-tan-diem-check-in-hot-nhat-yen-bai-4132",
  "mucangchai-s5": "https://www.traveloka.com/vi-vn/explore/destination/gns-doi-mong-ngua/284586",
  "taxua-s1": "https://laodong.vn/du-lich/diem-den/doc-dao-cay-co-don-thu-hut-gioi-tre-o-thien-duong-may-ta-xua-930479.html",
  "taxua-s2": "https://zoomtravel.vn/mom-ca-heo-ta-xua.html",
  "caobang-s5": "https://www.gettyimages.com/detail/photo/khuoi-ky-rock-village-in-cao-bang-royalty-free-image/1252690997",
  "tamdao-s0": "https://mia.vn/cam-nang-du-lich/nha-tho-da-tam-dao-vinh-phuc-13324",
  "tamdao-s2": "https://www.greensm.com/vn-vi/news/cong-troi-tam-dao",
  "tamdao-s3": "https://justfly.vn/attractions/vietnam/vinh-phuc/thap-truyen-hinh-tam-dao",
  "maichau-s1": "https://maichautourist.com/post/hang-chieu-mai-chau",
  "maichau-s3": "https://dantocphattrien.vietnamnet.vn/ban-pom-coong-noi-trai-nghiem-day-thi-vi-27028.html",
  "dienbien-s5": "https://www.vietravel.com/vn/am-thuc-kham-pha/du-lich-ho-pa-khoang-dien-bien-v16833.aspx",
  "mangden-s1": "https://www.gettyimages.com/detail/news-photo/pa-sy-waterfall-tourist-area-kontum-vietnam-news-photo/2254032090",
  "mangden-s4": "https://www.gettyimages.com/detail/photo/an-asphalt-road-passes-through-a-pine-forest-in-royalty-free-image/1440960112",
  "buonmathuot-s1": "https://www.klook.com/vi/activity/31605-world-coffee-museum-ticket-central-highland/",
  "pleiku-s1": "https://www.gettyimages.com/detail/photo/panoramic-view-of-chu-dang-ya-volcano-with-royalty-free-image/2247632665",
  "pleiku-s3": "https://thanhnien.vn/con-duong-thong-tram-tuoi-dep-nhu-tranh-ve-o-gia-lai-1851521573.htm",
  "pleiku-s4": "https://www.greensm.com/vn-vi/news/bien-ho-che-gia-lai",
  "daknong-s0": "https://www.gettyimages.com/detail/photo/sunset-ta-dung-hydroelectric-lake-seen-from-above-royalty-free-image/1429303901",
  "daknong-s1": "https://dantocphattrien.vietnamnet.vn/chuyen-ve-dong-thac-lieng-nung-8896.html",
  "daknong-s2": "https://laodong.vn/du-lich/kham-pha/he-thong-hang-dong-nui-lua-krong-no--dak-nong-xac-lap-ky-luc-moi-1126904.html",
  "daknong-s3": "https://laodong.vn/van-hoa-giai-tri/ly-ky-su-tich-thac-nuoc-dak-glun-o-dak-nong-1140719.ldo",
  "haiphong-s1": "https://laodong.vn/photo/dai-trung-tam-tphai-phong-khoac-ao-moi-don-van-du-khach-den-check-in-1300653.ldo",
  "haiphong-s2": "https://gody.vn/bai-viet/cho-cat-bi-thien-duong-am-thuc-cua-hai-phong-9546",
  "haiphong-s4": "https://www.gettyimages.com/detail/photo/hai-phong-museum-outdoor-at-hai-phong-city-vietnam-royalty-free-image/1596571623",
  "hoian-s5": "https://www.gettyimages.com/detail/photo/vietnam-hoi-an-tra-que-vegetable-village-a-farmer-royalty-free-image/2305507285",
  "bacninh-s3": "https://vi.wikipedia.org/wiki/Ph%E1%BA%ADt_T%C3%ADch",
  "bacninh-s5": "https://vinpearl.com/vi/lang-diem-bac-ninh",
  "phutho-s1": "https://maichauhideaway.com/trai-nghiem-tips/bao-tang-hung-vuong",
  "phutho-s3": "https://www.gettyimages.com/detail/photo/panoramic-long-coc-tea-hill-phu-tho-province-royalty-free-image/1292703305",
  "quangtri-s4": "https://vi.wikipedia.org/wiki/B%C3%A3i_bi%E1%BB%83n_C%E1%BB%ADa_T%C3%B9ng",
  "phongnha-s2": "https://kavotravel.com/tour/tour-dong-thien-duong-song-chay-hang-toi-1-ngay-don-tra-tai-quang-binh/",
  "phongnha-s3": "https://www.gettyimages.com/detail/photo/nuoc-mooc-spring-mooc-stream-phong-nha-ke-bang-royalty-free-image/1002590000",
  "phongnha-s4": "https://www.gettyimages.com/detail/photo/en-cave-quang-binh-vietnam-royalty-free-image/496958686",
  "babe-s2": "https://pystravel.vn/tin/16828-ao-tien-ho-ba-be.html",
  "cucphuong-s4": "https://umoveadventure.com/vi/trekking-chinh-phuc-dinh-may-bac-jungle-camp.html",
  "cattien-s1": "https://cattiennationalpark.com.vn/bao-ton-linh-truong-dao-tien-vqg-cat-tien/",
  "cattien-s2": "https://danviet.vn/cay-tung-co-thu-khong-lo-hon-400-nam-tuoi-20-nguoi-moi-om-het-vong-than-la-than-lan-sam-viet-nam-20250127230620406-d1208015.html",
  "cattien-s3": "https://tuoitre.vn/nld/mua-he-vao-vuon-quoc-gia-nam-cat-tien-ngam-thu-dem-xem-buom-196240528113539457.htm",
  "cattien-s4": "https://namthientravel.com.vn/kham-pha-thac-troi-nam-cat-tien/",
  "bachma-s0": "https://vinpearl.com/vi/tham-quan-vong-hai-dai-bach-ma-noi-dinh-nui-hung-vi-xu-hue",
  "bachma-s1": "https://vinpearl.com/vi/kham-pha-thac-do-quyen-me-tit-canh-dep-noi-ha-gioi-co-1-0-2-xu-hue",
  "bachma-s2": "https://www.gettyimages.com/detail/photo/ngu-ho-in-bach-ma-national-park-royalty-free-image/990135118",
  "bachma-s4": "https://www.gettyimages.com/detail/photo/truc-lam-bach-ma-zen-monastery-hue-vietnam-royalty-free-image/512556612",
  "bentre-s1": "https://nucuoimekong.com/vuon-trai-cay-cai-mon",
  "bentre-s4": "https://sanchimvamho.vn/tour-mien-tay/",
  "travinh-s3": "https://tuoitre.vn/dulichtphcm/con-chim-tu-mien-dat-thuan-thien-den-thuong-hieu-du-lich-cong-dong-vuon-tam-khu-vuc-10799150.htm",
  "camau-s3": "https://dulichviet.com.vn/tin-tuc/kham-pha-rung-duoc-nam-can-khu-rung-ngap-man-lon-nhat-cua-ca-mau",
  "camau-s5": "https://www.gettyimages.com/detail/photo/dawn-on-thi-tuong-lagoon-ca-mau-province-royalty-free-image/2109252614",
};
