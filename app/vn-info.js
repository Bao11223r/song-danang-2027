/* Mô tả, giá và mẹo cho từng nơi, điểm chơi, món ăn. Chỉ tải khi cần (vn-load.js).
   @nơi | giới thiệu | đi lại tại chỗ | quà mang về | lưu ý
   s | loại | giá | nên đi lúc nào | mô tả        (đúng thứ tự điểm chơi trong vn-data.js)
   f | giá | mô tả                                 (đúng thứ tự món ăn trong vn-data.js)
   loại: bien, nui, thac, ho, hang, rung, ditich, tamlinh, baotang, lang, pho, cho, vuichoi, checkin
   giá: free · ? (có phí, chưa rõ) · 20-40 (nghìn đồng, ước tính) · 70 https://nguồn (đã tra) */
const VN_INFO_ROWS = `
@halong|Thành phố bên vịnh di sản với hàng nghìn đảo đá vôi. Ngoài đi tàu còn có bãi tắm, khu vui chơi và bảo tàng ngay trong thành phố.|Trong phố đi taxi hoặc xe máy. Ra vịnh phải mua vé và lên tàu ở cảng, không tự đi được.|Chả mực giã tay, mực khô, ruốc hàu, sá sùng khô|Mùa bão khoảng tháng 6–9, tàu có thể bị cấm ra vịnh vào phút chót nên hỏi trước khi đi. Mùa đông biển lạnh, hay có sương.
s|vuichoi|460-510 https://sunparadiseland.com/SunParadiseLandQuangNinh/tin-tuc/gia-ve-tham-quan-vinh-ha-long-moi-nhat-va-thong-tin-chi-tiet-31043|Ngày lặng gió, tháng 3–5 và 9–11|Đi tàu giữa các đảo đá vôi, ghé hang, chèo kayak hoặc tắm biển tùy tuyến. Giá gồm vé vịnh, phí cảng và tàu ghép tuyến 1, 2; ngủ đêm trên tàu đắt hơn nhiều.
s|hang|250 https://sunparadiseland.com/SunParadiseLandQuangNinh/tin-tuc/gia-ve-tham-quan-vinh-ha-long-moi-nhat-va-thong-tin-chi-tiet-31043|Sáng sớm, trước khi tàu đoàn tới|Hang lớn trên đảo Bồ Hòn, vào trong có nhiều ngăn rộng và nhũ đá trên trần. Giá là vé tuyến vịnh có cả Ti Tốp, chưa gồm tiền tàu.
s|bien|250 https://sunparadiseland.com/SunParadiseLandQuangNinh/tin-tuc/gia-ve-tham-quan-vinh-ha-long-moi-nhat-va-thong-tin-chi-tiet-31043|Sáng hoặc chiều mát|Đảo nhỏ có bãi cát cong và lối bậc thang lên đỉnh nhìn toàn cảnh vịnh. Thường đi chung tuyến và chung vé với hang Sửng Sốt, tiền tàu tính riêng.
s|baotang|40 https://baovanhoa.vn/quang-ninh-mien-phi-tham-quan-5-diem-di-san-vao-ngay-23-va-24-11-tu-nam-2027.html|Ngày mưa hoặc trưa nắng|Tòa nhà ốp kính đen bên bờ vịnh, trưng bày về biển, lịch sử Quảng Ninh và nghề khai thác than.
s|nui|free|Sáng sớm hoặc gần hoàng hôn|Núi đá ngay trung tâm Hòn Gai, nhìn được cầu Bãi Cháy và vịnh. Đường lên dốc và có lúc bị đóng, nên hỏi người dân trước.
s|bien|free|Chiều mát, tháng 5–9|Bãi cát nhân tạo dài bên vịnh, hợp đi dạo và tắm biển cùng trẻ nhỏ. Xung quanh nhiều khách sạn và quán ăn.
s|tamlinh|free https://thesaigontimes.vn/saigontimes/mien-phi-tham-quan-di-tich-yen-tu-lam-kinh-thanh-nha-ho/|Mùa xuân, sáng sớm|Dãy núi gắn với vua Trần Nhân Tông và thiền phái Trúc Lâm, có chùa Đồng trên đỉnh. Miễn phí vé tham quan từ 2026 đến hết 2028, cáp treo tính tiền riêng.
f|50-120|Mực tươi giã tay rồi chiên vàng, dai và thơm, thường ăn với xôi trắng hoặc bánh cuốn.
f|150-500|Loài giun biển sống trong cát, tươi thì xào hoặc nướng, khô thì rang giòn hay nấu nước dùng. Hàng khô rất đắt nên hỏi giá kỹ.
f|40-70|Bún nước ngọt thanh với bề bề bóc vỏ, chả mực và rau sống.
f|100-250|Loài nhuyễn thể vỏ dày giống con ngao, hấp hoặc nướng, tiết đỏ hay được pha rượu.
@catba|Đảo lớn của Hải Phòng, vừa có vịnh Lan Hạ nhiều bãi cát nhỏ vừa có rừng quốc gia. Yên hơn Hạ Long, đi được cả biển lẫn rừng.|Thuê xe máy chạy quanh đảo, ra vịnh thì đi tàu từ các bến trên đảo.|Nước mắm Cát Hải, mật ong rừng, mực khô|Mùa bão tháng 6–9 phà và tàu có thể ngừng chạy. Cuối tuần hè rất đông, nên đặt phòng sớm.
s|vuichoi|300-900|Tháng 4–6 và 9–10, ngày lặng gió|Vịnh kín với hàng trăm đảo đá và bãi cát nhỏ, hợp chèo kayak và tắm. Giá ước tính cho tour tàu ghép trong ngày.
s|rung|50-100|Buổi sáng, mùa khô|Rừng trên núi đá vôi, nơi sống của voọc Cát Bà rất hiếm. Có đường leo lên đỉnh Ngự Lâm ngắm rừng.
s|ditich|40-80|Chiều muộn|Trận địa pháo cũ trên đồi, còn hầm hào và súng lớn. Đứng đây nhìn được thị trấn và vịnh.
s|bien|free|Sáng sớm hoặc chiều|Cụm bãi tắm nhỏ gần thị trấn, nối nhau bằng lối đi men vách đá. Nước êm, hè khá đông.
s|lang|100-300|Sáng sớm|Làng bè lâu đời với nhà nổi và lồng nuôi cá. Thuê đò nhỏ đi vòng xem đời sống trên nước.
s|bien|100-300|Ngày lặng gió|Đảo nhỏ có bãi tắm và đàn khỉ sống tự nhiên. Giữ chặt túi và đồ ăn vì khỉ hay giật. Giá ước tính gồm đi tàu.
f|40-70|Bún nước trong với tôm tươi, chả lá lốt và rau, hay ăn sáng.
f|150-400|Loài ốc vòi dài, thịt giòn ngọt, hấp hoặc ăn gỏi, thường tính tiền theo cân.
f|200-500|Chọn cá, tôm, mực nuôi ngay trên bè rồi nhờ chế biến. Hỏi giá theo cân trước khi gọi.
f|40-80|Nem vuông to, nhân thịt cua bể và miến, chiên giòn và chấm nước mắm chua ngọt.
@coto|Đảo nhỏ ở phía đông bắc, nước trong và bãi cát vắng hơn đất liền. Hợp đi 2–3 ngày, chạy xe quanh đảo là hết.|Thuê xe máy hoặc xe điện trên đảo. Tàu cao tốc đi từ cảng ở Vân Đồn.|Mực khô, cá khô, nước mắm Cô Tô|Tàu nghỉ khi biển động, nhất là mùa bão tháng 6–9, nên chừa một ngày dự phòng. Mang sẵn tiền mặt.
s|checkin|0-30|Bình minh hoặc hoàng hôn|Ngọn hải đăng trên đồi, leo lên nhìn được gần hết đảo và các bãi cát.
s|bien|free|Sáng sớm|Bãi dài, cát mịn, sóng êm nên hợp cho trẻ nhỏ. Có chỗ cắm trại và chèo kayak.
s|bien|free|Chiều|Bãi cát trắng có sóng mạnh hơn Hồng Vàn, xung quanh còn hoang sơ.
s|bien|free|Sáng sớm, lúc nước rút|Dải đá nhiều tầng bị sóng bào mòn, màu sắc đổi theo nắng. Đá trơn nên đi giày có độ bám.
s|bien|100-250|Ngày lặng gió|Đảo gần như không có người ở, cát trắng và nước trong. Giá ước tính cho thuyền khứ hồi từ đảo lớn.
s|checkin|free|Chiều mát|Lối lát đá dưới hàng thông sát biển, gần thị trấn, đi bộ hoặc đạp xe nhẹ nhàng.
f|150-350|Mực phơi một ngày nắng, nướng than rồi xé chấm tương ớt, thịt còn mềm và ngọt.
f|150-500|Giun biển đào ở bãi cát, xào với su hào hoặc rang khô nhắm bia, vị ngọt đậm.
f|30-60|Nhím biển nướng mỡ hành hoặc nấu cháo, phần trứng béo và thơm. Giá tính cho mỗi con.
f|80-200|Ốc đá, ốc đĩa bắt quanh đảo, luộc sả hoặc nướng, chấm nước mắm gừng.
@samson|Bãi tắm đông vui lâu đời của xứ Thanh, hợp đi gia đình và đi đoàn. Có núi Trường Lệ cạnh biển với đền chùa và truyền thuyết.|Đi bộ ven biển, xe điện hoặc xích lô. Ra thành phố Thanh Hóa bằng taxi, xe buýt.|Nem chua, mắm tôm, bánh gai Tứ Trụ|Tháng 6–7 và cuối tuần rất đông, nên hỏi giá trước khi ăn và đi xe. Mùa đông biển lạnh, nhiều quán nghỉ.
s|bien|free|Sáng sớm, tháng 5–8|Bãi cát dài, thoải, sóng vừa phải. Sáng sớm có thuyền về bến bán hải sản.
s|checkin|free|Chiều mát|Ba khối đá xếp cạnh nhau trên núi Trường Lệ, gắn với truyện đôi vợ chồng hóa chim.
s|tamlinh|free|Sáng|Đền trên mỏm đá sát biển thờ vị thần một chân giúp dân đánh thủy quái. Có bậc đá đi lên và nhìn xuống bãi tắm.
s|tamlinh|free|Chiều|Ngôi đền chùa trên sườn núi Trường Lệ gắn với truyện nàng tiên chữa bệnh cứu người. Nên ghép cùng hòn Trống Mái.
s|ditich|?|Sáng hoặc chiều, tránh trưa nắng|Di sản thế giới với tường thành xây bằng khối đá lớn từ thời Hồ. Nằm ở Vĩnh Lộc, cách biển hơn một giờ xe.
f|30-60|Thịt lợn lên men với bì, tỏi, ớt, gói lá chuối, chua nhẹ và giòn. Giá cho một chục nhỏ.
f|30-60|Tôm giã nhuyễn cuốn bánh phở rồi nướng than, ăn nóng với rau và nước chấm.
f|150-300|Cá nhệch thái mỏng trộn thính, cuốn lá sung, lá đinh lăng, chấm nước chẻo sánh.
f|25-50|Vỏ bột chiên giòn bọc tôm và rau cần, bắp cải, ăn nóng với nước mắm.
@cualo|Bãi biển gần thành phố Vinh, thoải và dễ tắm, giá dễ chịu. Từ đây tiện về quê Bác ở Nam Đàn và lên đồi chè.|Xe điện và taxi trong khu biển, đi Nam Đàn hay Thanh Chương thì thuê ô tô hoặc xe máy.|Nhút, tương Nam Đàn, mực khô, cam Vinh vào mùa|Hè có gió Lào rất nóng, nên ra ngoài sáng sớm và chiều muộn. Mùa bão từ khoảng tháng 8 đến tháng 10.
s|bien|free|Sáng sớm, tháng 5–8|Bãi dài và thoải, có rừng phi lao phía sau. Chiều tối đông người đi dạo và ăn hải sản.
s|bien|free|Bình minh, lúc thủy triều rút|Đảo đá nhỏ sát bờ, nhiều tảng đá nhô ra biển. Có đường đi bộ từ bãi tắm sang.
s|tamlinh|100-250|Ngày lặng sóng|Đảo ngoài khơi có ngôi chùa cổ và giếng nước ngọt. Giá ước tính cho tàu khứ hồi.
s|ditich|free|Sáng, mùa sen khoảng tháng 6|Quê nội của Chủ tịch Hồ Chí Minh ở Kim Liên, có nhà tranh, ao sen. Quê ngoại Hoàng Trù ở gần đó.
s|checkin|0-50|Sáng sớm hoặc chiều|Những đồi chè như ốc đảo giữa hồ nước, đi thuyền vòng quanh để ngắm. Giá ước tính tiền thuyền.
f|30-50|Cháo loãng với lươn đồng xào nghệ, hành tăm và ớt, cay thơm, ăn kèm bánh mì hoặc bánh mướt.
f|200-400|Mực vừa câu còn đổi màu, hấp gừng hoặc nhúng lẩu, thịt giòn ngọt.
f|20-40|Bánh tráng hấp mỏng kiểu bánh cuốn không nhân, ăn với chả, lòng hoặc súp lươn.
f|20-50|Mít non muối chua, xào tóp mỡ, nấu canh cá hoặc làm nộm.
@danang|Thành phố có bãi tắm ngay trong phố, núi Sơn Trà sát biển và nhiều món ngon giá vừa. Đi Hội An hay Huế trong ngày đều tiện.|Xe máy, taxi và xe công nghệ dễ gọi. Lên Sơn Trà hoặc Hải Vân cần tay lái vững.|Chả bò, tré, bánh khô mè, mắm nêm, rong biển khô|Mưa bão nhiều từ tháng 9 đến tháng 12. Tắm biển trong khu có cứu hộ, để ý cờ báo sóng.
s|bien|free|Bình minh hoặc sau 16 giờ, tháng 4–8|Bãi cát trắng dài ngay sát phố, sóng vừa phải, có khu tắm công cộng và cứu hộ. Có dịch vụ lướt sóng, chèo ván.
s|checkin|free|Tối cuối tuần|Cầu thép hình rồng bắc qua sông Hàn. Cuối tuần buổi tối thường có phun lửa và nước, đứng gần đầu rồng dễ bị ướt.
s|nui|free|Sáng sớm, mùa khô|Rừng sát biển với chùa Linh Ứng, đường ven biển và loài voọc chà vá chân nâu. Một số đoạn dốc không cho xe tay ga.
s|tamlinh|20-60|Sáng sớm|Năm ngọn núi đá với hang động và chùa, khách chủ yếu lên núi Thủy Sơn. Dưới chân núi là làng đá Non Nước.
s|vuichoi|1000 https://sunparadiseland.com/SunParadiseLandDaNang/tin-tuc/tong-hop-cac-loai-ve-cap-treo-va-ve-combo-ba-na-hills-2026-40162|Ngày trời quang, tới sớm|Khu vui chơi trên núi, lên bằng cáp treo, có Cầu Vàng và làng kiểu Pháp. Trời mát và hay có mây, mang áo khoác mỏng.
s|cho|free|Chiều|Chợ lớn giữa thành phố, khu ăn vặt có bánh bèo, ram cuốn, chè, mít trộn. Ăn thoải mái với ít tiền.
f|30-60|Sợi mì to, nước dùng ít và đậm, có tôm thịt, gà hoặc cá, ăn cùng rau sống và bánh tráng nướng.
f|60-130|Thịt heo luộc hai đầu da cuốn bánh tráng với rau sống, chấm mắm nêm.
f|30-50|Bún nước ngọt từ xương cá, bí đỏ và cải, kèm chả cá chiên hoặc hấp.
f|25-50|Bún khô trộn thịt heo quay hoặc luộc, mít non, rau sống và mắm nêm đậm mùi.
@lyson|Đảo núi lửa ngoài khơi Quảng Ngãi, nổi tiếng với ruộng tỏi trên cát và vách đá đen. Còn có Đảo Bé nước rất trong.|Xe máy thuê trên đảo. Tàu cao tốc đi từ cảng Sa Kỳ.|Tỏi Lý Sơn, hành tím, rong biển, cá khô|Khoảng tháng 9 đến tháng 2 biển động, tàu hay nghỉ. Đảo nắng gắt, mang mũ và kem chống nắng.
s|nui|free|Bình minh hoặc hoàng hôn|Miệng núi lửa đã tắt, trong lòng có hồ chứa nước ngọt. Trên cao nhìn được ruộng tỏi và biển.
s|checkin|free|Hoàng hôn|Vòm đá nham thạch tự nhiên sát mép nước. Đi lúc nước rút để xuống gần, coi chừng đá trơn.
s|bien|free|Sáng|Vách đá núi lửa cao bị sóng khoét sâu, dưới chân là bãi biển nước xanh. Đường xuống ngay cạnh núi Thới Lới.
s|tamlinh|free|Sáng|Chùa nằm trong hang đá dưới chân núi, cửa nhìn ra biển. Mặc đồ kín vai, kín gối.
s|bien|80-200|Tháng 4–8, ngày lặng sóng|Đảo nhỏ nước trong, có bãi tắm và rạn san hô để lặn ngắm. Giá ước tính cho ca nô khứ hồi từ đảo lớn.
s|checkin|free|Sáng sớm|Cột cờ trên núi Thới Lới, nhìn thẳng ra biển. Nên đi cùng lượt với miệng núi lửa.
f|40-80|Thân cây tỏi non chần rồi trộn đậu phộng, rau thơm, vị hăng nhẹ và ngọt.
f|40-80|Rong tươi giòn trộn chua ngọt với đậu phộng, có khi thêm tôm thịt.
f|600-1500|Cua vỏ đỏ nhiều gai, thịt chắc, hấp hoặc nấu cháo. Bán theo cân và giá cao, hỏi trước khi gọi.
f|100-250|Ốc lớn vỏ xoắn, thịt giòn, thái lát nướng hoặc trộn gỏi.
@quynhon|Thành phố biển yên, gần nhiều bãi đá đẹp và tháp Chăm. Hải sản và bún cá ngon, giá vừa phải. Nay thuộc Gia Lai.|Xe máy hoặc taxi. Ra Kỳ Co, Eo Gió khoảng nửa giờ xe qua cầu Thị Nại.|Nem chợ Huyện, tré, rượu Bàu Đá, bánh ít lá gai|Mưa bão nhiều từ tháng 9 đến tháng 12, khi đó ca nô ra đảo thường nghỉ. Mùa hè nắng gắt.
s|bien|60-210 https://mia.vn/cam-nang-du-lich/du-lich-quy-nhon-11819|Sáng, tháng 3–8|Bãi cát vàng có vách đá ôm lấy, nước trong nhiều màu xanh. Vé bãi 60 nghìn, đi ca nô thêm 150 nghìn.
s|checkin|25 https://mia.vn/cam-nang-du-lich/du-lich-quy-nhon-11819|Hoàng hôn|Eo biển kẹp giữa hai vách đá, có lối đi bộ men sườn núi. Gió mạnh, giữ chặt mũ nón.
s|bien|free|Chiều|Khu đồi và ghềnh đá sát thành phố, có bãi đá tròn và mộ nhà thơ Hàn Mặc Tử. Đi bộ nhẹ.
s|ditich|10-30|Sáng hoặc chiều|Hai ngọn tháp Chăm đứng cạnh nhau ngay trong thành phố, gạch nung và chạm khắc đá còn khá rõ.
s|bien|230 https://mia.vn/cam-nang-du-lich/du-lich-quy-nhon-11819|Tháng 3–8, khi nước rút|Đảo nhỏ ở Nhơn Hải, lặn ngắm san hô và ăn hải sản. Giá gồm vé đảo và ca nô khứ hồi.
s|bien|free|Sáng sớm|Xóm chài nhỏ phía nam thành phố, bãi hẹp và yên, có vài quán và chỗ nghỉ sát biển.
s|ditich|10-30|Chiều muộn|Cụm tháp Chăm trên đồi ở Tuy Phước, nhìn bốn phía là đồng ruộng và sông.
f|30-60|Bánh xèo nhỏ đổ tôm đất tươi, cuốn bánh tráng và rau, chấm nước mắm đậu phộng.
f|30-50|Nước dùng cá trong và thanh, chả cá dai, ăn kèm rau sống thái nhỏ.
f|25-50|Tôm tươi giã, chan nước sôi lên bún làm tại chỗ, vị ngọt tự nhiên, ăn với bánh tráng nướng.
f|30-60|Thịt lợn giã trộn bì, gói lá ổi, để chua hoặc nướng than ăn với rau. Giá cho một phần nhỏ.
@phuyen|Vùng biển có gành đá lục giác xếp như tổ ong và nhiều bãi còn vắng. Từng là bối cảnh phim Tôi thấy hoa vàng trên cỏ xanh. Nay thuộc Đắk Lắk.|Các điểm nằm rải rác quanh Tuy Hòa, nên thuê xe máy hoặc ô tô theo ngày.|Cá ngừ, mực một nắng, nước mắm Gành Đỏ, bánh tráng Hòa Đa|Mưa lũ thường vào tháng 10–12. Gành đá trơn và sóng mạnh, không đứng sát mép nước.
s|bien|20-40|Sáng sớm|Cột đá bazan hình lăng trụ xếp sát nhau vươn ra biển, tạo thành từ dung nham nguội. Mang giày chống trơn.
s|bien|20-40|Chiều mát|Bãi cát và đồi cỏ sát biển, quen mặt vì lên phim. Có lối đi bộ dọc mỏm đá.
s|checkin|20-40|Bình minh|Một trong những nơi đón nắng sớm nhất đất liền, có hải đăng. Dưới chân là Bãi Môn cát mịn.
s|ditich|free|Chiều tối|Tháp Chăm trên núi Nhạn giữa Tuy Hòa, nhìn xuống sông Đà Rằng và thành phố.
s|ho|free|Sáng sớm hoặc hoàng hôn|Đầm nước lợ rộng với hàng đáy và thuyền câu. Ghé quán ven đầm ăn sò huyết.
s|bien|30-100|Tháng 4–8, lúc triều rút ban ngày|Hòn đảo nhỏ nhiều chim yến, khi nước cạn lộ rạn san hô sát bờ. Không giẫm lên san hô.
s|tamlinh|free|Ngoài giờ lễ|Nhà thờ cổ kiểu Gothic ở Tuy An, lưu giữ bản sách in chữ quốc ngữ thời kỳ đầu.
f|40-80|Mắt cá to hầm thuốc bắc trong thố nhỏ, béo và cay thơm gừng, rắc tía tô.
f|80-150|Sò ở đầm Ô Loan nướng mỡ hành hoặc tái chanh, thịt dày và ngọt.
f|30-60|Bánh hỏi phết dầu hẹ, ăn với đĩa lòng heo nóng và bát cháo.
f|30-50|Cơm nấu nước luộc gà, gà xé trộn rau răm, kèm nước mắm ớt tỏi.
@nhatrang|Thành phố biển đông vui với đảo, san hô và khu vui chơi lớn. Tắm biển được gần như quanh năm trừ mấy tháng mưa.|Đi bộ dọc đường Trần Phú, xe máy hoặc taxi cho các điểm xa. Ra đảo đi tàu, ca nô.|Yến sào, nước mắm, mực rim, nem Ninh Hòa|Mưa và biển động thường vào tháng 10–12. Hỏi giá hải sản theo cân trước khi gọi.
s|ditich|22 https://mia.vn/cam-nang-du-lich/cap-nhat-gia-ve-cac-diem-tham-quan-co-thu-phi-o-nha-trang-1084|Sáng sớm|Cụm tháp Chăm thờ nữ thần Po Nagar trên đồi cạnh sông Cái, vẫn còn lễ hội hằng năm. Vào tháp cần mặc kín đáo.
s|bien|272-322 https://mia.vn/cam-nang-du-lich/cap-nhat-gia-ve-cac-diem-tham-quan-co-thu-phi-o-nha-trang-1084|Tháng 3–8|Khu bảo tồn biển với rạn san hô, đi tàu ra lặn ống thở hoặc lặn bình khí. Giá gồm vé vào và tàu gỗ hoặc ca nô, chưa gồm lặn bình khí.
s|checkin|20-40|Bình minh hoặc chiều|Bãi đá lớn xếp chồng nhô ra biển, gần đó có nhà rường trưng bày. Nhìn được vịnh Nha Trang.
s|baotang|40 https://mia.vn/cam-nang-du-lich/cap-nhat-gia-ve-cac-diem-tham-quan-co-thu-phi-o-nha-trang-1084|Trưa nắng hoặc ngày mưa|Nơi nghiên cứu biển lâu đời, có bể cá sống, mẫu sinh vật và bộ xương cá voi lớn. Trẻ em rất thích.
s|tamlinh|free|Sáng sớm|Chùa có tượng Phật trắng ngồi trên đồi Trại Thủy, leo bậc thang lên nhìn toàn thành phố.
s|vuichoi|1050-1150 https://vinpearl.com/vi/gia-ve-vinwonders-nha-trang-moi-nhat-uu-dai-nhat|Cả ngày, tới sớm|Công viên trên đảo Hòn Tre với trò chơi, công viên nước, thủy cung và biểu diễn. Nên dành trọn một ngày.
s|cho|free|Sáng|Chợ trung tâm bán hải sản khô, quà lưu niệm và đồ ăn vặt. Nên hỏi giá vài hàng trước khi mua.
f|40-80|Thịt lợn quết nướng than, cuốn bánh tráng, ram giòn và rau, chấm nước tương sánh.
f|35-60|Sứa giòn mát trong nước dùng cá thanh, thêm chả cá và rau sống.
f|30-70|Bột gạo đổ khuôn đất, nhân tôm, mực hoặc trứng, ăn nóng với nước mắm và xoài bào.
f|80-180|Bò thái miếng ướp đậm, tự nướng trên bếp than tại bàn, ăn với bánh mì hoặc rau.
@phanrang|Vùng đất nắng gió ít mưa, có biển xanh, đồi cát, vườn nho và văn hóa Chăm. Ít đông hơn Nha Trang và Mũi Né. Nay thuộc Khánh Hòa.|Các điểm cách nhau xa, nên thuê ô tô hoặc xe máy. Đường ven biển lên Vĩnh Hy đẹp và vắng.|Nho, táo, mật nho, tỏi Phan Rang, gốm Bàu Trúc|Nắng rất gắt, mang đủ nước. Cuối năm gió mạnh, hợp lướt ván diều hơn là tắm biển.
s|bien|100-300|Tháng 4–8|Vịnh nhỏ kín gió bên núi Chúa, đi tàu đáy kính ngắm san hô và ăn hải sản. Giá ước tính theo tàu ghép.
s|bien|20-40|Bình minh, lúc có sóng tràn|Bãi đá san hô cổ nằm sát biển, sóng tràn qua tạo thành thác nhỏ. Không đứng ở mép khi sóng lớn.
s|ditich|20-40|Sáng sớm hoặc chiều|Cụm tháp Chăm trên đồi Trầu, còn khá nguyên vẹn. Lễ hội Katê của người Chăm diễn ra khoảng tháng 10.
s|checkin|free|Bình minh hoặc cuối chiều|Đồi cát rộng đổi hình theo gió, có dịch vụ trượt cát và xe địa hình tính phí riêng.
s|lang|free|Sáng|Làng gốm của người Chăm, thợ nặn tay không bàn xoay và nung ngoài trời. Có thể tự nặn thử.
s|bien|free|Sáng sớm hoặc chiều|Bãi cong, nước êm, gần trung tâm Phan Rang, nhiều chỗ nghỉ và quán hải sản.
s|checkin|20-50|Sáng sớm hoặc chiều|Đàn cừu ăn cỏ trên đồng khô, hợp chụp ảnh. Hỏi người chăn trước và trả phí nhỏ.
f|30-60|Bánh bột gạo đổ khuôn đất, chấm mắm nêm, mắm đậu phộng hoặc nước cá kho.
f|150-300|Dê chăn trên núi đá, thịt chắc, nướng, tái chanh hoặc nấu lẩu.
f|40-100|Nho đỏ, nho xanh hái tại vườn, ăn tươi hoặc làm mật và rượu. Giá mỗi cân, đổi theo mùa.
f|30-70|Vỏ bánh giòn, mực tươi nguyên con nhỏ, ăn kèm rau và nước mắm pha.
@phanthiet|Dải biển có đồi cát, gió đều và nắng nhiều, gần TP. Hồ Chí Minh. Hợp nghỉ cuối tuần và chơi lướt ván. Nay thuộc Lâm Đồng.|Khách sạn nằm dọc đường ven biển, đi taxi hoặc xe máy. Ra Bàu Trắng nên đi xe jeep theo tour.|Nước mắm Phan Thiết, thanh long, mực một nắng, bánh rế|Gió mạnh từ khoảng tháng 11 đến tháng 3, biển có sóng. Chốt giá trò chơi trên cát trước khi chơi.
s|checkin|free|Bình minh hoặc hoàng hôn|Đồi cát đỏ ngay cạnh đường, thuê ván trượt cát. Trưa cát rất nóng.
s|ho|0-50|Bình minh|Hồ nước ngọt nằm giữa đồi cát trắng, mùa hè có sen. Xe địa hình tính phí riêng và khá đắt.
s|thac|15-30|Sáng hoặc chiều|Dòng suối cạn chảy giữa vách cát đỏ và trắng bị nước bào mòn. Đi chân trần lội dọc suối.
s|lang|free|Sáng sớm|Bến thuyền thúng đông lúc sáng, ngư dân bán cá tôm ngay trên bãi. Mua rồi nhờ quán gần đó chế biến.
s|ditich|10-30|Chiều muộn|Nhóm tháp Chăm cổ trên đồi Bà Nài, nhìn xuống biển và thành phố Phan Thiết.
s|checkin|50-150|Sáng, khi biển lặng|Hải đăng cổ xây bằng đá trên hòn đảo nhỏ gần bờ, đi thuyền ra. Giá ước tính gồm thuyền.
f|150-350|Cá mai hoặc cá suốt tươi xếp trong bắp chuối cùng rau, trứng, thịt, chan nước lẩu chua ngọt.
f|30-50|Sợi bánh canh mềm, nước cá ngọt, chả cá chiên và hấp, thường ăn kèm bánh mì.
f|40-80|Phần miệng mực giòn dai, xiên que nướng muối ớt, chấm tương hoặc muối chanh.
f|80-200|Thịt con dông sống ở vùng cát, nướng muối ớt thơm và dai. Nên chọn quán dùng dông nuôi.
@phuquy|Đảo xa bờ của vùng Phan Thiết, nước xanh, đá đen và nhịp sống chài lưới. Hợp người thích chỗ ít khách. Nay thuộc Lâm Đồng.|Thuê xe máy đi quanh đảo. Tàu cao tốc từ cảng Phan Thiết.|Cá khô, mực khô, hải sản đông lạnh|Gió mùa từ khoảng tháng 11 đến tháng 2 biển động, tàu dễ hủy. Chừa ngày dự phòng và mang tiền mặt.
s|checkin|free|Chiều|Hải đăng trên núi Cấm, đường lên có bậc thang. Từ đây thấy trọn đảo và các tua-bin gió.
s|checkin|free|Hoàng hôn|Đoạn đường dốc nhìn thẳng ra biển, được khách trẻ đặt tên khi chụp ảnh. Xe máy chạy chậm vì dốc.
s|bien|free|Sáng|Bãi cát nhỏ nằm dưới vách đá, cạnh đó có hồ nước biển tự nhiên giữa gành. Xem sóng trước khi xuống tắm.
s|bien|100-300|Tháng 3–6|Đảo nhỏ gần cảng, lặn ngắm san hô và đi bộ trên bãi đá. Giá ước tính theo tour ca nô.
s|tamlinh|free|Sáng sớm|Chùa trên núi Cao Cát, leo bậc đá lên có các khối đá gió bào mòn và tượng Phật bà nhìn ra biển.
s|bien|free|Tháng 3–6|Bãi cát êm gần khu dân cư, nước nông và trong, dễ tắm nhất đảo khi lặng gió.
f|400-1000|Cua có các chấm tròn đỏ trên mai, thịt chắc ngọt, hấp là ngon nhất. Tính tiền theo cân.
f|150-350|Ốc hình nón bám ghềnh đá, nướng mỡ hành hoặc trộn gỏi, thịt giòn.
f|250-600|Cá nuôi lồng ngoài đảo, hấp xì dầu hoặc nấu cháo, thịt trắng và dai.
f|25-50|Bánh canh với cá biển tươi và chả cá, nước thanh, hợp ăn sáng.
@vungtau|Bãi tắm quen thuộc của người TP. Hồ Chí Minh, đi trong ngày được. Có núi, hải đăng, tượng Chúa và rất nhiều món ăn. Nay thuộc TP. Hồ Chí Minh.|Đi bộ, xe máy hoặc taxi trong phố. Từ TP. Hồ Chí Minh đi ô tô hoặc tàu cao tốc.|Bánh bông lan trứng muối, mực một nắng, mắm ruốc|Cuối tuần và lễ rất đông. Bãi Sau có dòng chảy xa bờ nguy hiểm, chỉ tắm nơi có cứu hộ.
s|tamlinh|free|Sáng sớm|Tượng lớn trên núi Nhỏ, leo bậc thang lên rồi vào trong tượng ra tới vai. Cần mặc đồ kín vai và gối.
s|bien|free|Sáng sớm hoặc chiều|Bãi tắm dài nhất thành phố, sóng khá mạnh, nhiều dịch vụ. Chú ý cờ báo nguy hiểm.
s|checkin|free|Hoàng hôn|Ngọn hải đăng trắng trên núi Nhỏ, đường lên thoáng, nhìn hai bãi biển và thành phố.
s|bien|free|Bình minh hoặc hoàng hôn|Mỏm đá nhô ra biển lộng gió, gần đó có cổng trắng hay chụp ảnh. Sóng lớn thì không xuống mép đá.
s|ditich|10-30|Sáng|Biệt thự trắng thời Pháp trên sườn núi Lớn, trưng bày cổ vật. Nên hỏi trước vì có thời gian trùng tu.
s|vuichoi|300-600|Cả ngày, trời ráo|Khu vui chơi trên núi Lớn, đi cáp treo lên, có trò chơi, hồ và khu xem biểu diễn.
s|bien|free|Hoàng hôn|Bờ biển phía tây nhìn ra chỗ thuyền neo, có công viên đi dạo. Chủ yếu ngắm cảnh hơn là tắm.
f|40-80|Bánh bột gạo nhỏ chiên trong khuôn, mặt có tôm, cuốn cải và rau sống, chấm nước mắm.
f|150-300|Cá đuối nấu măng chua cay, ăn với bún và rau, mỗi nồi cho 2–3 người.
f|40-90|Bánh bông lan nướng khuôn nhỏ có trứng muối và phô mai, mặn ngọt. Giá theo hộp.
f|150-500|Cua, ghẹ, hàu, ốc tươi mua ở chợ rồi nhờ làm hoặc ăn tại quán. Xem bảng giá trước.
@condao|Quần đảo có biển trong, rừng quốc gia và di tích nhà tù nặng lịch sử. Vắng và yên, hợp đi chậm. Nay thuộc TP. Hồ Chí Minh.|Thuê xe máy, taxi ít. Đến bằng máy bay hoặc tàu cao tốc.|Mứt hạt bàng, mắm nhum, hải sản khô|Gió chướng khoảng tháng 11–2 làm biển động. Viếng nghĩa trang mặc kín đáo, giữ yên lặng. Vé bay nên đặt sớm.
s|bien|free|Chiều, tháng 3–9|Bãi cát cong gần sân bay, nước trong, có thể nhìn máy bay hạ cánh. Ít bóng mát nên mang mũ.
s|ditich|50-100|Sáng|Hệ thống trại giam thời Pháp và Mỹ, có khu chuồng cọp. Nên đi cùng thuyết minh để hiểu câu chuyện.
s|tamlinh|free|Chiều tối|Nơi yên nghỉ của nhiều tù nhân Côn Đảo, trong đó có mộ chị Võ Thị Sáu. Nhiều người viếng vào ban đêm.
s|bien|300-1500|Tháng 6–9 để xem rùa đẻ|Đảo có bãi rùa biển lên đẻ trứng và rạn san hô. Muốn ở lại xem rùa phải đăng ký với vườn quốc gia.
s|rung|50-100|Sáng, mùa khô|Các lối đi bộ xuyên rừng ra những bãi vắng như Ông Đụng. Có thể gặp sóc, khỉ và chim.
s|checkin|free|Hoàng hôn|Mũi đất nhô ra biển trên đường ven đảo, gió mạnh, nhìn được vịnh Côn Sơn.
f|150-400|Ốc hình chóp ở ghềnh đá quanh đảo, nướng hoặc luộc chấm muối tiêu chanh.
f|50-150|Nhân hạt bàng rang với đường hoặc muối, bùi và giòn. Giá mỗi túi nhỏ.
f|40-80|Cháo nóng với hàu tươi, hành và tiêu, ngọt nhẹ, dễ ăn buổi tối.
f|400-1000|Loại cua biển có đốm tròn trên mai, hay hấp bia hoặc rang muối, nên hỏi cân trước.
@phuquoc|Đảo lớn nhất nước với bãi tắm, rừng và nhiều khu vui chơi. Mùa khô biển phía tây rất êm. Nay thuộc An Giang.|Xe máy hoặc taxi, có xe buýt ở một số tuyến. Bắc đảo và nam đảo cách nhau xa nên gom điểm theo khu.|Nước mắm, hồ tiêu, rượu sim, cá trích khô|Mưa nhiều tháng 6–10, biển phía tây có sóng. Chỉ mua ngọc trai ở nơi có giấy kiểm định.
s|bien|free|Sáng, tháng 11–4|Bãi cát trắng mịn phía đông nam, nước nông. Một số đoạn thuộc khu nghỉ nên có thu phí dịch vụ.
s|vuichoi|850 https://sunparadiseland.com/SunParadiseLandPhuQuoc/tin-tuc/cap-nhat-gia-ve-sun-world-hon-thom-moi-va-day-du-nhat-2026-18758|Sáng, ngày ít gió|Cáp treo vượt biển dài từ An Thới ra Hòn Thơm, bên đảo có công viên nước và bãi tắm. Nên dành trọn ngày.
s|rung|free|Mùa khô, buổi sáng|Rừng nguyên sinh ở bắc đảo với lối đi bộ dưới tán cây. Mang giày kín và thuốc chống muỗi.
s|tamlinh|free|Hoàng hôn|Miếu nhỏ trên mỏm đá cạnh cửa sông ở Dương Đông, người đi biển đến cầu bình an.
s|ditich|free|Sáng|Trại giam tù binh thời chiến tranh, có mô hình tái hiện cảnh tra tấn. Nội dung nặng, cân nhắc với trẻ nhỏ.
s|vuichoi|free|Tối|Khu phố giải trí ở bắc đảo với kênh nước, nhà nhiều màu và chương trình buổi tối. Một số trò và bảo tàng thu phí.
s|thac|20-50|Tháng 6–10 khi nhiều nước|Dòng suối chảy qua bậc đá trong rừng, đi bộ ngắn và ngâm chân. Mùa khô nước khá ít.
f|80-150|Cá trích tươi lạng mỏng trộn dừa nạo, hành, cuốn bánh tráng và rau rừng.
f|40-80|Bún tươi ép tại chỗ, chả tôm chả mực quết trong tô, tự pha nước chấm muối ớt tắc.
f|30-80|Nhím biển nướng mỡ hành và đậu phộng, béo ngậy. Giá mỗi con.
f|250-500|Ghẹ tươi ở làng chài Hàm Ninh, luộc chấm muối tiêu chanh, thịt chắc.
@namdu|Cụm đảo nhỏ ngoài khơi Rạch Giá, biển trong và dịch vụ còn đơn giản. Hợp đi 2–3 ngày với nhóm bạn. Nay thuộc An Giang.|Xe máy trên Hòn Lớn, thuê tàu đi các hòn khác. Tàu cao tốc từ Rạch Giá.|Mực khô, cá khô, mắm nhum|Tháng 6–10 có gió mùa, tàu hay hoãn. Điện nước có lúc yếu, mang tiền mặt và ít rác nhựa.
s|nui|free|Sáng|Đảo chính có bến tàu và chỗ nghỉ, đường vòng quanh đảo lên xuống dốc nhìn biển liên tục.
s|bien|free|Chiều, mùa khô|Bãi cong nhiều dừa nghiêng, nước nông và êm, hợp tắm và nằm nghỉ.
s|bien|150-400|Tháng 12–4|Đảo nhỏ có bãi cát trắng và bãi đá cuội, thường ghé trong tour tàu quanh đảo. Giá ước tính cả tour.
s|bien|150-400|Tháng 12–4, buổi sáng|Hai đảo nhỏ nối nhau bằng dải nông, tàu thả khách lặn ngắm san hô. Mang giày lội nước.
s|checkin|free|Hoàng hôn|Hải đăng trên đỉnh Hòn Lớn, đường dốc, trên cao thấy các hòn đảo rải khắp mặt biển.
f|30-70|Nhím biển nướng than với mỡ hành, múc bằng thìa khi còn nóng. Giá mỗi con.
f|40-80|Cháo trắng nấu với trứng nhum, béo nhẹ, rắc hành tiêu.
f|150-300|Mực câu trong đêm, hấp gừng hoặc nướng sa tế ngay tại nhà nghỉ.
f|80-200|Nhiều loại ốc biển bắt quanh đảo, nướng tiêu hoặc xào bơ tỏi.
@hatinh|Dải đất miền Trung có biển Thiên Cầm, quê đại thi hào Nguyễn Du và Ngã ba Đồng Lộc. Khách đến để tắm biển, viếng di tích và đi chùa.|Các điểm cách nhau xa nên thuê ô tô hoặc xe máy. Gần nhất là sân bay Vinh và các ga dọc đường sắt Bắc Nam.|Kẹo cu đơ, bưởi Phúc Trạch, cam, nước mắm|Hè có gió Lào nóng gắt, bão lũ hay về khoảng tháng 8–10. Vào khu tưởng niệm mặc trang nghiêm.
s|bien|free|Sáng sớm hoặc chiều, tháng 5–8|Bãi biển cong giữa các mỏm núi, sóng vừa phải, có quán hải sản. Tên gọi nghĩa là đàn trời.
s|ditich|free|Sáng hoặc chiều mát|Nơi mười cô gái thanh niên xung phong hy sinh năm 1968, có khu mộ, tượng đài và nhà trưng bày.
s|ditich|?|Buổi sáng|Khu nhà thờ, mộ và bảo tàng về tác giả Truyện Kiều ở Nghi Xuân, có bản sách cổ và hiện vật dòng họ.
s|tamlinh|?|Mùa xuân, sáng sớm|Chùa cổ trên núi Hồng Lĩnh, đi thuyền qua hồ rồi leo bộ hoặc lên cáp treo. Hội chùa vào đầu năm.
s|ho|0-50|Mùa khô, buổi sáng|Hồ thủy lợi lớn giữa rừng, nhiều đảo nhỏ, hợp đi thuyền và dã ngoại. Giá là tiền thuyền ước tính.
s|nui|free|Chiều, trời quang|Đèo nối Hà Tĩnh với Quảng Bình cũ, có cổng Hoành Sơn Quan xây bằng đá và từng vào thơ Bà Huyện Thanh Quan.
f|20-50|Kẹo mật mía nấu lạc, gừng, kẹp giữa hai miếng bánh tráng giòn, hay dùng với chè xanh. Giá mỗi gói.
f|25-45|Nem rán nhỏ cuốn trong bánh mướt mềm, vừa giòn vừa dẻo, chấm nước mắm chua ngọt.
f|200-400|Mực còn sống vớt từ bè ở Vũng Áng, hấp hoặc nhúng nước sôi, thịt giòn ngọt.
f|30-80|Bưởi vỏ mỏng, tép giòn, ngọt thanh hơi the, mùa vào khoảng tháng 8–9. Giá mỗi quả.
@sapa|Thị xã vùng cao ở Lào Cai, có ruộng bậc thang, biển mây và đỉnh Fansipan. Quanh thị xã là bản của người Mông, Dao, Giáy.|Trung tâm nhỏ nên đi bộ được, xuống bản thì đi xe máy hoặc taxi.|Thổ cẩm, trà, thảo dược, hoa quả sấy|Trời lạnh và hay có sương mù, mang áo ấm và giày chống trơn. Mùa mưa tháng 6–8 dễ sạt lở.
s|nui|800-1100|Sáng sớm, ngày trời quang|Đỉnh cao nhất Việt Nam, ở dãy Hoàng Liên Sơn. Có thể leo bộ cùng người dẫn đường hoặc đi cáp treo, giá ước tính cho cáp treo khứ hồi.
s|lang|100-200|Sáng sớm|Bản người Mông dưới chân thị xã, có nhà gỗ, guồng nước, thác nhỏ và hàng dệt. Đường về là dốc, có xe đón.
s|nui|free|Chiều, ngày quang mây|Đèo cao nối Lào Cai với Lai Châu, nhìn núi và thung lũng. Hay có sương dày, lái chậm.
s|nui|free|Tháng 5–6 nước đổ, tháng 8–9 lúa chín|Thung lũng với ruộng bậc thang nối dài và bãi đá cổ có hình khắc. Đi bộ qua các bản là đẹp nhất.
s|nui|50-100|Sáng, mùa xuân|Khu núi ngay cạnh trung tâm, có vườn hoa, vườn đá và sân nhìn xuống thị xã. Đường lên là bậc thang.
s|tamlinh|free|Chiều tối|Nhà thờ bằng đá thời Pháp ở quảng trường trung tâm. Cuối tuần quanh đây đông vui.
s|lang|0-80|Sáng, trời ráo|Bản của người Giáy nằm giữa ruộng bậc thang, có nhiều nhà cho khách ngủ lại. Đi bộ hoặc đạp xe.
f|80-200|Thịt và nội tạng ngựa, trâu hoặc bò nấu với thảo quả, mùi mạnh, ăn nóng với rượu ngô.
f|150-300|Cá hồi nuôi nước lạnh nấu lẩu chua với rau cải mèo, hợp buổi tối lạnh. Giá mỗi người.
f|120-250|Lợn nhỏ nuôi thả, nướng hoặc quay, da giòn và ít mỡ.
f|10-60|Thịt cuốn rau, trứng, khoai, ngô nướng than ở quán vỉa hè. Giá mỗi xiên hoặc mỗi món.
@hagiang|Cao nguyên đá cực bắc với đèo lớn, hẻm vực và phiên chợ vùng cao. Là cung đường phượt được đi nhiều nhất phía bắc. Nay thuộc Tuyên Quang.|Xe máy tự lái hoặc có người chở, hoặc ô tô theo đoàn. Nên đi tối thiểu 3 ngày.|Mật ong bạc hà, chè Shan tuyết, bánh tam giác mạch, thổ cẩm|Đường đèo cua gấp, chỉ tự lái khi có bằng phù hợp và tay lái vững. Mùa mưa tháng 6–8 hay sạt lở. Khu vực biên giới cần mang giấy tờ.
s|checkin|20-50|Sáng, ngày quang|Cột cờ trên núi Rồng ở gần điểm cực bắc, leo bậc thang lên nhìn bản làng và biên giới.
s|nui|free|Trưa tới chiều, ngày ráo|Đèo men vách đá giữa Đồng Văn và Mèo Vạc, nhìn thẳng xuống hẻm Tu Sản. Chỉ dừng ở chỗ rộng.
s|vuichoi|100-200|Sáng, mùa khô nước xanh|Đi thuyền giữa hẻm Tu Sản, hai bên là vách đá dựng đứng. Giá ước tính vé thuyền, chưa gồm xe xuống bến.
s|pho|free|Tối và sáng sớm chủ nhật|Dãy nhà tường đất, mái ngói dưới chân núi đá. Chợ phiên họp sáng chủ nhật.
s|ditich|20 https://vietnamdiscovery.com/vi/ha-giang/the-ultimate-ha-giang-travel-guide-for-tourists/|Buổi sáng|Dinh của vua Mèo ở Sà Phìn, kết hợp đá, gỗ và chạm khắc, giữa rừng sa mộc.
s|checkin|free|Sáng sớm|Điểm dừng đầu tiên lên cao nguyên đá, nhìn xuống Tam Sơn và cặp núi Đôi tròn trịa.
s|lang|free|Tháng 10–11|Xã nhỏ của người Mông với nhà đất, hàng rào đá và ruộng hoa tam giác mạch vào mùa.
f|40-70|Cháo nấu củ ấu tẩu ninh rất kỹ với chân giò, vị hơi đắng. Củ này có độc nên chỉ ăn ở quán quen nghề.
f|30-50|Bánh tráng mỏng đập trứng, ăn với nước xương nóng thay cho nước mắm.
f|15-30|Viên bột nếp như bánh trôi, chan nước đường gừng nóng, ăn tối lạnh rất hợp.
f|10-25|Bánh tròn dày làm từ hạt tam giác mạch xay, hấp rồi nướng, mềm và hơi bùi.
@mocchau|Cao nguyên chè và bò sữa ở Sơn La, mát quanh năm. Mùa đông và đầu xuân có hoa cải, hoa mận, hoa đào.|Thuê xe máy hoặc ô tô vì các đồi chè, thác, rừng thông nằm xa nhau.|Sữa và bánh sữa, chè, mận, thịt trâu gác bếp|Mùa đông rét và có sương muối, đường đèo trơn. Không hái hoa, giẫm luống chè của dân.
s|checkin|0-30|Sáng sớm|Luống chè uốn thành hình trái tim, nhìn từ trên đồi là rõ nhất. Có nơi thu phí vào vườn.
s|thac|100 https://mia.vn/cam-nang-du-lich/mach-ban-nhung-kinh-nghiem-di-thac-dai-yem-moc-chau-chi-tiet-4038|Tháng 5–9 khi nhiều nước|Thác hai tầng đổ giữa vách đá, có lối đi bộ và cầu kính ngắn trong khu du lịch.
s|rung|50-100|Sáng có sương|Rừng thông quanh hồ nước, hợp cắm trại, đi dạo và nướng đồ ăn theo nhóm.
s|nui|0-50|Tháng 1–2 mùa hoa, tháng 5–6 mùa quả|Thung lũng trồng kín mận, hoa trắng vào đầu xuân, đầu hè hái quả tại vườn.
s|vuichoi|650 https://www.greensm.com/vn-vi/news/moc-chau-co-gi-dep|Ngày trời quang, ít gió|Cầu đi bộ sàn kính rất dài bắc qua thung lũng. Người sợ độ cao nên cân nhắc.
s|nui|?|Tháng 10–3, trời ráo|Đỉnh núi có vách đá phẳng nhô ra vực, sát biên giới Lào. Cần đăng ký với biên phòng và thuê người dẫn.
f|120-220|Thịt bê non chao nhanh trong dầu nóng, mềm và có lớp bì giòn, chấm tương gừng.
f|50-120|Cá suối ướp mắc khén, kẹp tre nướng than, xương mềm.
f|10-40|Sữa tươi, sữa chua, bánh sữa từ các trang trại bò trên cao nguyên.
f|70-150|Món người Thái nấu từ nội tạng bò hoặc dê, vị đắng và mùi mạnh, không phải ai cũng quen.
@mucangchai|Vùng núi cao với ruộng bậc thang dày và đẹp nhất nhì miền Bắc. Đẹp nhất lúc nước đổ và lúa chín. Nay thuộc Lào Cai.|Xe máy, hoặc xe ôm bản địa cho các đường dốc lên đồi. Ô tô chạy được trục đường chính.|Gạo nếp Tú Lệ, cốm, mật ong, táo mèo|Đường đèo dốc và đường bản rất trơn sau mưa. Mùa lúa chín đông nghịt, đặt phòng sớm. Không giẫm lúa.
s|nui|0-50|Cuối tháng 9 đến đầu tháng 10|Ruộng bậc thang tròn đồng tâm ôm quả đồi ở La Pán Tẩn. Đường lên dốc, nên đi xe ôm.
s|nui|free|Sáng sớm có mây|Đèo dài nối Tú Lệ với Mù Cang Chải, nhìn xuống thung lũng lúa. Mùa lúa hay có dù lượn.
s|nui|free|Tháng 5–6 và 9–10|Khu ruộng bậc thang được xếp hạng danh thắng quốc gia, do người Mông làm qua nhiều đời.
s|lang|free|Sáng|Bản người Thái nằm dưới chân đèo Khau Phạ, nhà sàn giữa ruộng, có chỗ ngủ tại nhà dân.
s|lang|free|Tháng 9–10|Thung lũng trồng nếp thơm, có suối nước nóng và cảnh giã cốm đầu thu.
s|nui|0-50|Cuối tháng 9, sáng hoặc chiều|Thửa ruộng uốn cong như vó ngựa trên sườn đồi ở Sáng Nhù. Đường lên hẹp, nên thuê xe của dân.
f|20-50|Nếp Tú Lệ hạt to, đồ chõ gỗ, dẻo và thơm, chấm muối vừng hoặc ăn với gà nướng.
f|30-80|Cốm xanh giã tay đầu mùa gặt, dẻo ngọt, ăn không hoặc xào. Giá theo gói nhỏ.
f|150-350|Gà của người Mông da và thịt đen, nướng mật ong hoặc hầm thuốc, thịt chắc.
f|50-120|Châu chấu bắt mùa gặt, rang giòn với lá chanh và ớt, nhắm rất bùi. Người dị ứng hải sản nên tránh.
@taxua|Xã núi cao ở Sơn La, nhiều người lên để săn mây. Có sống núi hẹp, nhà nghỉ nhìn ra thung lũng và chè cổ thụ.|Xe máy số hoặc ô tô tới trung tâm xã, các điểm xa hơn nên đi xe ôm của dân.|Chè Shan tuyết, táo mèo, mật ong|Đường lên rất dốc và nhiều sương, tránh chạy đêm. Mây không có mỗi ngày, xem dự báo trước.
s|nui|0-50|Bình minh, tháng 12–3|Sống núi hẹp uốn lượn, hai bên là vực và mây. Gió to, đi chậm và không đùa nghịch.
s|checkin|free|Hoàng hôn|Một cây đứng riêng trên triền cỏ nhìn ra thung lũng, điểm chụp ảnh gần trung tâm xã.
s|checkin|free|Bình minh|Mỏm đá nhô ra như đầu cá heo, hay có biển mây phía dưới. Chỗ đứng hẹp, không ra sát mép.
s|checkin|free|Sáng sớm hoặc cuối chiều, tháng 10–4|Khe núi giữa hai vách đá mở ra thung lũng mây, cách trung tâm xã khoảng 3 km. Mép vực không có lan can.
s|lang|free|Sáng|Xã xa hơn của người Mông, đường đi men sườn núi, có bản nhỏ và ruộng bậc thang.
f|20-50|Trà từ cây chè cổ thụ, búp có lông trắng, nước vàng, chát nhẹ rồi ngọt. Giá mỗi ấm.
f|150-350|Gà xương đen nuôi thả, nấu lẩu hoặc nướng mắc khén, thường đặt trước tại homestay.
f|50-120|Rượu ngâm quả táo mèo, chua chát và thơm. Uống rồi thì không lái xe đèo. Giá mỗi chai nhỏ.
f|100-200|Lợn nuôi thả trong bản, hấp hoặc nướng, bì dày giòn, chấm muối chẳm chéo.
@caobang|Tỉnh biên giới có thác Bản Giốc, hang động và các di tích cách mạng. Cảnh núi đá, sông xanh còn khá yên.|Ô tô hoặc xe máy, từ thành phố Cao Bằng tới thác khoảng hai tiếng trở lên.|Hạt dẻ Trùng Khánh, lạp sườn, miến dong, dao Phúc Sen|Khu vực sát biên giới nên mang giấy tờ tùy thân và không vượt mốc. Mùa mưa nước thác đục và đường dễ sạt.
s|thac|20-45 https://www.vietnamairlines.com/gr/vi/plan-book/travel/travel-guide/ban-gioc-waterfall|Tháng 8–10, buổi trưa nắng|Thác nhiều tầng trên sông Quây Sơn, ngay biên giới với Trung Quốc. Đi bè lại gần thác tính tiền riêng.
s|hang|40-80|Ngay trước hoặc sau khi xem thác|Hang dài gần thác Bản Giốc, nhũ đá nhiều hình dạng, lối đi có đèn. Trong hang mát và hơi trơn.
s|ditich|free https://vov.vn/du-lich/cao-bang-mien-phi-tham-quan-cac-khu-di-tich-quoc-gia-dac-biet-tu-ngay-47-post1312182.vov|Sáng|Nơi Chủ tịch Hồ Chí Minh ở khi về nước năm 1941, có hang Cốc Bó, bàn đá và con suối nước xanh ngọc.
s|ho|0-30|Mùa thu, sáng sớm|Cụm hồ trên núi thông nhau qua hang ngầm, mực nước lên xuống theo mùa. Yên tĩnh, hợp dã ngoại.
s|nui|free|Mùa khô, buổi chiều|Ngọn núi có lỗ thủng tròn xuyên qua thân, trước mặt là thảm cỏ và hồ cạn theo mùa.
s|lang|free|Sáng hoặc chiều|Làng người Tày với nhà sàn tường đá, gần thác Bản Giốc và động Ngườm Ngao. Có nhà cho ngủ lại.
f|25-45|Bánh cuốn nóng chan nước xương ngọt, thêm trứng, thịt băm và giò.
f|120-250|Vịt nhồi gia vị kiểu người Tày rồi quay than, da giòn, thịt thơm. Giá cho nửa con.
f|35-60|Bánh phở trộn thịt vịt quay, khoai sợi, lạc và nước sốt chua ngọt sánh.
f|80-180|Hạt dẻ to, vỏ có lông tơ, luộc hoặc rang, bùi và ngọt. Mùa vào khoảng tháng 9–10, giá theo cân.
@tamdao|Thị trấn nhỏ trên núi gần Hà Nội, mát mẻ và hay có sương. Hợp đi cuối tuần một đêm. Nay thuộc Phú Thọ.|Đi bộ trong thị trấn, lên các điểm cao bằng xe máy hoặc taxi.|Ngọn su su, mật ong, trà, rau rừng|Đường đèo cua gấp, sương dày về đêm. Cuối tuần giá phòng cao hơn ngày thường nhiều.
s|checkin|free|Sáng sớm có sương|Nhà thờ xây bằng đá thời Pháp nằm giữa thị trấn, sân trước nhìn xuống thung lũng.
s|thac|10-30|Tháng 5–9|Thác nước trong khe núi, đi xuống bằng nhiều bậc thang. Giữ sức để leo ngược lên.
s|checkin|0-60|Chiều, ngày quang|Cổng đá chụp ảnh với nền trời và thung lũng, cạnh quán cà phê nên có thể phải mua vé hoặc đồ uống.
s|nui|free|Sáng|Tháp trên đỉnh Thiên Thị, leo hơn nghìn bậc thang qua rừng. Đường vắng, mang nước uống.
s|checkin|free|Chiều tối|Đoạn phố nhìn ra thung lũng với các quán cà phê và đồ nướng, gió mát và sương bay ngang.
f|40-80|Ngọn su su non xào tỏi hoặc luộc chấm trứng, giòn ngọt.
f|150-300|Gà thả vườn nướng hoặc hấp, da vàng, chấm muối chanh. Giá nửa con.
f|120-250|Thịt lợn nuôi đồi, hấp, nướng hoặc xào lăn, bì giòn.
f|120-220|Bê, bò non thui tái chấm tương có hạt kiến đốt nồng thơm, ăn với lá sung.
@maichau|Thung lũng lúa của người Thái gần Hà Nội, hợp ngủ nhà sàn và đạp xe. Nhịp chậm, đi 2 ngày là vừa. Nay thuộc Phú Thọ.|Thuê xe đạp đi quanh các bản, đi xa hơn thì xe máy hoặc ô tô.|Khăn thổ cẩm, rượu cần, cơm lam, gạo nếp|Đèo Thung Khe hay có sương mù và xe tải. Giữ yên lặng ban đêm vì nhà sàn liền nhau.
s|lang|0-30|Sáng sớm hoặc chiều|Bản người Thái với nhà sàn sạch sẽ, khung dệt và ruộng lúa kề bên. Tối có múa xòe nếu đặt trước.
s|hang|0-30|Buổi chiều|Hang trên núi gần thị trấn, leo hơn nghìn bậc đá để tới. Nhìn từ cửa hang thấy cả thung lũng.
s|nui|free|Sáng, trời ráo|Đèo trên quốc lộ 6 với vách đá trắng, có chòi bán ngô, trứng nướng. Nhìn xuống thung lũng Mai Châu.
s|lang|0-30|Chiều|Bản nhỏ sát Bản Lác, ít khách hơn, cũng có nhà sàn cho ngủ và hàng thổ cẩm.
s|ho|100-300|Mùa thu, buổi sáng|Hồ chứa rộng trên sông Đà, đi thuyền qua các đảo và đền. Giá ước tính theo thuyền ghép.
s|rung|0-50|Tháng 5–6 và 9–10|Khu bảo tồn với ruộng bậc thang, guồng nước và bản người Thái. Thuộc Thanh Hóa, giáp Mai Châu.
f|15-35|Gạo nếp nướng trong ống tre, bóc lớp vỏ mỏng, chấm muối vừng. Giá mỗi ống.
f|120-220|Thịt lợn mán nướng xiên tre hoặc hấp lá chuối, ướp mắc khén thơm.
f|30-60|Nếp nhuộm màu bằng lá rừng, đồ chín dẻo, vừa đẹp vừa thơm.
f|60-130|Cá suối nhỏ gập đôi nướng than với gừng, sả, ăn cả xương mềm.
@dienbien|Nơi diễn ra trận Điện Biên Phủ năm 1954, các di tích nằm gần nhau trong thành phố. Xung quanh là cánh đồng Mường Thanh và bản người Thái.|Xe máy hoặc taxi trong thành phố. Đến bằng máy bay hoặc xe đường dài.|Gạo Điện Biên, chè, thịt gác bếp, chẳm chéo|Đường bộ từ Hà Nội rất dài và nhiều đèo. Mùa mưa tháng 6–8 dễ sạt lở.
s|ditich|?|Sáng sớm|Ngọn đồi then chốt của trận đánh, còn hầm, hào và hố bộc phá lớn. Đi bộ lên khá nhẹ.
s|baotang|?|Buổi sáng|Bảo tàng hình mũ nan, có bức tranh tròn khổng lồ tái hiện cả chiến dịch. Nên xem trước khi ra các di tích.
s|ditich|?|Sáng hoặc chiều|Sở chỉ huy của tướng De Castries, còn mái vòm và các phòng hầm giữa cánh đồng Mường Thanh.
s|checkin|free|Chiều|Tượng đồng lớn trên đồi D1, leo bậc thang lên nhìn toàn thành phố.
s|nui|free|Ban ngày, trời quang|Đèo dài nối Sơn La với Điện Biên, từng là đường tiếp vận cho chiến dịch. Xe chạy chậm vì nhiều cua.
s|ho|free|Mùa khô, buổi sáng|Hồ giữa rừng, có thuyền và bản người Thái quanh hồ. Đầu năm có hoa anh đào trên đảo.
f|20-50|Nếp trồng trên nương, đồ hai lần nên dẻo mà không dính tay, ăn với chẳm chéo.
f|80-180|Cá gập đôi nhồi gừng, sả, mắc khén rồi kẹp tre nướng than, món của người Thái.
f|150-300|Gà đen luộc hoặc nướng, chấm chẳm chéo, thịt chắc và thơm.
f|20-50|Bánh sắn hoặc nếp nhuộm màu, thái mỏng phơi khô, chiên phồng giòn. Giá mỗi túi.
@dalat|Thành phố cao nguyên mát quanh năm, nhiều rừng thông, hoa, thác và quán cà phê. Ban đêm lạnh.|Xe máy hoặc taxi, phố nhiều dốc. Ra Cầu Đất, Langbiang nên đi buổi sáng.|Mứt, atisô, hồng treo gió, dâu, cà phê|Mưa chiều thường gặp từ tháng 5 đến tháng 10. Mang áo ấm, cẩn thận dốc và sương mù.
s|ho|free|Sáng sớm hoặc chiều|Hồ giữa trung tâm, đi bộ hoặc đạp xe một vòng quanh bờ. Gần quảng trường và vườn hoa.
s|nui|50 https://junglebosstours.com/vi/kham-pha/blog-du-lich/dinh-langbiang-da-lat|Sáng, ngày quang|Núi gắn với truyện tình của chàng Lang và nàng Biang, đi bộ hoặc xe jeep lên. Tiền xe jeep tính riêng.
s|thac|30 https://vietnamdiscovery.com/vi/dalat/attractions/datanla-falls/|Sáng, mùa khô|Thác gần trung tâm trên đèo Prenn, nổi tiếng với máng trượt xuyên rừng. Giá chỉ là vé vào cổng, trò chơi tính riêng từ 60 nghìn.
s|checkin|50 https://mia.vn/cam-nang-du-lich/du-lich-da-lat-12034|Sáng sớm|Ga tàu cũ với mái nhọn và kính màu, có đầu tàu hơi nước. Có chuyến tàu ngắn đi Trại Mát tính vé riêng.
s|tamlinh|free|Sáng sớm|Thiền viện yên tĩnh trên đồi thông cạnh hồ Tuyền Lâm. Mặc đồ kín đáo và nói khẽ.
s|cho|free|Tối|Khu chợ trước chợ Đà Lạt với đồ nướng, sữa nóng, áo len. Đông người nên giữ ví và hỏi giá trước.
s|checkin|0-50|Bình minh|Đồi chè lâu năm phía đông thành phố, sáng sớm hay có mây và thấy tua-bin gió.
f|120-220|Gà ta nấu với lá é, măng và nấm, cay thơm nhẹ. Giá mỗi người khi ăn nhóm.
f|20-40|Bánh tráng nướng than phủ trứng, hành, thịt khô, phô mai, giòn và ăn liền.
f|35-60|Bánh đổ khuôn đất, chấm nước mắm xíu mại và hành, ăn buổi sáng lạnh rất hợp.
f|10-20|Sữa đậu xay nóng, thường ăn cùng bánh ngọt ở quán vỉa hè buổi tối.
@mangden|Thị trấn nhỏ giữa rừng thông ở Kon Tum cũ, mát và yên hơn Đà Lạt. Có hồ, thác và chùa trên đồi. Nay thuộc Quảng Ngãi.|Xe máy hoặc taxi. Từ sân bay Pleiku đi ô tô lên.|Sim rừng, rượu sim, mật ong, sâm dây, măng khô|Trời lạnh và hay mưa phùn, đêm xuống sâu. Đường đèo Violắc có sương, lái chậm.
s|ho|free|Sáng sớm có sương|Hồ giữa thị trấn, xung quanh là thông và hoa, có lối đi bộ và cà phê.
s|thac|20-40|Sáng, mùa khô đi dễ hơn|Thác đổ giữa rừng, có cầu treo và bậc thang xuống gần. Đá ướt dễ trượt.
s|tamlinh|free|Buổi sáng|Tượng Đức Mẹ không có bàn tay ở giữa rừng, nhiều người hành hương tới cầu nguyện. Giữ yên lặng.
s|tamlinh|free|Sáng|Ngôi chùa lớn trên đồi với mái ngói và tượng Phật, nhìn ra rừng thông.
s|rung|free|Sáng sớm hoặc chiều|Rừng thông dày ven đường và quanh các hồ, hợp đi bộ, chụp ảnh. Không đốt lửa.
s|tamlinh|free|Ngoài giờ lễ|Nhà thờ gỗ kết hợp kiểu Tây và nhà sàn Ba Na, nằm ở thành phố Kon Tum, cách Măng Đen khoảng một giờ xe.
f|150-300|Gà thả nướng than ăn với cơm nếp ống tre và muối ớt lá é. Giá cho nửa con đến một con.
f|80-150|Hàng chục loại lá rừng cuốn tôm, thịt, bì và nước chấm sánh từ nếp lên men.
f|150-300|Cá nuôi nước lạnh, nướng muối ớt hoặc nấu lẩu măng chua.
f|100-300|Rượu ủ trong ghè, uống bằng cần, dùng chung cả nhóm. Giá mỗi ghè, tùy cỡ.
@buonmathuot|Thủ phủ cà phê với văn hóa Ê Đê, M'Nông và nhiều thác lớn. Hợp nghỉ chậm và đi gia đình.|Taxi, xe máy trong thành phố, thuê ô tô đi Buôn Đôn, hồ Lắk.|Cà phê, mật ong, hạt mắc ca, ca cao|Tháng 5–10 mưa nhiều, thác chảy xiết, không tắm ở chỗ có biển cấm. Nên chọn nơi không cưỡi voi.
s|thac|30-60|Tháng 11–1 nước còn nhiều|Thác rộng trên sông Sêrêpôk, màn nước dày và có hang phía sau. Đi chung ngày với các thác gần đó.
s|baotang|50-150|Sáng hoặc chiều|Khối nhà cong lấy ý từ nhà dài, trưng bày dụng cụ rang xay cà phê khắp thế giới.
s|lang|50-150|Mùa khô, sáng|Vùng có nghề thuần dưỡng voi lâu đời, cầu treo bắc qua sông Sêrêpôk và mộ vua voi. Ưu tiên xem voi, không cưỡi.
s|ho|free|Hoàng hôn|Hồ nước ngọt lớn giữa núi, bên buôn Jun của người M'Nông. Có thuyền độc mộc thuê riêng.
s|lang|free|Chiều|Buôn Ê Đê ngay trong thành phố, đường sạch, nhà dài gỗ và vài quán cà phê vườn.
s|baotang|20-40|Trưa nắng hoặc ngày mưa|Tòa nhà mang dáng nhà dài, có chiêng, trang phục và hiện vật của các dân tộc Đắk Lắk.
f|25-45|Sợi bún to nhuộm màu hạt điều, nước riêu cua, trứng cút và rau cần.
f|20-50|Cà phê robusta rang đậm, pha phin, đắng và sánh, uống đen hoặc với sữa.
f|150-300|Gà thả nướng kẹp tre, chấm muối sả ớt, thường ăn với cơm lam. Giá mỗi con nhỏ.
f|40-90|Bánh tráng nóng xếp từng đĩa nhỏ, cuốn thịt nướng, trứng, chấm mắm nêm. Tính theo số đĩa.
@pleiku|Phố núi bazan của Gia Lai với hồ miệng núi lửa và đồi chè. Ít đông, trời mát về đêm.|Xe máy hoặc taxi, các điểm cách trung tâm vài đến vài chục cây số.|Cà phê, tiêu, bò một nắng, muối kiến vàng|Tháng 5–10 mưa nhiều, đường đất đỏ trơn. Mùa hoa dã quỳ vào khoảng tháng 11.
s|ho|10-20|Sáng sớm hoặc chiều|Hồ nước xanh trong miệng núi lửa cổ, có hàng thông dẫn ra chòi ngắm. Không tắm hồ.
s|nui|free|Tháng 11, mùa dã quỳ|Núi lửa đã tắt hình phễu, sườn phủ hoa dã quỳ và ruộng khoai. Đi bộ lên dốc đất.
s|tamlinh|free|Sáng|Ngôi chùa lớn có tháp cao, mái gỗ và sân rộng gần trung tâm. Mặc kín vai và gối.
s|checkin|free|Sáng sớm|Con đường hai bên là thông cổ thụ, gần Biển Hồ Chè. Xe qua lại nên chú ý khi chụp ảnh.
s|checkin|free|Buổi sáng|Đồi chè quanh hồ nước nhân tạo, gần chùa Bửu Minh, hợp đi dạo sớm.
s|checkin|free|Chiều tối|Quảng trường trung tâm có tượng đài Bác Hồ với các dân tộc Tây Nguyên, cạnh bảo tàng tỉnh.
f|40-60|Phở hai tô, một tô bánh khô trộn thịt băm, một tô nước với bò.
f|25-45|Bún với nước cua đồng ủ lên men, mùi rất nồng, kèm măng, bì giòn và trứng.
f|150-300|Thịt bò phơi một nắng, nướng rồi chấm muối làm từ kiến vàng rang, chua cay.
f|150-300|Gà nướng da giòn cùng ống cơm nếp nướng, kiểu Gia Rai, chấm muối é. Giá cho một con nhỏ.
@daknong|Vùng đất bazan có hồ Tà Đùng nhiều đảo và công viên địa chất núi lửa. Ít khách, cảnh còn hoang sơ. Nay thuộc Lâm Đồng.|Ô tô hoặc xe máy vì điểm chơi cách nhau xa, xe khách không tiện.|Bơ, tiêu, cà phê, mắc ca, khoai lang Nhật|Mùa mưa tháng 5–10 đường đất trơn và thác chảy mạnh. Hang núi lửa chỉ vào cùng người hướng dẫn.
s|ho|0-100|Sáng sớm, tháng 9–12|Hồ thủy điện có hàng chục đảo nhỏ, ngắm từ các đồi cao hoặc đi thuyền. Giá tùy điểm ngắm và thuyền.
s|thac|0-30|Cuối mùa mưa, trời ráo|Thác đổ từ vách đá bazan cột, gần Gia Nghĩa. Lối xuống nhiều bậc, đá ẩm.
s|hang|?|Mùa khô, đặt trước|Hệ thống hang hình thành từ dung nham, có dấu tích người tiền sử. Phải đăng ký tham quan với công viên địa chất.
s|thac|0-40|Mùa khô|Thác cao đổ giữa rừng ở Tuy Đức, quanh thác có hồ tắm và lối đi bộ.
f|120-250|Cá da trơn sông Sêrêpôk, nướng, nấu lẩu măng chua hoặc om chuối đậu.
f|20-40|Cơm nếp nướng ống lồ ô, dẻo và thơm mùi tre, ăn kèm thịt nướng.
f|60-120|Món người M'Nông, lá bép, cà đắng, cá hoặc thịt nấu rồi giã nhuyễn trong ống tre.
f|40-90|Cà rừng quả nhỏ vị đắng, om với cá khô hoặc thịt ba chỉ, càng ăn càng ngọt hậu.
@tayninh|Tỉnh có núi cao nhất Nam Bộ và trung tâm đạo Cao Đài. Đi trong ngày từ TP. Hồ Chí Minh được.|Xe máy, taxi hoặc ô tô. Lên núi Bà Đen bằng cáp treo hoặc đường bộ.|Muối tôm, bánh tráng, mãng cầu Bà Đen|Rằm tháng giêng và đầu năm rất đông khách lên núi. Trời nắng nóng, mang nước. Vào Tòa Thánh bỏ giày, giữ yên lặng.
s|nui|250-400 https://sunparadiseland.com/SunParadiseLandTayNinh/tin-tuc/cap-nhat-gia-ve-nui-ba-den-2026-moi-nhat-de-du-khach-nam-bat-23464|Sáng sớm, ngày quang|Núi cao nhất Nam Bộ với chùa Bà, tượng Phật Bà trên đỉnh. Giá là cáp treo khứ hồi, tùy tuyến, còn leo bộ thì đỡ tốn hơn.
s|tamlinh|free|Giờ lễ trưa|Công trình nhiều màu với cột rồng và Thiên Nhãn. Khách được xem lễ từ lầu trên, mặc đồ kín đáo.
s|ho|free|Hoàng hôn|Hồ chứa nước rất rộng, bờ cỏ thoáng hợp cắm trại và ngắm chiều. Không bơi ở chỗ sâu.
s|rung|?|Mùa khô, sáng|Rừng khộp và trảng cỏ gần biên giới Campuchia, có nhiều chim. Cần liên hệ trước với ban quản lý.
s|nui|free|Mùa khô, buổi sáng|Thung lũng đá giữa các núi cạnh Bà Đen, có hồ nước và lối đi bộ. Mang giày bám tốt.
f|15-40|Bánh tráng phơi sương mềm dẻo, cuốn thịt luộc và rau rừng, hoặc trộn muối tôm.
f|40-70|Sợi bánh canh gạo, nước giò heo trong, ăn kèm rau rừng và bánh tráng.
f|20-60|Muối rang với tôm và ớt, chấm trái cây hoặc trộn bánh tráng. Giá mỗi hũ.
f|120-250|Thịt bò non mềm, hấp, nướng hoặc nhúng giấm, cuốn bánh tráng rau rừng.
@langson|Cửa ngõ biên giới phía bắc với núi Mẫu Sơn, hang chùa ngay trong phố và các chợ hàng hóa. Gần Hà Nội, đi 2 ngày là vừa.|Trong thành phố đi xe máy, taxi. Lên Mẫu Sơn cần ô tô khỏe hoặc tay lái vững.|Vịt quay, lạp sườn, hoa hồi, rượu Mẫu Sơn, na|Mẫu Sơn mùa đông rất rét, có năm băng giá, đường trơn. Gần biên giới mang giấy tờ và chỉ qua lại ở cửa khẩu.
s|nui|free|Mùa đông ngắm mây, hè tránh nóng|Dãy núi cao có biệt thự Pháp cũ, bản người Dao và nhiều đoạn nhìn ra biển mây. Đường lên nhiều cua.
s|hang|20-50|Sáng|Hang có chùa bên trong, tượng Phật tạc vào vách đá và hồ nước nhỏ. Từ đây nhìn được núi Nàng Tô Thị.
s|hang|20-50|Sáng hoặc chiều|Hang có suối Ngọc Tuyền chảy qua, thờ Tam giáo, vách còn bia khắc của Ngô Thì Sĩ. Gần động Tam Thanh.
s|ditich|free|Chiều|Đoạn tường đá cũ trên núi cạnh phố, leo bậc thang lên nhìn thành phố. Nên đi cùng Tam Thanh.
s|ditich|free|Trên đường từ Hà Nội lên|Thung lũng hẹp giữa núi đá, nơi nghĩa quân Lam Sơn chém tướng Liễu Thăng năm 1427. Có tượng đài và nhà trưng bày.
s|cho|free|Sáng|Chợ nhiều tầng bán đồ gia dụng, quần áo, đồ điện tử. Nên trả giá và kiểm tra hàng trước khi lấy.
s|tamlinh|free|Ngày thường, buổi sáng|Ngôi đền thờ Mẫu gần cửa khẩu, đông nhất đầu năm. Giữ đồ cá nhân cẩn thận.
f|150-280|Vịt nhồi lá mắc mật, phết mật ong rồi quay than, da giòn, thơm đặc trưng. Giá nửa con.
f|80-180|Thịt ba chỉ hấp cách thủy rất lâu với khoai môn và gia vị, mềm tan, ăn với xôi hoặc cơm.
f|20-45|Bột nếp nhân thịt vịt chiên phồng, ăn nóng với nước chấm và đu đủ, hợp ngày lạnh.
f|40-90|Na trồng trên núi đá, quả to, ngọt, mùa khoảng tháng 7–9. Giá mỗi cân.
@laichau|Vùng núi cao Tây Bắc còn ít khách, có bản người Mông làm du lịch, đỉnh núi để leo và đồi chè rộng.|Ô tô hoặc xe máy, các điểm cách nhau vài chục cây số đường đèo. Hay đi tiếp từ Sa Pa qua đèo Ô Quy Hồ.|Chè, mắc ca, gạo Séng Cù, thịt gác bếp|Mưa nhiều tháng 6–8, dễ sạt lở. Leo núi cao phải có người dẫn đường và đăng ký.
s|lang|0-30|Mùa xuân có hoa địa lan, hoa đào|Bản người Mông sạch sẽ trên sườn núi, có nhà nghỉ trong dân, chợ phiên và lối đi bộ lên thác.
s|nui|free|Tháng 9–3, sáng sớm|Cao nguyên mát lạnh cách thành phố Lai Châu khoảng 60 km, có chợ phiên và bản người Dao, Mông.
s|hang|20-60|Mùa khô, buổi sáng|Cụm hang gần thành phố với các động Thiên Môn, Thiên Đường nhiều nhũ đá. Đường vào quanh co.
s|nui|?|Tháng 10–4, hoa đỗ quyên mùa xuân|Đỉnh cao trên 3.000 m, leo xuyên rừng thường mất vài ngày. Đi theo đoàn có người dẫn đường bản địa.
s|checkin|free|Sáng sớm|Đồi chè trải dài hai bên quốc lộ 32, dễ dừng chụp ảnh. Hỏi chủ vườn trước khi vào luống.
s|checkin|free|Tháng 9–10 khi lúa chín|Một trong những cánh đồng rộng nhất Tây Bắc, bằng phẳng giữa núi, gần Than Uyên.
f|25-50|Nếp nương nhuộm tím bằng lá khẩu cắm, đồ chõ gỗ, dẻo thơm, chấm muối vừng.
f|60-130|Cá bống suối ướp gia vị, gói lá dong vùi tro nóng, thịt chắc và thơm khói.
f|80-160|Thịt trâu hoặc bò thái mỏng trộn gia vị, nướng trong ống tre, món của người Thái.
f|40-80|Rau dớn mọc ven suối chần rồi trộn lạc, rau thơm, chanh, giòn và hơi chua.
@thainguyen|Vùng chè nổi tiếng nhất miền Bắc, có hồ Núi Cốc và chiến khu Định Hóa. Gần Hà Nội, hợp đi 1–2 ngày.|Xe máy, taxi hoặc ô tô. Từ Hà Nội có xe khách và đường cao tốc.|Chè Tân Cương, bánh chưng Bờ Đậu, miến Việt Cường|Mùa mưa tháng 6–8 có thể ngập và sạt lở vùng núi. Mua chè nên thử trước vì giá chênh nhau nhiều.
s|ho|50-150|Mùa thu, buổi sáng|Hồ nhân tạo nhiều đảo, gắn với truyện nàng Công chàng Cốc, có thuyền và khu vui chơi. Giá tùy dịch vụ.
s|checkin|free|Sáng sớm|Những nương chè phía tây thành phố, xem hái và sao chè, ngồi uống tại nhà vườn.
s|baotang|10-30|Sáng, ngày mưa cũng hợp|Bảo tàng về 54 dân tộc với nhà cửa, trang phục, nhạc cụ, nằm ngay trung tâm thành phố.
s|ditich|free|Mùa khô, buổi sáng|Chiến khu thời chống Pháp, nơi Chủ tịch Hồ Chí Minh từng ở và làm việc, có lán, rừng và nhà trưng bày.
s|hang|20-50|Mùa hè|Hang đá trên núi ở Võ Nhai, leo bậc thang dốc, dưới chân là dòng suối trong để ngâm chân.
f|20-50|Trà xanh búp cong, hương cốm, vị chát nhẹ rồi ngọt sâu. Giá mỗi ấm, chè gói bán theo lạng.
f|40-80|Bánh chưng làng nghề gói tay, nếp dẻo, nhân đậu thịt, dùng gạo nếp vùng cao. Giá mỗi chiếc.
f|15-30|Cơm nếp nướng ống nứa của người Tày ở Định Hóa, thơm dẻo, chấm muối lạc. Giá mỗi ống.
f|30-60|Nem thịt lợn trộn bì và thính gói lá, lên men chua nhẹ, ăn kèm lá đinh lăng.
@hanoi|Thủ đô nghìn năm với phố cổ, hồ, chùa và bảo tàng nằm gần nhau. Ăn vặt ngon và rẻ.|Đi bộ trong phố cổ, đi xe buýt, đường sắt trên cao hoặc xe công nghệ cho chỗ xa.|Ô mai, cốm, trà sen, lụa Vạn Phúc|Mùa hè nóng ẩm, mùa đông rét và có ngày không khí kém. Khi qua đường đi đều bước. Hỏi giá trước khi đi xích lô.
s|ho|free|Sáng sớm, tối cuối tuần|Hồ giữa trung tâm với Tháp Rùa và cầu Thê Húc. Cuối tuần quanh hồ thành phố đi bộ. Vào đền Ngọc Sơn mua vé riêng.
s|pho|free|Sáng sớm hoặc tối|Khu phố buôn bán cũ, mỗi phố từng gắn với một nghề. Đi bộ ngắm nhà ống, ăn vặt, uống bia hơi.
s|ditich|70 https://thoibaotaichinhvietnam.vn/tang-phi-tham-quan-nhieu-danh-lam-thang-canh-di-tich-lich-su-tai-ha-noi-140982.html|Sáng ngày thường|Trường đại học đầu tiên của nước ta, có Khuê Văn Các và hàng bia tiến sĩ. Mùa thi rất đông học sinh.
s|ditich|free|Sáng sớm|Nơi giữ thi hài Chủ tịch Hồ Chí Minh bên quảng trường Ba Đình. Xếp hàng, mặc kín đáo, không chụp ảnh bên trong.
s|ditich|100 https://thoibaotaichinhvietnam.vn/tang-phi-tham-quan-nhieu-danh-lam-thang-canh-di-tich-lich-su-tai-ha-noi-140982.html|Buổi sáng|Di sản thế giới với Đoan Môn, điện Kính Thiên, hầm chỉ huy và khu khảo cổ gần kề.
s|ho|free|Hoàng hôn|Hồ lớn nhất nội thành, có chùa Trấn Quốc, đường ven hồ để đạp xe và nhiều quán cà phê.
s|checkin|free|Chiều tối|Nhà hát kiểu Pháp đầu thế kỷ 20 ở phố Tràng Tiền. Ngắm bên ngoài miễn phí, vào trong cần vé xem diễn.
s|ditich|50 https://thoibaotaichinhvietnam.vn/tang-phi-tham-quan-nhieu-danh-lam-thang-canh-di-tich-lich-su-tai-ha-noi-140982.html|Sáng sớm ngày thường|Nhà tù thời Pháp nay là bảo tàng, kể chuyện tù chính trị và phi công Mỹ. Nên thuê máy thuyết minh.
f|45-90|Bánh phở mềm, nước xương trong, thịt bò hoặc gà, thêm hành và chanh. Ăn sáng là hợp nhất.
f|45-80|Chả nướng than thả trong nước mắm đu đủ, ăn với bún và rau thơm, kèm nem rán.
f|120-200|Cá lăng ướp nghệ, rán trên chảo với thì là và hành, ăn với bún, lạc, mắm tôm.
f|30-50|Cà phê đậm phủ lớp kem trứng đánh bông, béo ngọt, uống nóng hoặc lạnh.
@hcm|Thành phố lớn nhất nước, sôi động ngày đêm, mạnh về ăn uống, mua sắm và lịch sử cận đại.|Metro số 1, xe buýt, xe công nghệ. Trung tâm Quận 1 cũ đi bộ được.|Cà phê, bánh kẹo, mứt dừa, hàng thủ công|Nóng quanh năm, mưa rào chiều từ tháng 5 đến tháng 11. Cầm điện thoại chắc tay ngoài đường.
s|ditich|40-65 https://vnexpress.net/cam-nang-du-lich-dinh-doc-lap-5068174.html|Buổi sáng|Dinh tổng thống cũ, gắn với ngày 30/4/1975. Xem phòng họp, hầm chỉ huy và xe tăng ngoài sân. Giá tùy có kèm khu trưng bày.
s|tamlinh|free|Sáng sớm|Nhà thờ gạch đỏ kiểu Pháp ở trung tâm, đối diện Bưu điện thành phố. Đang trùng tu lâu năm nên chủ yếu ngắm bên ngoài.
s|cho|free|Sáng hoặc chiều|Chợ lâu đời có tháp đồng hồ, bán vải, quà và đồ ăn. Trả giá nhẹ nhàng trước khi mua.
s|baotang|40 https://www.vietnamairlines.com/at/vi/plan-book/travel/travel-guide/museum-in-ho-chi-minh|Sáng|Ảnh và hiện vật chiến tranh, máy bay và xe tăng ngoài sân. Nhiều hình ảnh nặng, cân nhắc với trẻ nhỏ.
s|pho|free|Tối|Phố đi bộ rộng từ Ủy ban nhân dân ra sông Sài Gòn, có nhạc đường phố và chung cư cà phê.
s|ditich|35-110|Sáng, mùa khô|Mạng đường hầm dưới đất thời chiến, khách được chui thử một đoạn. Hai khu Bến Đình và Bến Dược có giá khác nhau.
s|cho|free|Sáng|Khu người Hoa với chợ Bình Tây, hội quán, tiệm thuốc và quán ăn. Dịp Trung thu phố đèn lồng rất đông.
s|checkin|free|Hoàng hôn|Tòa nhà cao nhất thành phố, bên dưới là trung tâm mua sắm và công viên ven sông. Đài ngắm cảnh mua vé riêng.
f|40-90|Cơm nấu gạo tấm với sườn nướng, bì, chả trứng, chan nước mắm ngọt.
f|45-80|Sợi hủ tiếu dai, nước hầm xương và tôm khô, có thịt, gan, tôm, ăn nước hoặc khô.
f|20-60|Bánh giòn kẹp pa-tê, chả, thịt nguội hoặc thịt nướng, đồ chua và ớt.
f|50-130|Nhiều loại ốc xào me, nướng mỡ hành, rang muối, ăn vỉa hè buổi tối. Giá mỗi đĩa.
@haiphong|Thành phố cảng gần Hà Nội, nổi tiếng nhờ các món ăn. Đi trong ngày bằng tàu hỏa rất tiện.|Đi bộ trong trung tâm, xe công nghệ cho chỗ xa. Đồ Sơn cách khoảng nửa giờ xe.|Bánh đa cua khô, chí chương, mắm Cát Hải|Mùa hoa phượng khoảng tháng 5–6. Cuối tuần các quán nổi tiếng đông, nên đi sớm.
s|checkin|free|Chiều tối|Nhà hát kiểu Pháp ở quảng trường trung tâm, mùa hè quanh đó có hoa phượng đỏ.
s|pho|free|Chiều mát|Dãy vườn hoa và hồ nối nhau giữa thành phố, có nhà kèn và quán hoa cũ. Đi bộ là hợp.
s|cho|free|Sáng|Chợ dân sinh đông vui với khu ăn vặt và đồ cũ, thử bánh bèo, giá bể xào, chè.
s|bien|free|Tháng 5–8|Bãi biển lâu đời gần thành phố, nước hơi đục, hợp ngắm cảnh và ăn hải sản. Có biệt thự Bảo Đại.
s|baotang|10-30|Trưa hoặc ngày mưa|Tòa nhà kiểu Gothic thời Pháp, kể chuyện thành phố cảng và trận Bạch Đằng.
s|tamlinh|free|Sáng|Chùa cổ giữa phố, có vườn cây, hồ và gác chuông. Ăn mặc lịch sự khi vào.
f|35-60|Bánh đa đỏ sợi dẹt, riêu cua đồng, chả lá lốt, rau muống, nước ngọt đậm.
f|4-10|Bánh mì que nhỏ nhân pa-tê, quết chí chương cay, nướng giòn. Giá mỗi chiếc.
f|45-90|Nem vuông cỡ lớn, nhân cua bể và thịt, hay ăn với bún chả hoặc bánh đa cua.
f|20-40|Cùi dừa non, thạch, trân châu trong nước cốt dừa, mát ngọt.
@hue|Cố đô triều Nguyễn bên sông Hương, có hoàng thành, lăng vua và chùa cổ. Món ăn nhỏ, nhiều vị cay và cầu kỳ.|Xe đạp, xe máy hoặc taxi. Đi lăng bằng xe máy, hoặc thuyền tới vài điểm ven sông.|Mè xửng, tôm chua, trà cung đình, nón bài thơ|Mưa nhiều và có thể ngập vào khoảng tháng 10–12. Hè rất nóng. Vào điện thờ mặc kín vai, kín gối.
s|ditich|200 https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/159764/VanBanGoc_22.2022.NQ.HDND.signed.pdf|Sáng sớm hoặc sau 15 giờ|Hoàng thành của nhà Nguyễn với Ngọ Môn, điện Thái Hòa và khu Tử Cấm Thành. Khu rất rộng, dành ít nhất nửa buổi.
s|tamlinh|free|Hoàng hôn|Chùa bên bờ sông Hương với tháp Phước Duyên bảy tầng. Có thể tới bằng xe hoặc thuyền rồng.
s|ditich|150 https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/159764/VanBanGoc_22.2022.NQ.HDND.signed.pdf|Sáng sớm|Lăng pha kiểu Á và Âu, bên trong khảm sành sứ và kính rất tinh xảo. Nhiều bậc thang.
s|ditich|150 https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/159764/VanBanGoc_22.2022.NQ.HDND.signed.pdf|Sáng hoặc chiều|Khu lăng như công viên với hồ sen, nhà thủy tạ và rừng thông, vua từng ra đây nghỉ và làm thơ.
s|ditich|150 https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/159764/VanBanGoc_22.2022.NQ.HDND.signed.pdf|Buổi sáng|Lăng bố trí đối xứng theo một trục, có hồ, cổng và sân chầu giữa rừng. Xa trung tâm nhất trong ba lăng hay đi.
s|checkin|free|Hoàng hôn, buổi tối|Dòng sông chảy giữa thành phố, có lối đi bộ hai bờ và cầu Trường Tiền. Thuyền nghe ca Huế tính vé riêng.
s|cho|free|Sáng|Chợ lớn cạnh sông, bán mắm, nón lá, đồ sành và có khu ăn uống bên trong. Nên hỏi giá trước.
s|ho|free|Hoàng hôn|Vùng đầm phá nước lợ rất rộng, xem ngư dân đặt nò sáo, ăn hải sản và đi thuyền. Tiền thuyền tính riêng.
f|35-70|Sợi bún to, nước hầm bò với sả và mắm ruốc, kèm giò heo, chả cua, ớt sa tế.
f|15-35|Cơm nguội trộn hến xào, tóp mỡ, rau thơm, đậu phộng, mắm ruốc, chan nước hến cay.
f|30-70|Ba loại bánh bột nhỏ với tôm cháy, chấm nước mắm ngọt. Giá cho một phần thập cẩm.
f|10-30|Nhiều loại chè nấu từ hạt sen, bắp, đậu, khoai môn, có cả chè bột lọc bọc heo quay.
@hoian|Phố cổ bên sông Hoài với nhà gỗ, hội quán và đèn lồng. Gần đó có biển, làng rau và rừng dừa nước. Nay thuộc Đà Nẵng.|Đi bộ trong phố cổ, đạp xe ra biển và làng rau. Xe máy không được vào phố cổ theo khung giờ.|Đèn lồng, đồ may đo, bánh đậu xanh, tương ớt|Mưa lũ thường vào tháng 10–11, phố thấp có thể ngập. Tối và ngày rằm rất đông.
s|ditich|80 https://hoianheritage.danang.gov.vn/en/news/news-events/announcement-of-the-visiting-in-hoi-an-ancient-town-125.html|Sáng sớm|Cây cầu gỗ có mái và miếu nhỏ, do người Nhật góp tiền dựng từ mấy thế kỷ trước. Vào bên trong dùng vé phố cổ.
s|pho|80 https://hoianheritage.danang.gov.vn/en/news/news-events/announcement-of-the-visiting-in-hoi-an-ancient-town-125.html|Sáng sớm và buổi tối|Những dãy nhà gỗ, tường vàng, hội quán và xưởng thủ công. Vé cho vào 3 điểm, khách nước ngoài 120 nghìn vào 5 điểm.
s|ditich|80 https://hoianheritage.danang.gov.vn/en/news/news-events/announcement-of-the-visiting-in-hoi-an-ancient-town-125.html|Sáng|Hội quán người Hoa với cổng nhiều màu, thờ bà Thiên Hậu, trong có mô hình thuyền và vòng hương lớn. Dùng vé phố cổ.
s|rung|100-250|Sáng sớm hoặc chiều|Ngồi thúng len trong rừng dừa nước ở Cẩm Thanh, xem múa thúng và câu cua. Giá ước tính mỗi người.
s|bien|free|Sáng hoặc chiều, tháng 4–8|Bãi biển cách phố cổ vài cây số, có ghế nằm và quán ăn sát cát. Đạp xe ra được.
s|lang|0-50|Sáng sớm|Làng trồng rau thơm bằng rong biển, có thể xem tưới rau hoặc học nấu ăn. Lớp nấu ăn tính tiền riêng.
s|ditich|100-150 https://vnexpress.net/tang-gia-ve-tham-quan-thanh-dia-my-son-5161568.html|Sáng sớm|Cụm đền tháp Chăm giữa thung lũng, di sản thế giới. Giá cho khách Việt Nam: vé 100 nghìn, tăng lên 150 nghìn từ ngày 2/4/2027.
f|35-60|Sợi mì vàng dai, thịt xá xíu, tóp mì giòn, ít nước sốt và rau Trà Quế.
f|25-50|Bánh giòn, pa-tê, thịt, trứng, rau thơm và nước sốt riêng từng quán.
f|40-70|Cơm vàng nấu nước luộc gà, gà xé trộn hành và rau răm, kèm đu đủ bào.
f|50-90|Bánh bột gạo mỏng gói nhân tôm hoặc thịt, hấp, rắc hành phi, hình như bông hồng trắng.
@ninhbinh|Vùng núi đá vôi ngập nước với hang xuyên thủy, cố đô và chùa lớn. Gần Hà Nội nên đi 1–3 ngày đều hợp.|Thuê xe máy hoặc đạp xe, các điểm chính cách nhau 5–20 km. Có taxi từ ga.|Cơm cháy, rượu Kim Sơn, đồ cói, mắm tép|Mùa lễ hội đầu năm rất đông. Đi thuyền mang mũ và áo mưa, chùa đền mặc kín đáo.
s|hang|300 https://vietnamdiscovery.com/vi/ninh-binh/attractions/trang-an-complex/|Sáng sớm hoặc đầu giờ chiều|Ngồi thuyền chèo tay qua hang xuyên núi và đền cổ, di sản thế giới. Có vài tuyến, mỗi tuyến khoảng 2–3 giờ.
s|hang|250 https://vietnamdiscovery.com/vi/ninh-binh/attractions/tam-coc-bich-dong/|Tháng 5–6 khi lúa chín|Đi thuyền trên sông Ngô Đồng qua ba hang, hai bên là lúa. Bích Động là chùa cổ trên núi gần đó. Vé chung cả tuyến, thêm xe điện là 350 nghìn.
s|nui|80-150|Sáng sớm hoặc hoàng hôn|Leo khoảng 500 bậc đá lên đỉnh có tượng rồng, nhìn xuống Tam Cốc. Bậc dốc, mang nước và giày tốt.
s|ditich|20-40|Sáng hoặc chiều|Kinh đô của nhà Đinh và Tiền Lê, nay còn đền thờ vua Đinh và vua Lê giữa vùng núi đá.
s|tamlinh|free|Ngày thường, buổi sáng|Quần thể chùa rất lớn với hành lang La Hán và tượng Phật đồng. Vào chùa miễn phí, xe điện và bảo tháp tính tiền riêng.
s|ho|100-200|Chiều muộn, tháng 11–3|Vùng đất ngập nước yên tĩnh, đi thuyền nan ngắm chim và voọc mông trắng trên vách đá. Giá ước tính gồm thuyền.
s|rung|60 https://sunparadiseland.com/SunParadiseLandHaNam/tin-tuc/gia-ve-cuc-phuong-2026-moi-nhat-cap-nhat-chi-tiet-tu-a-z-37113|Tháng 4–5 mùa bướm|Rừng già với cây cổ thụ, động người xưa và trung tâm cứu hộ thú. Đi cả ngày, giá chưa gồm dịch vụ.
f|40-100|Cơm ép khô chiên giòn, ăn với nước sốt tim cật hoặc thịt dê.
f|120-250|Dê thả núi đá, tái chanh cuốn lá, nướng hoặc hấp sả, chấm tương gừng.
f|40-70|Miến dai với lươn chiên giòn hoặc mềm, nước xương lươn, hành phi, rau răm.
f|40-90|Nem thịt lợn nạc thái nhỏ trộn bì, ủ chua, ăn kèm lá sung và tương ớt. Giá mỗi gói.
@bacninh|Cái nôi dân ca quan họ với nhiều chùa cổ, đình đền và làng nghề. Gần Hà Nội, đi trong ngày được.|Ô tô hoặc xe máy vì các chùa nằm rải rác ở nhiều xã.|Tranh Đông Hồ, bánh phu thê, gốm Phù Lãng, rượu Làng Vân|Hội Lim và các hội làng vào tháng giêng âm lịch rất đông. Mặc kín đáo khi vào chùa.
s|tamlinh|free|Sáng|Đền thờ tám vị vua nhà Lý ở Đình Bảng, có thủy đình giữa hồ và chạm khắc gỗ. Hội vào tháng ba âm lịch.
s|tamlinh|free|Buổi sáng|Một trong những trung tâm Phật giáo sớm nhất nước ta, có tháp Hòa Phong và tượng Pháp Vân.
s|tamlinh|free|Chiều|Chùa cổ bên sông Đuống, nổi tiếng với tượng Quan Âm nghìn mắt nghìn tay bằng gỗ và tháp đá.
s|tamlinh|free|Sáng sớm|Chùa trên sườn núi với hàng linh thú đá thời Lý và tượng Phật A Di Đà bằng đá.
s|lang|0-50|Ngày trong tuần|Làng in tranh dân gian trên giấy điệp, xem nghệ nhân khắc ván, tự in một bức và mua tranh.
s|lang|free|Tháng giêng âm lịch|Làng quan họ gốc có đền thờ Vua Bà và giếng cổ. Muốn nghe hát ngoài mùa hội nên liên hệ trước.
f|20-50|Bánh bột nếp trong, nhân đậu xanh dừa, dẻo giòn, gói thành cặp. Giá mỗi cặp nhỏ.
f|30-80|Nem thính từ thịt và bì lợn, vo tròn gói lá, ăn với lá sung, lá đinh lăng.
f|10-30|Bánh nếp trộn rau khúc, nhân đậu thịt hoặc hành mỡ, hấp nóng thơm.
f|200-500|Giống gà quý của làng Hồ, chân to và thịt chắc, thường luộc hoặc hấp. Hiếm nên phải đặt trước.
@phutho|Đất tổ với Đền Hùng, quanh đó là đồi chè, rừng và đầm nước. Hợp đi cuối tuần từ Hà Nội.|Xe máy hoặc ô tô. Đền Hùng gần Việt Trì, Xuân Sơn và Long Cốc ở xa hơn.|Thịt chua, chè, bưởi Đoan Hùng, mì gạo Hùng Lô|Giỗ Tổ mùng 10 tháng 3 âm lịch rất đông. Mặc lịch sự khi lên đền, leo bậc thang nên mang nước.
s|tamlinh|0-30|Sáng sớm, ngày thường|Khu đền thờ các vua Hùng trên núi Nghĩa Lĩnh, từ Đền Hạ, Đền Trung lên Đền Thượng, qua nhiều bậc đá.
s|baotang|0-30|Sau khi xuống đền|Trưng bày trống đồng, công cụ và câu chuyện thời Hùng Vương, nằm trong khu di tích.
s|rung|20-60|Mùa khô, buổi sáng|Rừng trên núi đá vôi với hang động, suối và bản người Dao, người Mường. Có chỗ ngủ nhà dân.
s|checkin|free|Bình minh có sương|Những đồi chè tròn như bát úp nối nhau ở Tân Sơn, sáng sớm sương phủ rất đẹp.
s|ho|50-200|Mùa thu, trời mát|Đầm nước lớn nhiều ngách và đảo nhỏ ở Hạ Hòa, đi thuyền ngắm cảnh. Giá ước tính tiền thuyền.
f|40-90|Thịt lợn nướng tái ủ thính trong ống hoặc hộp, chua nhẹ, cuốn lá sung chấm tương ớt.
f|15-35|Bánh bột gạo hình cái tai, nhân thịt, hấp chín rồi chấm nước mắm.
f|20-50|Quả cọ om nước ấm tới mềm, béo bùi, chấm muối vừng hoặc nước mắm.
f|25-60|Lá sắn non vò muối chua, nấu cá, xào tóp mỡ hoặc nấu xương.
@quangtri|Vùng đất giới tuyến thời chiến với thành cổ, địa đạo và nghĩa trang lớn. Có cả biển sạch và làng quê yên.|Thuê ô tô hoặc xe máy theo ngày từ Đông Hà, hoặc đi tour từ Huế.|Cao lá vằng, tiêu Cùa, nem chợ Sãi, cà phê Khe Sanh|Gió Lào nóng khô vào mùa hè, bão lũ khoảng tháng 9–11. Không rời lối đi vì còn nguy cơ bom mìn cũ.
s|ditich|?|Sáng sớm|Nơi diễn ra trận đánh 81 ngày đêm năm 1972, nay là công viên tưởng niệm và bảo tàng. Giữ yên lặng.
s|ditich|30-60|Sáng|Làng dưới lòng đất để tránh bom, có giếng, phòng ở và cửa ra biển. Lối đi thấp và ẩm.
s|ditich|?|Chiều|Cây cầu từng chia đôi hai miền trên sông Bến Hải, có cột cờ và nhà trưng bày. Đi bộ qua cầu được.
s|tamlinh|free|Sáng|Nơi yên nghỉ của hơn mười nghìn liệt sĩ đường Trường Sơn, trên đồi thông. Ăn mặc trang nghiêm.
s|bien|free|Tháng 5–8|Bãi biển nhỏ kín gió ở cửa sông Bến Hải, cát mịn, hợp nghỉ trưa sau khi xem địa đạo.
s|ditich|?|Mùa khô, buổi sáng|Căn cứ Khe Sanh cũ, còn đường băng, hầm, máy bay và nhà trưng bày giữa đồi cà phê.
f|30-50|Sợi cháo cắt tay như bánh canh, cá lóc xào nghệ, hành tăm, vị cay nồng.
f|25-50|Bánh ướt mỏng cuốn thịt heo luộc và rau thơm, chấm mắm pha của làng Phương Lang.
f|15-35|Bún trộn hến xào, lạc và rau, chan nước hến ngọt, món quê của làng Mai Xá.
f|120-250|Thịt trâu xào hoặc nướng với lá trơng cay thơm như tiêu, ăn cùng bánh tráng.
@namdinh|Đất phát tích nhà Trần, nhiều đền, phủ, chùa và nhà thờ lớn. Thành phố nổi tiếng về phở bò, gần đó có bãi biển và vườn chim. Nay thuộc Ninh Bình.|Xe máy hoặc ô tô vì điểm chơi rải khắp các xã. Tàu hỏa từ Hà Nội dừng ở ga Nam Định.|Kẹo Sìu Châu, bánh nhãn Hải Hậu, nước mắm Sa Châu|Lễ khai ấn đền Trần rằm tháng giêng và hội Phủ Dầy tháng ba âm lịch rất đông. Mặc kín đáo ở đền, nhà thờ.
s|tamlinh|free|Ngày thường, buổi sáng|Khu đền thờ các vua Trần và Trần Hưng Đạo, gần đó có tháp Phổ Minh. Lễ khai ấn mở vào đêm rằm tháng giêng.
s|tamlinh|free|Tháng ba âm lịch|Quần thể thờ Mẫu Liễu Hạnh, trung tâm của tín ngưỡng thờ Mẫu được UNESCO ghi danh, có hát chầu văn.
s|tamlinh|free|Sáng|Chùa có tháp Cửu Phẩm đặt trên lưng rùa, dáng hơi giống nhà thờ, trong chùa có quả chuông rất lớn.
s|tamlinh|free|Sáng hoặc chiều|Chùa gỗ cổ ở làng Hành Thiện với gác chuông và hành lang dài, hội vào tháng chín âm lịch.
s|checkin|free|Bình minh|Phế tích nhà thờ bỏ lại khi biển lấn ở Hải Hậu, đứng trên bãi cát. Không trèo lên tường vì dễ đổ.
s|rung|30-200|Tháng 11–3 mùa chim di cư|Rừng ngập mặn cửa sông Hồng, đi thuyền xem chim nước, có cò mỏ thìa. Nên đặt trước, giá gồm thuyền.
f|35-60|Bánh phở sợi nhỏ, thịt bò xào hoặc tái, nước dùng đậm mùi bò và nước mắm.
f|7-15|Bánh nướng nhỏ vỏ nhiều lớp, nhân thịt xá xíu, trứng, mỡ, ăn nóng. Giá mỗi chiếc.
f|40-90|Bì và thịt lợn thái nhỏ trộn thính, nắm thành quả, xé ra ăn với lá sung.
f|25-60|Kẹo lạc, vừng, mạch nha giòn thơm, áo bột nếp, uống cùng chè xanh. Giá mỗi gói.
@bacgiang|Vùng trung du có chùa cổ lưu mộc bản, sườn tây Yên Tử và vải thiều mùa hè. Đi trong ngày từ Hà Nội được. Nay thuộc Bắc Ninh.|Ô tô hoặc xe máy, các điểm cách nhau xa.|Vải thiều, mì Chũ, bánh đa Kế, rượu làng Vân|Mùa vải tháng 6–7 xe tải rất đông trên đường Lục Ngạn. Mặc kín vai, kín gối khi vào chùa.
s|tamlinh|free|Sáng|Trung tâm Phật giáo Trúc Lâm, giữ kho mộc bản kinh Phật được UNESCO ghi danh. Chùa gỗ nằm giữa làng.
s|tamlinh|free|Buổi sáng|Chùa tường đất, cổng ngói cổ giữa đồi, có vườn tháp mộ sư nhiều hàng bằng gạch và đá ong.
s|nui|?|Mùa thu và đầu xuân|Sườn phía tây núi Yên Tử với đường lên chùa Đồng, có cáp treo và khu chùa mới. Vắng hơn phía Quảng Ninh.
s|lang|free|Sáng, trời nắng|Làng bên sông Cầu với tường gạch nung, ngõ hẹp, trước làm gốm nay phơi bánh đa nem.
s|thac|20-50|Mùa hè|Suối nhiều bậc đá giữa rừng ở Lục Nam, có chỗ tắm và các đền thờ dọc suối.
s|vuichoi|0-60|Giữa tháng 6 đến đầu tháng 7|Đồi vải chín đỏ, vào vườn hái và ăn tại chỗ. Hỏi chủ vườn trước, có nơi thu vé.
f|20-70|Quả đỏ, hạt nhỏ, cùi dày và ngọt, chỉ có chừng một tháng mỗi hè. Giá mỗi cân.
f|30-50|Sợi mì gạo dai, không dễ nát, xào, trộn hoặc nấu nước xương. Giá mỗi bát.
f|10-30|Bánh tráng gạo dày nhiều vừng, lạc, nướng than phồng giòn, chấm tương. Giá mỗi chiếc.
f|150-300|Gà nuôi thả trên đồi, thịt săn, luộc hoặc nướng, chấm muối chanh ớt. Giá nửa con.
@thaibinh|Đồng lúa ven biển với chùa Keo bằng gỗ, di tích nhà Trần và các làng nghề. Ít khách, hợp đi trong ngày. Nay thuộc Hưng Yên.|Xe máy hoặc ô tô, đường phẳng và vắng. Xe khách từ Hà Nội tới thành phố Thái Bình.|Bánh cáy, đồ bạc Đồng Xâm, nước mắm Diêm Điền|Bão thường vào tháng 7–9. Biển ở đây nhiều phù sa, hợp ngắm cảnh hơn là tắm.
s|tamlinh|free|Sáng, hội tháng chín âm lịch|Chùa gỗ thế kỷ 17 ở Vũ Thư với gác chuông ba tầng lắp mộng, là kiến trúc gỗ tiêu biểu của đồng bằng Bắc Bộ.
s|tamlinh|free|Ngày thường, buổi sáng|Nơi có đền và lăng mộ các vua Trần ở Hưng Hà, hội lớn vào tháng giêng âm lịch.
s|bien|free|Bình minh|Bãi bùn có nhiều chòi canh nuôi ngao đứng trên nước, cảnh lạ khi mặt trời lên. Không phải bãi tắm.
s|bien|0-50|Tháng 5–8|Cồn cát ngoài cửa biển Thái Thụy, có rừng ngập mặn và bãi cát sẫm, còn hoang sơ.
s|lang|free|Sáng ngày thường|Làng nghề chạm bạc lâu đời ở Kiến Xương, xem thợ gò, khắc hoa văn và mua trang sức.
f|30-70|Bánh nếp trộn gấc, dừa, lạc, vừng, mỡ, gừng, dẻo và cay nhẹ, dùng với trà. Giá mỗi hộp.
f|30-50|Bánh đa với cá rô đồng rán giòn, rau cần, nước xương cá ngọt và thơm gừng.
f|150-300|Cá nhệch lạng mỏng bóp giấm, trộn thính, cuốn lá và chấm nước chẻo.
f|25-45|Bún với sườn, dọc mùng, hoa chuối và nghệ, nước chua dịu, món nhà của vùng lúa.
@phongnha|Vùng hang động di sản ở Quảng Bình cũ, có cả hang dễ đi bộ lẫn tour thám hiểm. Cách Đồng Hới khoảng một giờ xe. Nay thuộc Quảng Trị.|Thuê xe máy hoặc ô tô, đường tới các hang đẹp nhưng vắng cây xăng.|Khoai deo, nấm tràm, mực khô, rượu Võ Xá|Lũ lớn thường vào tháng 9–11, nhiều hang đóng cửa. Chỉ đi hang mạo hiểm với đơn vị được cấp phép.
s|hang|150 https://junglebosstours.com/vi/kham-pha/blog-du-lich/kinh-nghiem-du-lich-phong-nha-ke-bang|Sáng, tháng 3–8|Ngồi thuyền trên sông Son vào hang nước nhiều nhũ đá. Thuyền thuê cả chiếc nên ghép nhóm cho rẻ.
s|hang|250 https://junglebosstours.com/vi/kham-pha/blog-du-lich/kinh-nghiem-du-lich-phong-nha-ke-bang|Sáng sớm|Hang khô rất rộng với cầu gỗ dài và nhũ đá cao. Phải leo bậc thang lên cửa hang, xe điện tính riêng.
s|hang|270-450 https://junglebosstours.com/vi/kham-pha/blog-du-lich/kinh-nghiem-du-lich-phong-nha-ke-bang|Tháng 4–8, trời nóng|Đu dây, bơi và tắm bùn trong hang tối, chèo kayak trên dòng nước xanh. Cần biết bơi và mang đồ thay.
s|ho|80-180 https://junglebosstours.com/vi/kham-pha/blog-du-lich/kinh-nghiem-du-lich-phong-nha-ke-bang|Tháng 4–8|Dòng nước xanh ngọc trồi từ lòng đất, có cầu gỗ, chỗ tắm và trò chơi dưới nước. Nước khá lạnh.
s|hang|?|Tháng 1–8, đặt trước|Hang lớn với bãi cát và hồ bên trong, chỉ vào theo tour nhiều ngày đi bộ xuyên rừng và cắm trại.
s|bien|free|Sáng sớm, tháng 4–8|Bãi biển ở Đồng Hới, cát thoải, gần quán hải sản và cửa sông Nhật Lệ.
s|checkin|free|Sáng sớm hoặc chiều|Đồi cát cao sát biển gần Đồng Hới, thuê ván trượt cát. Trưa nắng cát bỏng chân.
f|25-50|Sợi bột gạo hoặc mì cắt to, nước cá lóc hoặc tôm, ăn với nem, ram.
f|20-40|Bánh bột sắn trong dai, nhân tôm thịt hoặc mộc nhĩ, chấm nước mắm ớt.
f|150-350|Cá khoai mềm như tan, nấu chua với cải và cà chua, có vào mùa lạnh.
f|120-250|Gà thả đồi ướp lá chanh, nướng than, chấm muối lạc hoặc muối ớt. Giá nửa con.
@babe|Hồ nước ngọt lớn giữa núi đá vôi và rừng, quanh hồ có bản người Tày. Yên tĩnh, hợp đi thuyền và ngủ nhà sàn. Nay thuộc Thái Nguyên.|Thuyền trên hồ, xe máy hoặc đi bộ tới hang và bản.|Miến dong, hồng không hạt, bí thơm, tôm chua|Mùa mưa tháng 6–8 đường núi dễ sạt và nước đục. Mặc áo phao khi đi thuyền.
s|ho|50-250|Sáng sớm, tháng 4–10|Hồ tự nhiên giữa vườn quốc gia, đi thuyền ghé đảo Bà Góa, đền An Mã. Giá ước tính vé và thuyền ghép.
s|hang|50-200|Sáng, mùa khô|Sông Năng chảy xuyên qua lòng núi, thuyền đi dưới trần hang cao có nhiều dơi. Thường ghép tuyến thuyền hồ.
s|ho|0-50|Buổi sáng|Ao nhỏ nước trong giữa rừng, tách khỏi hồ lớn, gắn với truyện tiên xuống tắm.
s|thac|50-200|Tháng 5–9|Đoạn sông đổ qua ghềnh đá dài, tới bằng thuyền từ hồ. Chỉ ngắm, không xuống nước.
s|lang|free|Chiều tối|Bản nhà sàn người Tày sát hồ, có chỗ nghỉ, ăn cơm nhà và nghe hát then khi đặt trước.
s|hang|20-50|Trưa hoặc chiều|Hang khô cao rộng nhiều nhũ đá, có bậc thang và đèn. Mang giày chống trượt.
f|40-100|Cá nhỏ trong hồ kẹp que tre nướng than, thịt khô thơm, chấm muối ớt.
f|40-90|Tôm nhỏ ở hồ ủ với xôi, riềng, ớt, chua cay, ăn kèm thịt luộc và rau. Giá mỗi hũ.
f|120-250|Thịt lợn ướp mắc khén treo gác bếp, hun khói, xào măng hoặc nướng.
f|20-50|Xôi nhiều màu từ lá và hoa rừng của người Tày, dẻo và thơm.
@cucphuong|Vườn quốc gia đầu tiên của nước ta, có rừng già và các trung tâm cứu hộ thú. Gần Hà Nội, hợp gia đình.|Xe máy, ô tô hoặc xe đạp trên đường xuyên rừng dài khoảng 20 km.|Mật ong, rượu, măng khô|Mùa mưa có nhiều vắt và đường trơn, mang tất cao và thuốc chống muỗi. Không cho thú ăn.
s|rung|?|Buổi sáng|Nơi chăm sóc voọc, vượn được cứu từ nạn buôn bán, khách đi theo hướng dẫn. Xem vé riêng ngoài vé vườn.
s|hang|60 https://sunparadiseland.com/SunParadiseLandHaNam/tin-tuc/gia-ve-cuc-phuong-2026-moi-nhat-cap-nhat-chi-tiet-tu-a-z-37113|Sáng, trời ráo|Hang có dấu tích người tiền sử, leo bậc đá lên và cần đèn pin. Giá là vé vào vườn.
s|rung|60 https://sunparadiseland.com/SunParadiseLandHaNam/tin-tuc/gia-ve-cuc-phuong-2026-moi-nhat-cap-nhat-chi-tiet-tu-a-z-37113|Mùa khô, đi buổi sáng|Cây chò khổng lồ giữa rừng, tới bằng lối mòn vài cây số. Giá là vé vào vườn, không phụ thu cây.
s|rung|?|Buổi sáng hoặc chiều|Nơi nuôi và phục hồi nhiều loài rùa nước ta, có khu trưng bày cho trẻ em. Đi kèm trung tâm linh trưởng.
s|nui|60 https://sunparadiseland.com/SunParadiseLandHaNam/tin-tuc/gia-ve-cuc-phuong-2026-moi-nhat-cap-nhat-chi-tiet-tu-a-z-37113|Mùa khô, khởi hành sớm|Đỉnh cao nhất vườn, đường rừng dốc mất nhiều giờ nên phải có người dẫn. Giá chỉ là vé vườn.
f|20-40|Cơm nếp nướng ống tre kiểu người Mường, chấm muối lạc, mang theo đi rừng rất tiện.
f|120-250|Thịt dê núi đá vôi làm tái chanh, xào lăn hoặc nướng, ăn với lá mơ và sung.
f|60-120|Ốc sống trong hang đá, chỉ có mùa mưa, hấp sả hoặc luộc gừng, thịt giòn.
f|40-90|Lá rau rừng ngọt đậm, nấu canh với thịt băm hoặc tôm, xanh và mềm.
@cattien|Rừng nhiệt đới gần TP. Hồ Chí Minh, có hồ cá sấu, cây cổ thụ và xem thú đêm. Hợp đi 2 ngày.|Qua phà vào vườn rồi thuê xe đạp hoặc xe của vườn. Xe máy để bên ngoài.|Bưởi Tân Triều, hạt điều, mật ong|Mùa mưa nhiều vắt và muỗi. Tháng 11–5 đường khô dễ đi hơn. Không rời lối mòn.
s|ho|150-400|Chiều và ngủ lại đêm, mùa khô|Hồ giữa rừng có cá sấu nước ngọt, đi xe rồi bộ vài cây số. Giá ước tính gồm xe và vé.
s|rung|150-350|Sáng|Đảo cứu hộ vượn, voọc và cu li, khách đi theo nhóm có hướng dẫn. Phải đặt trước.
s|rung|30-80|Buổi sáng|Cây tung cổ thụ rễ bạnh lớn, tới bằng lối đi bộ hoặc đạp xe trong rừng. Giá ước tính vé vườn.
s|rung|150-300|Sau khi trời tối|Ngồi xe mở đi trong rừng, soi đèn tìm nai, cầy và chim. Không đảm bảo lần nào cũng gặp.
s|thac|30-80|Mùa khô, buổi sáng|Ghềnh đá trên sông Đồng Nai, đạp xe tới rồi ngồi nghỉ. Mùa mưa nước xiết, không tắm.
s|thac|30-80|Hoàng hôn, mùa khô|Bãi đá nhô giữa sông, gần khu nhà nghỉ trong vườn, chỗ ngắm chiều quen thuộc của khách.
f|120-250|Cá da trơn sông Đồng Nai, nướng muối ớt hoặc nấu lẩu măng chua.
f|20-40|Nếp nướng trong ống lồ ô của người Mạ, S'Tiêng, chấm muối mè hoặc thịt nướng.
f|150-300|Gà vườn nướng lu hoặc nướng đất sét, da giòn, chấm muối tiêu chanh.
f|40-100|Bưởi tép mọng, ngọt thanh, ăn tráng miệng hoặc làm gỏi. Giá mỗi quả.
@bachma|Núi rừng mát giữa Huế và Đà Nẵng, có thác, suối và đỉnh ngắm biển. Dưới chân là Lăng Cô.|Xe của vườn hoặc ô tô lên núi, xe máy thường không được lên. Từ Huế, Đà Nẵng khoảng một giờ.|Dầu tràm, mật ong, hải sản khô Lăng Cô|Mưa rất nhiều, nhất là tháng 9–12, đường dễ sạt và thác nguy hiểm. Mang áo mưa và giày tốt.
s|nui|50-100|Sáng sớm, ngày quang|Chòi ngắm trên đỉnh núi, nhìn đầm Cầu Hai và biển. Giá ước tính vé vườn, chưa gồm xe lên núi.
s|thac|50-100|Tháng 3–8|Thác cao trong rừng, xuống bằng nhiều bậc đá rồi leo lên lại. Đầu hè có hoa đỗ quyên.
s|thac|50-100|Mùa khô, buổi sáng|Năm hồ nước nhỏ nối nhau trên dòng suối, đường rừng trơn và có dây bám. Hồ lạnh và khá sâu.
s|bien|free|Tháng 4–8|Bãi biển dài giữa núi và đầm, cát trắng, ít đông. Nhiều khu nghỉ nằm dọc bãi.
s|ho|50-150|Sáng, trời yên|Hồ giữa núi, đi thuyền qua để tới thiền viện và ngôi chùa bên kia. Giá ước tính tiền thuyền.
f|150-500|Tôm, mực, ghẹ bắt ở đầm và biển, hấp hoặc nướng, ăn trong nhà hàng nổi.
f|60-150|Hàu sống trong đầm, nướng mỡ hành, phô mai hoặc ăn với mù tạt.
f|25-50|Bánh canh bột gạo, cua hoặc cá, nước sánh, thêm hành và ớt màu.
f|35-70|Cháo hàu tươi nấu sệt, rắc hành, ngò, tiêu, hợp sau khi leo núi.
@tuyenquang|Vùng rừng núi có hồ Na Hang, thủ đô kháng chiến Tân Trào và suối khoáng nóng. Trung thu có lễ rước đèn khổng lồ.|Ô tô hoặc xe máy, từ thành phố lên Na Hang khoảng hơn hai giờ.|Cam Hàm Yên, chè, bánh gai, rượu ngô Na Hang|Mưa lũ tháng 6–8 dễ sạt lở, hỏi trước khi đi thuyền. Lễ hội Trung thu phải đặt phòng sớm.
s|ho|100-300|Mùa thu, buổi sáng|Hồ rộng giữa núi đá và rừng, đi thuyền ngắm cọc Vài Phạ, thác và bản ven hồ. Giá ước tính theo thuyền ghép.
s|thac|100-300|Tháng 5–10|Thác nhiều tầng đổ xuống hồ Na Hang, có vũng nước cho cá nhỏ rỉa chân. Đi chung tuyến thuyền trên hồ.
s|ditich|free|Sáng|Nơi chuẩn bị Tổng khởi nghĩa 1945, có lán Nà Nưa, đình Tân Trào, cây đa. Đường rợp cây, đi bộ nhẹ.
s|vuichoi|50-300|Mùa lạnh|Vùng nước khoáng nóng gần thành phố, ngâm bồn hoặc hồ chung. Giá tùy cơ sở.
s|hang|10-40|Trời ráo, buổi sáng|Hang nhiều ngăn trên núi đá ở Hàm Yên, có bậc thang và nhũ đá, hội vào đầu xuân.
s|ditich|free|Chiều|Cổng và đoạn tường thành gạch còn lại ngay trong phố, xem nhanh khi dạo bờ sông Lô.
f|20-50|Cam vỏ dày sần, mọng và ngọt, mùa khoảng tháng 11–1. Giá mỗi cân.
f|10-20|Bánh nếp nhuộm đen bằng lá gai, nhân đậu xanh, dừa, gói lá chuối. Giá mỗi chiếc.
f|120-250|Lợn đen nuôi thả của người Tày, Dao, hấp, nướng hoặc xào, mỡ giòn.
f|80-200|Cá bắt trong hồ kẹp tre nướng than, chấm muối ớt và rau rừng.
@binhphuoc|Vùng đất đỏ giáp Campuchia với rừng Bù Gia Mập, núi Bà Rá và văn hóa S'Tiêng. Còn hoang sơ, ít dịch vụ. Nay thuộc Đồng Nai.|Ô tô hoặc xe máy từ TP. Hồ Chí Minh, trong vùng ít taxi.|Hạt điều, tiêu, mật ong, sầu riêng|Mùa mưa tháng 5–10 nhiều vắt và đường trơn. Vào rừng phải đăng ký và có người dẫn.
s|rung|?|Tháng 12–4|Rừng nguyên sinh với thác, suối, voọc và chim, có chỗ cắm trại. Liên hệ ban quản lý trước khi vào.
s|nui|0-200|Sáng sớm|Núi cao nổi lên giữa vùng bằng ở Phước Long, leo bậc thang hoặc đi cáp treo nếu đang chạy.
s|ho|free|Chiều|Hồ thủy điện dưới chân núi Bà Rá, nhiều đảo nhỏ, hợp ngắm hoàng hôn và ăn cá.
s|lang|free|Sáng|Làng của người S'Tiêng gắn với bài hát giã gạo nuôi quân, có khu bảo tồn, đàn đá và nhà dài.
s|checkin|free|Mùa khô, sáng sớm|Trảng cỏ rộng xen hồ nước giữa rừng ở Bù Đăng, hợp dã ngoại. Mang đồ ăn và dọn rác về.
s|ditich|free|Sáng|Căn cứ chỉ huy quân giải phóng trong rừng ở Lộc Ninh, còn hầm, nhà làm việc và đường hào.
f|80-200|Hạt điều rang củi còn vỏ lụa, bùi và mặn nhẹ. Giá mỗi hộp hoặc nửa cân.
f|60-120|Lá nhíp, cà đắng, đọt mây, cá khô nấu và thụt trong ống lồ ô, món của người S'Tiêng, M'Nông.
f|40-90|Đọt mây rừng nướng cả vỏ rồi bóc lõi, đắng nhẹ, chấm muối ớt.
f|150-300|Gà thả vườn nướng than, ăn với cơm nếp ống tre và muối lá é. Giá mỗi con nhỏ.
@cangio|Khu dự trữ sinh quyển rừng ngập mặn của TP. Hồ Chí Minh, có khỉ, kênh rạch và hải sản. Đi về trong ngày bằng xe máy được.|Qua phà Bình Khánh rồi chạy đường Rừng Sác. Trong rừng đi ca nô hoặc thuyền.|Khô cá dứa, xoài cát, muối, yến|Muỗi và nắng nhiều, mang thuốc và mũ. Nước biển đục, bùn, hợp đi dạo hơn là tắm. Cuối tuần phà đông.
s|rung|50-250|Mùa khô, buổi sáng|Rừng đước trồng lại sau chiến tranh, đi thuyền qua kênh xem dơi, chim và cá sấu. Giá ước tính gồm thuyền.
s|rung|40-100|Sáng|Khu rừng có đàn khỉ sống tự do. Khỉ hay giật kính, túi và đồ ăn nên cất kỹ.
s|ditich|40-200|Sáng, kết hợp Đảo Khỉ|Căn cứ đặc công dựng lại trong rừng ngập mặn, tới bằng ca nô hoặc cầu gỗ. Có mô hình sinh hoạt thời chiến.
s|bien|free|Chiều|Bãi cát sẫm ven biển, gió mát, nhiều chỗ thuê ghế và quán hải sản. Nước đục do phù sa.
s|cho|free|Trưa hoặc chiều|Chợ bán tôm, cua, ốc tươi, mua xong nhờ quán bên cạnh chế biến. Hỏi giá theo cân.
s|lang|20-50|Mùa khô, buổi sáng|Xã đảo chài lưới và làm muối, tới bằng đò, đi bộ hoặc đạp xe một vòng. Giá ước tính tiền đò.
f|60-150|Hàu nuôi ở cửa sông, nướng mỡ hành hoặc phô mai, béo ngọt.
f|80-200|Cá dứa phơi một nắng, chiên vàng, ăn với cơm hoặc gỏi xoài. Chọn nơi ghi rõ nguồn cá.
f|40-100|Xoài trồng trên đất giồng cát, thơm, ngọt đậm, mùa khoảng tháng 3–5. Giá mỗi cân.
f|70-150|Con ốc dài như móng tay, xào rau muống hoặc nướng mỡ hành, giòn và ngọt.
@cantho|Trung tâm miền Tây bên sông Hậu, có chợ nổi, nhà cổ và vườn trái cây. Dễ đi tiếp các tỉnh xung quanh.|Xe công nghệ, xe máy, ghe ra chợ nổi từ bến Ninh Kiều. Đường thành phố bằng phẳng.|Bánh tét lá cẩm, rượu mận, trái cây, nem nướng|Tháng 9–11 nước lên, triều cường có thể ngập vài đường. Mặc áo phao trên ghe và chốt giá trước.
s|cho|100-250|Sáng sớm|Ghe bán rau trái và đồ ăn sáng trên sông, ngày càng ít ghe hơn xưa. Giá ước tính đi ghe khứ hồi.
s|checkin|free|Chiều tối|Bến sông trung tâm có lối đi bộ, cầu đi bộ sáng đèn và nhà hàng nổi.
s|ditich|15-30|Sáng|Nhà cổ thế kỷ 19 pha kiểu Pháp và phương Đông, gạch bông, đồ gỗ, vườn lan. Từng lên phim.
s|tamlinh|free|Sáng sớm hoặc chiều|Thiền viện lớn mái ngói cong ở Phong Điền, sân rộng và yên. Mặc trang phục kín đáo.
s|vuichoi|30-100|Tháng 5–8 mùa trái cây|Vườn chôm chôm, dâu, măng cụt cho khách vào hái và ăn. Vé thường gồm phần ăn tại vườn.
s|checkin|free|Hoàng hôn|Cầu dây văng dài bắc qua sông Hậu, ngắm từ bờ kè hoặc trên ghe. Không dừng xe trên cầu.
f|100-200|Nước lẩu từ mắm cá, có cá, tôm, thịt quay, cà tím và rổ rau đồng thật đầy.
f|30-60|Bột và đậu xanh, tôm nguyên con chiên giòn trong khuôn, cuốn cải chấm nước mắm.
f|80-180|Vịt om với chao và khoai môn, nước béo mặn, ăn với bún và rau muống. Giá mỗi người.
f|40-80|Thịt nướng xiên cuốn bánh tráng, bánh hỏi, rau sống, chấm tương đậu phộng.
@angiang|Vùng biên giới có đồng lúa, núi Thất Sơn, rừng tràm và lễ Bà Chúa Xứ. Ba văn hóa Kinh, Khmer, Chăm cùng hiện diện.|Xe máy hoặc ô tô nối Châu Đốc, Tịnh Biên, Tri Tôn. Đi thuyền trong rừng tràm.|Mắm Châu Đốc, đường thốt nốt, khô cá tra, lụa Tân Châu|Lễ Bà tháng tư âm lịch rất đông, coi chừng móc túi. Mùa nước nổi tháng 9–11 là lúc đẹp nhất.
s|rung|100 https://sunparadiseland.com/SunParadiseLandPhuQuoc/tin-tuc/kinh-nghiem-kham-pha-khu-du-lich-sinh-thai-rung-tram-tra-su-tu-a-z-22665|Tháng 9–11, sáng sớm|Rừng tràm ngập nước phủ bèo xanh, nhiều chim cò và cầu tre dài. Tiền xuồng tính thêm ngoài vé cổng.
s|tamlinh|0-30|Ngày thường, buổi sáng|Ngôi miếu lớn dưới chân núi Sam, rất nhiều người cầu tài lộc. Tránh người mời đổi lễ vật, giữ đồ cẩn thận.
s|nui|30-250|Mùa khô, sáng sớm|Núi cao nhất vùng đồng bằng, trên đỉnh có tượng Phật Di Lặc và hồ. Giá tùy vé cổng, xe hoặc cáp treo.
s|cho|80-200|Sáng sớm|Chợ trên sông Hậu còn khá mộc mạc, ghe bán nông sản treo hàng trên sào. Giá ước tính tiền ghe.
s|lang|free|Sáng|Làng người Chăm có thánh đường Hồi giáo, nhà sàn và dệt thổ cẩm. Mặc kín đáo, xin phép khi chụp người.
s|ho|0-20|Chiều, mùa khô|Hồ nước xanh trên đồi đá ở Tri Tôn, từng là mỏ đá. Nhìn xuống đồng lúa và cây thốt nốt.
f|25-50|Bún nước cá lóc nghệ vàng, nhẹ mùi mắm, có bông điên điển vào mùa nước nổi.
f|100-200|Lẩu từ mắm cá linh, cá sặc Châu Đốc, vị đậm, ăn kèm bún và hơn chục loại rau.
f|10-30|Bánh bò vàng xốp, thơm mùi trái thốt nốt chín, ăn với nước cốt dừa.
f|150-300|Gà đốt với lá chúc, muối ớt trong nồi đất, da giòn, thơm, ăn cùng gỏi.
@dongthap|Xứ sen hồng với làng hoa Sa Đéc, rừng tràm và vườn chim. Hợp người thích thiên nhiên và nhịp sống chậm.|Xe máy, ô tô nối Sa Đéc, Cao Lãnh, Tam Nông. Trong vườn quốc gia đi xuồng.|Trà sen, nem Lai Vung, hủ tiếu khô, hoa kiểng|Mùa nước nổi khoảng tháng 9–11, hoa tết trước tháng chạp. Trời nắng gắt, mang mũ khi đi đồng.
s|lang|0-50|Tháng 12–1 trước tết|Làng trồng hoa trên giàn, khách đi giữa các luống cúc, hồng. Trước tết nhiều hoa nhất.
s|rung|20 https://www.vietnamairlines.com/ca/vi/plan-book/travel/travel-guide/vuon-quoc-gia-tram-chim|Tháng 9–11 mùa nước nổi|Đất ngập nước nhiều chim, lúa trời và bông súng, sen. Giá là phí vào cổng, thuyền thuê theo nhóm tính riêng.
s|ditich|20-40|Sáng|Nhà cổ của người tình trong tiểu thuyết của Marguerite Duras, mặt tiền kiểu Pháp và nội thất gỗ.
s|ditich|free|Buổi sáng|Nơi yên nghỉ của thân phụ Chủ tịch Hồ Chí Minh ở Cao Lãnh, có vườn cây và nhà sàn mô phỏng.
s|checkin|0-50|Tháng 6–9, sáng sớm|Cánh đồng sen rộng, chèo xuồng, ăn món từ sen và chụp ảnh. Giá tùy quán, vườn.
s|rung|30-100|Tháng 9–11|Khu rừng tràm và vườn chim, ngồi xuồng chèo giữa kênh. Yên hơn Trà Sư.
f|35-60|Sợi bánh Sa Đéc mềm, thịt, tôm, nước hầm xương hoặc trộn khô với sốt chua ngọt.
f|40-90|Nem gói lá chuối, lên men với ớt và tỏi, chua giòn, ăn liền. Giá mỗi chục.
f|80-160|Cá lóc nướng trui cuốn lá sen non, bún và rau, chấm nước mắm me.
f|120-250|Lẩu cá linh non nấu me, nhúng bông điên điển và bông súng, chỉ ngon mùa nước nổi.
@bentre|Xứ dừa giữa các nhánh sông Tiền, có cồn, vườn trái cây và làng nghề kẹo dừa. Nay thuộc Vĩnh Long.|Xe máy, xe đạp trong vườn và đò ra cồn.|Kẹo dừa, mỹ nghệ gáo dừa, bánh tráng Mỹ Lồng|Triều cường có thể ngập đường thấp vào cuối năm. Chốt giá đò và tour trước khi đi.
s|checkin|50-150|Sáng|Cồn giữa sông Tiền gắn với ông Đạo Dừa, có di tích, xưởng kẹo và ca tài tử. Giá ước tính gồm đò.
s|vuichoi|50-100|Tháng 6–8|Vùng vườn cây giống và trái cây nổi tiếng, sầu riêng, chôm chôm, măng cụt ăn tại chỗ.
s|lang|free|Ngày thường|Xưởng nấu, kéo và gói kẹo dừa bằng tay, khách được nếm thử và mua về.
s|checkin|50-150|Mùa trái cây, buổi sáng|Cồn nhỏ yên hơn Cồn Phụng, đi xuồng ba lá qua rạch dừa nước, vào vườn hái quả.
s|rung|20-60|Chiều muộn|Vùng dừa nước và chà là ven sông, chim cò về đậu buổi chiều. Nên hỏi người địa phương trước khi đi.
s|ditich|free|Sáng|Khu lưu niệm nhà thơ yêu nước, tác giả Lục Vân Tiên, ở Ba Tri, có đền thờ và mộ.
f|30-80|Kẹo nấu từ nước cốt dừa và mạch nha, mềm béo, có loại sầu riêng, lá dứa. Giá mỗi hộp.
f|15-40|Ấu trùng kiến dương sống trong ngọn dừa, ăn sống chấm mắm hoặc chiên. Người dị ứng đạm nên tránh.
f|50-100|Bánh xèo giòn, nhân thịt ốc gạo và giá, cuốn lá cách, lá xoài non.
f|20-45|Cháo nấu nước cốt dừa, ăn cùng cá lóc kho hoặc tôm, béo nhẹ.
@tiengiang|Cửa ngõ miền Tây gần TP. Hồ Chí Minh, có cù lao trên sông Tiền, chùa đẹp và chợ trái cây. Nay thuộc Đồng Tháp.|Ô tô, xe máy, đò ra cù lao. Đi trong ngày là đủ.|Vú sữa, hủ tiếu khô, kẹo dừa, mắm tôm chà|Mùa khô tháng 12–4 dễ đi nhất. Chốt giá đò trước khi lên.
s|vuichoi|100-250|Sáng sớm|Cù lao nhiều nhánh rạch, chèo xuồng dưới lá dừa, ăn trái cây và nghe đờn ca. Giá ước tính mỗi người.
s|tamlinh|free|Sáng|Chùa lớn kết hợp kiến trúc Á và Âu, vườn có các tượng Phật khổng lồ. Mặc kín đáo.
s|vuichoi|30-70|Buổi sáng|Nơi nuôi và nghiên cứu rắn, có bảo tàng rắn và các chuồng thú. Giữ khoảng cách với chuồng.
s|lang|0-40|Sáng hoặc chiều|Nhà cổ trăm năm bên rạch Cái Bè, vườn trái cây và homestay. Một số nhà thu phí tham quan.
s|bien|free|Buổi sáng, mùa khô|Bãi biển bùn ở Gò Công Đông, nước đục, chủ yếu ngắm nuôi nghêu và ăn hải sản.
f|35-60|Sợi hủ tiếu gạo dai, nước xương trong, sườn, tôm, trứng cút, rau cần, giá.
f|100-200|Cá tai tượng chiên vàng giòn cả vảy, gỡ thịt cuốn bánh tráng và rau thơm.
f|25-50|Bánh chiên bột gạo nhân giá, tôm và gan, giòn, cuốn rau chấm nước mắm.
f|30-80|Quả vú sữa mỏng vỏ, cắt ngang ăn bằng thìa, ngọt mát, mùa khoảng tháng 11–3. Giá mỗi cân.
@soctrang|Vùng đất nhiều chùa Khmer, lễ Oóc Om Bóc đua ghe ngo và bánh pía. Kinh, Khmer, Hoa sống cùng nhau. Nay thuộc Cần Thơ.|Xe máy hoặc taxi, các chùa gần nội ô nên gom trong một buổi.|Bánh pía, lạp xưởng, hành tím Vĩnh Châu, bò khô|Vào chùa Khmer bỏ giày, mặc kín đáo. Lễ đua ghe ngo khoảng tháng 11 rất đông, đặt phòng sớm.
s|tamlinh|free|Chiều tối|Chùa Khmer có đàn dơi quạ treo trên cây. Chiều tối dơi bay ra kiếm ăn, không gõ hay làm ồn.
s|tamlinh|free|Sáng|Chùa Khmer ốp nhiều mảnh chén đĩa vỡ thành hoa văn, gần quốc lộ nên dễ ghé.
s|tamlinh|free|Chiều|Chùa Khmer có tượng Phật nằm lớn ngoài trời và tháp nhiều màu. Ngắm yên lặng khi có lễ.
s|cho|80-200|Sáng sớm|Chợ ở ngã giao năm nhánh kênh, ngày càng vắng ghe. Giá ước tính tiền đò.
s|checkin|30-80|Mùa khô, sáng|Vùng cù lao cuối sông Hậu với vườn trái cây và rừng bần. Giá ước tính đò và vườn.
f|30-50|Bún nước mắm cá trong, cá lóc, tôm, heo quay, ngải bún thơm và rau ghém.
f|30-80|Bánh nhiều lớp vỏ mỏng, nhân đậu xanh, sầu riêng, trứng muối, ngọt đậm. Giá mỗi túi.
f|30-50|Bún với tôm, thịt ba chỉ và nước me chua ngọt, thêm đậu phộng và rau.
f|10-25|Bánh bột đậu xanh, tôm và thịt chiên trong khuôn hình trụ, cuốn rau, giòn nóng. Giá mỗi cái.
@travinh|Vùng đất nhiều cây cổ thụ và hơn trăm chùa Khmer, bình yên và ít khách. Nay thuộc Vĩnh Long.|Xe máy hoặc ô tô, nhiều chùa nằm ngoài thành phố.|Dừa sáp, bánh tét Trà Cuôn, mật hoa dừa, rượu Xuân Thạnh|Vào chùa Khmer bỏ giày, kín vai và gối. Biển Ba Động có dòng chảy, tắm gần bờ.
s|ho|free|Sáng sớm|Ao vuông rộng với hàng dầu cổ thụ rễ trồi kỳ lạ, gần chùa Âng. Lễ Oóc Om Bóc thường tổ chức ở đây.
s|tamlinh|free|Sáng|Chùa Khmer cổ trong vườn cây lớn, cạnh Ao Bà Om, có chạm khắc và tượng đầu người mình chim.
s|tamlinh|free|Chiều|Chùa có cổng vòm như hang, sân đầy cây sao dầu và cò về đậu, có xưởng chạm gỗ.
s|lang|50-150|Mùa khô, buổi sáng|Cồn nhỏ giữ nếp làm du lịch cộng đồng, ăn món quê, đạp xe và chơi trò dân gian. Giá tùy gói.
s|bien|free|Sáng, mùa khô|Bãi biển cát sẫm ở Duyên Hải, có gió mạnh và quán hải sản, hợp nghỉ trong ngày.
s|tamlinh|free|Buổi sáng|Ngôi chùa Khmer lớn sơn vàng ở Trà Cú, có tượng Phật nằm và mái nhiều tầng. Nên mang mũ vì sân nắng.
f|30-50|Bún với nước mắm bò hóc, cá lóc và heo quay, thêm chả giò, rau chuối bào.
f|60-150|Bánh tét nếp ba màu, nhân đậu, thịt, trứng muối, cắt khoanh chấm đường. Giá mỗi đòn.
f|80-180|Con chù ụ giống cua nhỏ, rang me chua ngọt, ăn cả càng, béo và giòn.
f|80-200|Trái dừa cơm đặc dẻo như sáp, xay với sữa và đá. Giá mỗi trái, cao hơn dừa thường nhiều.
@camau|Cực Nam đất liền với rừng đước, rừng tràm và đầm nước, nhiều cua tôm. Đường xa nhưng cảnh rất khác nơi khác.|Ô tô, xe máy và tàu, vỏ lãi trong rừng ngập mặn. Từ thành phố Cà Mau đến Mũi khoảng hai giờ trở lên.|Cua, tôm khô, khô cá bổi, mật ong U Minh|Muỗi nhiều, mang thuốc chống muỗi. Mùa khô tháng 12–4 dễ đi, khi đó rừng tràm cấm lửa nghiêm.
s|checkin|30-100|Mùa khô, sáng|Điểm cực Nam có cột mốc và biểu tượng con tàu, cầu đi bộ trong rừng. Giá ước tính vé và xe điện.
s|rung|30-150|Mùa khô, buổi sáng|Rừng tràm trên than bùn, đi vỏ lãi, lên chòi ngắm và xem gác kèo ong. Giá ước tính gồm thuyền.
s|bien|20-60|Chiều|Cụm đảo đá gần bờ nối bằng cầu, có đền thờ cá voi và nhà tưởng niệm.
s|rung|50-200|Sáng sớm, mùa khô|Rừng đước ngập mặn dày đặc, đi vỏ lãi trong kênh nhỏ xem bắt cua, vọp. Giá ước tính theo nhóm.
s|cho|0-100|Sáng sớm|Chợ trên sông Gành Hào gần trung tâm, còn rất ít ghe nên đừng trông đợi cảnh tấp nập.
s|ho|50-200|Sáng sớm hoặc chiều|Đầm nước lợ rộng có nhà sàn giữ đáy giữa nước, ăn hải sản tại chỗ. Giá ước tính tiền vỏ lãi.
f|200-500|Cua gạch hoặc cua thịt luộc nước dừa, rang me, chắc và ngọt. Giá mỗi cân, tùy mùa.
f|40-90|Ba khía muối trộn tỏi, ớt, khế, chanh, ăn với cơm nóng, mặn đậm.
f|100-200|Lẩu mắm cá đồng vùng rừng tràm, có lươn, cá rô và các loại rau mọc hoang.
f|60-150|Con vọp vỏ dày, nướng mỡ hành hoặc tái chanh, thịt dai và ngọt.
@baclieu|Quê đờn ca tài tử và chuyện Công tử Bạc Liêu, có cánh đồng điện gió sát biển. Nay thuộc Cà Mau.|Xe máy hoặc taxi, điện gió cách trung tâm vài chục phút.|Muối, khô cá, nhãn, mắm|Khu điện gió nắng và gió mạnh, mang áo khoác. Mùa mưa đường bùn trơn.
s|ditich|20-40|Sáng|Nhà của đại điền chủ thời Pháp, còn đồ gỗ và chuyện chàng công tử tiêu tiền nức tiếng.
s|checkin|20-60|Hoàng hôn|Hàng tua-bin gió đứng trên biển nông, có cầu đi bộ ra gần để chụp ảnh.
s|baotang|0-20|Buổi sáng|Nơi kể về đờn ca tài tử và bản Dạ cổ hoài lang của nhạc sĩ Cao Văn Lầu.
s|tamlinh|free|Sáng|Nhà thờ gắn với cha Trương Bửu Diệp, nhiều người đến cầu nguyện kể cả người không theo đạo.
s|rung|10-40|Chiều muộn, mùa mưa|Khu rừng ngập mặn giữ nhiều cò, vạc, có lối đi và chòi quan sát.
s|tamlinh|free|Buổi sáng|Chùa Khmer lớn với mái cong, tường vàng và tranh kể chuyện Đức Phật, gần khu điện gió.
f|30-55|Bún với bò kho cay, sa tế, rau và bánh mì, nước màu đỏ cam.
f|25-45|Sợi bánh tằm gạo, xíu mại, bì, sốt cay và nước cốt dừa, lạ miệng.
f|40-90|Ba khía rang me hoặc trộn gỏi, mặn cay, càng giòn chắc.
f|90-180|Lẩu mắm cá sặc nấu sả, thêm tôm, mực và cà tím, mùi dậy, ăn với bún.
@hatien|Vùng cửa khẩu sát biển, có núi đá và đầm, nhiều chuyện về dòng họ Mạc. Hợp ghép với Phú Quốc. Nay thuộc An Giang.|Xe máy, taxi trong phố, tàu cao tốc ra Phú Quốc và quần đảo Hải Tặc.|Khô biển, hồ tiêu, nước mắm|Biển êm khoảng tháng 11–5. Ngoài mùa này tàu có thể nghỉ. Gần đường biên nên mang giấy tờ tùy thân.
s|hang|10-30|Chiều muộn|Hang trong khối đá đứng giữa đồng, có ngôi chùa nhỏ, từ cửa hang nhìn sang Campuchia.
s|bien|10-30|Hoàng hôn|Bãi biển cát nâu và nước nông, có quán ghẹ và ghế nghỉ, khá đông cuối tuần.
s|ditich|free|Sáng|Khu mộ dòng họ Mạc trên núi Bình San, bên dưới có đền thờ và ao sen.
s|hang|10-30|Sáng, trời ráo|Núi đá vôi với nhiều hang nối nhau bằng bậc thang, đi một vòng mất khoảng một giờ.
s|ho|50-200|Sáng sớm hoặc hoàng hôn|Đầm nước lợ cạnh trung tâm, đi thuyền ngắm rừng dừa nước và làng nuôi trồng. Giá ước tính theo thuyền.
s|bien|200-500|Tháng 12–4|Nhóm đảo nhỏ nước trong, ngủ nhà dân, lặn ngắm san hô và ăn hải sản. Giá ước tính tàu và tour.
f|30-50|Bún với nước cá xay, nước cốt dừa và cà ri, rau ghém, béo thơm.
f|20-40|Xôi nếp dẻo kiểu Thái, phủ lòng đỏ trứng sầu riêng hoặc dừa, ngọt béo.
f|200-450|Ghẹ xanh mới bắt, luộc hoặc hấp bia, chấm muối ớt chanh. Giá mỗi cân.
f|40-70|Bánh canh sánh với chả ghẹ giòn và thịt ghẹ, nước ngọt, thêm tiêu.
@vinhlong|Vùng đất giữa sông Tiền và sông Hậu, có cù lao vườn trái cây và hàng trăm lò gạch cũ. Yên và mộc mạc.|Đò sang cù lao, trên đó đạp xe hoặc đi xuồng. Các điểm khác đi xe máy, ô tô.|Bưởi Năm Roi, gốm đỏ, tàu hũ ky, khoai lang|Triều cường tháng 9–11 có thể ngập đường thấp. Chốt giá đò, xuồng trước khi đi.
s|vuichoi|30-200|Tháng 6–8 mùa trái cây|Cù lao trên sông Tiền với vườn chôm chôm, nhãn, nhà cổ và homestay. Giá tùy vườn và xuồng.
s|lang|free|Sáng sớm hoặc chiều|Hàng trăm lò gạch tròn đỏ dọc kênh Thầy Cai, nhiều lò đã nguội. Xem bằng xe hoặc thuyền.
s|ditich|free|Sáng|Một trong số ít văn miếu ở Nam Bộ, thờ Khổng Tử, có hàng sao cao và văn bia cổ.
s|tamlinh|free|Sáng|Chùa cổ trên cù lao An Bình, mái ngói rêu, vườn cây, gắn với tên bãi Tiên.
s|ditich|free|Buổi sáng|Khu tưởng niệm cố Thủ tướng Võ Văn Kiệt ở Vũng Liêm, có nhà trưng bày và vườn cây.
s|checkin|free|Hoàng hôn|Cầu dây văng lớn đầu tiên ở miền Tây, ngắm từ công viên ven sông hoặc trên thuyền.
f|30-70|Bưởi hình quả lê, ráo nước, ngọt chua nhẹ, không hoặc ít hạt. Giá mỗi quả.
f|40-100|Váng đậu nành phơi khô của làng nghề Mỹ Hòa, chiên giòn, cuốn hoặc nấu món chay.
f|100-200|Cá tai tượng chiên đứng trên đĩa, gắp thịt cuốn rau và bánh tráng, chấm mắm me.
f|15-40|Khoai tím, khoai sữa trồng ở Bình Tân, luộc hoặc nướng, bở và ngọt. Giá mỗi cân.
@longan|Cửa ngõ miền Tây sát TP. Hồ Chí Minh, phía trong là rừng tràm Đồng Tháp Mười và đất ngập nước. Nay thuộc Tây Ninh.|Ô tô hoặc xe máy, rừng tràm cách TP. Hồ Chí Minh khoảng hai giờ xe. Trong rừng đi xuồng.|Lạp xưởng, rượu đế Gò Đen, thanh long, gạo Nàng Thơm|Đẹp nhất mùa nước nổi tháng 9–11. Mang thuốc chống muỗi, mặc áo phao khi đi xuồng.
s|rung|50-200|Tháng 9–11, buổi sáng|Rừng tràm có lối đi bộ dài giữa cây, tháp ngắm và xuồng chèo qua kênh bông súng. Giá tùy gói.
s|rung|?|Tháng 9–12|Đất ngập nước được quốc tế công nhận, nhiều chim và sen súng. Liên hệ ban quản lý trước khi tới.
s|ditich|0-30|Sáng|Nhà gỗ đầu thế kỷ 20 ở Cần Đước với hơn trăm cột và chạm khắc tinh xảo theo lối Huế.
s|tamlinh|free|Buổi sáng|Chùa cổ ở Cần Giuộc, nơi nhà thơ Nguyễn Đình Chiểu từng sống và dạy học.
s|rung|30-150|Mùa khô, buổi sáng|Khu rừng tràm trồng và nghiên cứu cây thuốc, có lối đi trên kênh, xông hơi thảo dược. Nên đặt trước.
f|40-100|Lạp xưởng tươi heo trộn rượu, tiêu, tôm, nướng hoặc chiên nước dừa, ăn với bún, rau.
f|80-150|Cá chốt nhỏ nấu chua với bông so đũa, điên điển, ngọt và béo, hợp mùa nước nổi.
f|15-50|Quả ruột trắng hoặc đỏ, mát và ngọt nhẹ, trồng nhiều ở Châu Thành. Giá mỗi cân.
f|25-45|Bún nước cá lóc, nghệ, mắm và nước cốt dừa, gốc Khmer, phổ biến vùng Mộc Hóa.
`;
