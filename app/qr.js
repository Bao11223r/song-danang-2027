/* Mã QR chuyển khoản theo chuẩn VietQR (NAPAS 247, EMVCo). Tạo ngay trên máy, không gửi dữ liệu đi đâu.
   Quét bằng app ngân hàng bất kỳ: số tài khoản, số tiền và nội dung được điền sẵn. */
const BANKS = [
  ["970436", "Vietcombank"], ["970415", "VietinBank"], ["970418", "BIDV"], ["970405", "Agribank"],
  ["970407", "Techcombank"], ["970422", "MB Bank"], ["970416", "ACB"], ["970432", "VPBank"],
  ["970423", "TPBank"], ["970403", "Sacombank"], ["970437", "HDBank"], ["970441", "VIB"],
  ["970443", "SHB"], ["970426", "MSB"], ["970448", "OCB"], ["970440", "SeABank"],
  ["970449", "LPBank"], ["970431", "Eximbank"], ["970419", "NCB"],
];
const VietQR = (() => {
  const tlv = (id, v) => id + String(v.length).padStart(2, "0") + v;
  function crc16(s) {
    let c = 0xffff;
    for (const ch of s) {
      c ^= ch.charCodeAt(0) << 8;
      for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
    }
    return c.toString(16).toUpperCase().padStart(4, "0");
  }
  // Nội dung chuyển khoản: bỏ dấu, chỉ giữ chữ số và khoảng trắng (app ngân hàng nào cũng đọc được)
  const plain = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().slice(0, 25);
  function payload({ bin, account, amount, note }) {
    const acc = tlv("00", "A000000727") + tlv("01", tlv("00", bin) + tlv("01", account)) + tlv("02", "QRIBFTTA");
    let s = tlv("00", "01") + tlv("01", amount ? "12" : "11") + tlv("38", acc) + tlv("53", "704");
    if (amount) s += tlv("54", String(Math.round(amount)));
    s += tlv("58", "VN");
    if (note) s += tlv("62", tlv("08", plain(note)));
    s += "6304";
    return s + crc16(s);
  }
  function svg(text) {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 5, margin: 3, scalable: true, alt: "Mã QR chuyển khoản" });
  }
  const valid = (b) => b && /^\d{6}$/.test(b.bin) && /^[0-9]{6,19}$/.test(b.account);
  const bankName = (bin) => (BANKS.find((x) => x[0] === bin) || [, "Ngân hàng mã " + bin])[1];
  return { payload, svg, plain, valid, bankName, crc16 };
})();
