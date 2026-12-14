// Summaries are shared manually. A group is owned only by the local profile that created it.
function myReport(){
  const u=U();
  return {type:"song-progress-v1",id:db.session,name:P().name,paid:paid(u),fund:computePlan(u).fund,
    vote:u.vote||null,updated:new Date().toISOString()};
}
function exportForAdmin(){
  if(!confirm("Tệp chia sẻ có tên, tổng đã đóng, mục tiêu, lựa chọn bình chọn và mã hồ sơ. Gửi tệp này cho trưởng nhóm nếu bạn đồng ý."))return;
  downloadFile("Song-tien-do.json",JSON.stringify(myReport()),"application/json");
}
function readReport(data){
  const {type,id,name,paid,fund,vote,updated}=data;
  if(type!=="song-progress-v1" || typeof id!=="string" || !/^[a-f0-9-]{36}$/.test(id) || id===db.session ||
    typeof name!=="string" || !name.trim() || name.length>60 || !Number.isSafeInteger(paid) || paid<0 ||
    !Number.isSafeInteger(fund) || fund<=0 || !Number.isFinite(Date.parse(updated)) ||
    (vote!==null && !CATALOG.some(x=>x.id===vote)))throw Error();
  return {type,id,name,paid,fund,vote,updated};
}
function reports(){
  return [...(U()?.profile.onboarded?[myReport()]:[]),...Object.values(db.reports||{})];
}
function summary(){
  const list=reports();
  const result={size:db.size||null,count:list.length,paid:0,fund:0,votes:{}};
  for(const r of list){
    result.paid+=Math.min(r.paid,r.fund);
    result.fund+=r.fund;
    if(r.vote)result.votes[r.vote]=(result.votes[r.vote]||0)+1;
  }
  return result;
}
function renderAdmin(){
  if(!U())return;
  if((typeof Team!=="undefined"&&Team))Team.render();
  const target=$("#legacyBody");
  if(!target||U().role!=="admin")return;
  const s=summary();
  const complete=s.size===s.count && s.paid===s.fund;
  target.innerHTML=`
    <div class="actions">${sizeButton()}<label class="btn-like">Nhập tiến độ<input type="file" id="adminImport" accept=".json" multiple hidden></label></div>
    <p>Dùng khi không có mạng: nhờ mỗi người chọn Hồ sơ → Gửi tiến độ cho trưởng nhóm. Nhập lại tệp mới khi có thay đổi. Số liệu do từng người tự khai.</p>
    <div class="sticky-total">${complete?"🎉 Cả nhóm đã đủ quỹ!":"Đã có "+s.count+(s.size?"/"+s.size:"")+" hồ sơ"} · ${fmt(s.paid)} / ${fmt(s.fund)}</div>
    <table class="team-table"><thead><tr><th>Thành viên</th><th>Đã góp / mục tiêu</th><th>Cập nhật</th></tr></thead><tbody>
    ${reports().map(r=>`<tr><td>${esc(r.name)}</td><td>${fmt(r.paid)} / ${fmt(r.fund)}</td><td>${new Date(r.updated).toLocaleDateString("vi-VN")} ${r.id===db.session?"":`<button data-remove="${esc(r.id)}">Bỏ</button>`}</td></tr>`).join("")}
    </tbody></table>`;
  $("#adminImport").onchange=async e=>{
    db.reports ||= {};
    let rejected=0;
    for(const f of Array.from(e.target.files)){
      try{
        if(f.size>8192)throw Error();
        const r=readReport(JSON.parse(await f.text()));
        if(db.reports[r.id] && Date.parse(db.reports[r.id].updated)>Date.parse(r.updated))throw Error();
        db.reports[r.id]=r;
      }catch{rejected++;}
    }
    saveDb();refreshAll();
    if(rejected)alert("Đã bỏ qua "+rejected+" tệp không hợp lệ hoặc cũ hơn.");
  };
  target.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{
    if(confirm("Bỏ báo cáo này khỏi bảng nhóm?")){delete db.reports[b.dataset.remove];saveDb();refreshAll();}
  });
}
