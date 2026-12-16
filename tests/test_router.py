"""Kiến trúc: bảng định tuyến trung tâm, nhật ký bộ xử lý, kênh sự kiện, kiểm tra khởi động."""
from harness import WORKER


def test_router_table_trace_bus_and_boot(app):
    c = app.new_user("router1", WORKER)
    assert c.js("window.__songBoot.missing") == []                      # không thiếu module, đúng thứ tự nạp
    order = c.js("SongRouter.list()")
    ids = [x.split(":")[1] for x in order]
    assert ids[:3] == ["crisis", "consultation", "watch"] and ids.index("ai-first") < ids.index("know") < ids.index("survey-step")
    c.say("Bà Nà mấy giờ mở cửa?")
    assert c.js("SongRouter.trace.at(-1).by") in ("legacy", "know", "intent-guard")
    c.say("có những món đặc sản nào")
    assert c.js("SongRouter.trace.at(-1).by") == "know"                  # biết bộ nào đã trả lời
    # Một bộ xử lý ném lỗi: cuộc trò chuyện vẫn chạy tiếp ở bộ sau, lỗi được ghi lại
    c.js("void SongRouter.register({ id: 'boom', order: 1, run: () => { throw new Error('hỏng thử') } })")
    r = c.say("có những món đặc sản nào")
    assert "Món ăn" in r
    # Kênh sự kiện: dữ liệu đổi thì người nghe nhận được
    c.js("void (window.__heard = 0, SongBus.on('data', () => window.__heard++))")
    c.js("void refreshAll()")
    assert c.js("window.__heard") >= 1
