"""
Tìm xem ID của một sweep (tên thư mục trong tour/) xuất hiện ở đâu trong HAR
ngoài URL ảnh tile, để lần ra request chứa danh sách sweep + vị trí.
Đồng thời liệt kê các response lớn mà HAR không lưu nội dung.

Chạy:
  python find_in_har.py                 (tự lấy 3 sweep chưa có vị trí)
  python find_in_har.py <sweep_id> ...  (chỉ định sweep)
"""
import base64, csv, json, os, sys

HARS = ["www.lumo.co.uk.har", "www.lumo.co.uk1.har"]
ids = sys.argv[1:]
if not ids:
    rows = csv.DictReader(open("data/sweep_positions.csv", encoding="utf-8-sig"))
    ids = [r["sweep"] for r in rows if r["co_thu_muc_tour"] == "True" and not r["x"]][:3]
print("Tìm các sweep:", ids)


def dashed(s):
    return f"{s[:8]}-{s[8:12]}-{s[12:16]}-{s[16:20]}-{s[20:]}"


def response_text(e):
    c = e["response"].get("content", {})
    t = c.get("text") or ""
    if t and c.get("encoding") == "base64":
        try:
            t = base64.b64decode(t).decode("utf-8", "ignore")
        except Exception:
            t = ""
    return t


hits = 0
for path in HARS:
    if not os.path.exists(path):
        continue
    har = json.load(open(path, encoding="utf-8"))
    print(f"\n== {path}: {len(har['log']['entries'])} request ==")
    for i, e in enumerate(har["log"]["entries"]):
        url = e["request"]["url"]
        if "/tiles/" in url:
            continue
        where = {
            "URL": url,
            "body gửi đi": e["request"].get("postData", {}).get("text") or "",
            "response": response_text(e),
        }
        for label, txt in where.items():
            for sid in ids:
                if sid in txt or dashed(sid) in txt:
                    hits += 1
                    print(f"  [{i}] {sid} có trong {label}: {url[:130]}")

    print("  -- response lớn nhưng HAR không lưu nội dung --")
    for i, e in enumerate(har["log"]["entries"]):
        c = e["response"].get("content", {})
        mime = c.get("mimeType", "")
        if mime.startswith(("image/", "video/", "font/")) or "/tiles/" in e["request"]["url"]:
            continue
        if (c.get("size") or 0) > 2000 and not c.get("text"):
            print(f"  [{i}] {c.get('size')} bytes {mime}  {e['request']['url'][:120]}")

print(f"\nTổng số lần tìm thấy ngoài URL tile: {hits}")