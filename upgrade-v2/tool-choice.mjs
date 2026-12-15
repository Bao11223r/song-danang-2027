// Model may select a tool, never provide its inputs or invoke it.
export const selectionPrompt=q=>'Chọn đúng một công cụ đọc dữ liệu phù hợp câu hỏi dưới đây. Chỉ trả JSON {"tool":"finance"} hoặc rooms, hotels, plan, group, none. Không cung cấp tham số; người dùng sẽ xác nhận. Câu hỏi: '+String(q).slice(0,350);
export function parseChoice(text){
 const allowed=["finance","rooms","hotels","plan","group","none"];
 try{const x=JSON.parse(text);if(!x||Object.keys(x).length!==1||!allowed.includes(x.tool))return "none";return x.tool;}catch{return "none";}
}
