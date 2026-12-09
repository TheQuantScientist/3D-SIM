"""
Suy ra thứ tự bạn đã đi qua các sweep từ thời điểm yêu cầu ảnh trong HAR,
và gắn với vị trí đã biết (data/sweep_positions.csv).

- max_res: độ phân giải cao nhất được yêu cầu. 512 = chỉ tải sơ bộ (thường là
  điểm lân cận), từ 1k trở lên = bạn thật sự đã đứng ở điểm đó.
- Thứ tự chỉ mang tính gần đúng vì trình xem tải trước các điểm lân cận.

Chạy: python visit_order.py
Kết quả: data/visit_order.csv và bảng tóm tắt in ra màn hình.
"""
import csv, json, os, re

HARS = ["www.lumo.co.uk.har", "www.lumo.co.uk1.har"]
POS = "data/sweep_positions.csv"
TILE = re.compile(r"/tiles/([0-9a-f]{32})/(\w+?)_face\d_\d+_\d+\.jpg")
RANK = {"512": 0, "1k": 1, "2k": 2, "4k": 3}

# Ranh giới toa ước lượng theo trục x, dựa trên các điểm đã biết (gần đúng)
def coach_by_x(x):
    if x < 19:
        return "E"
    if x < 44:
        return "D"
    if x < 72:
        return "C"
    if x < 96:
        return "B"
    return "A"


pos = {}
if os.path.exists(POS):
    for r in csv.DictReader(open(POS, encoding="utf-8-sig")):
        if r["x"]:
            pos[r["sweep"]] = r

visits = []  # mỗi HAR một dict: sweep -> thông tin
for path in HARS:
    v = {}
    if os.path.exists(path):
        har = json.load(open(path, encoding="utf-8"))
        for i, e in enumerate(har["log"]["entries"]):
            m = TILE.search(e["request"]["url"])
            if not m:
                continue
            sw, res = m.group(1), m.group(2)
            s = v.setdefault(sw, {"idx": i, "time": e.get("startedDateTime", ""), "res": res, "n": 0})
            s["n"] += 1
            if RANK.get(res, 0) > RANK.get(s["res"], 0):
                s["res"] = res
    visits.append(v)

all_ids = set().union(*[set(v) for v in visits]) if visits else set()


def key(sw):
    for v in visits:
        if sw in v:
            return (0, v[sw]["idx"])
    return (1, 0)


rows = []
for n, sw in enumerate(sorted(all_ids, key=key), 1):
    p = pos.get(sw)
    x = float(p["x"]) if p else None
    row = {
        "thu_tu": n, "sweep": sw,
        "max_res_har1": visits[0].get(sw, {}).get("res", ""),
        "max_res_har2": visits[1].get(sw, {}).get("res", "") if len(visits) > 1 else "",
        "gio_har1": visits[0].get(sw, {}).get("time", ""),
        "x": p["x"] if p else "",
        "toa_theo_room": p["toa_theo_room"] if p else "",
        "toa_uoc_luong": coach_by_x(x) if p else "",
        "tieu_de": p["tieu_de"] if p else "",
    }
    rows.append(row)

os.makedirs("data", exist_ok=True)
with open("data/visit_order.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

print(f"{len(rows)} sweep có ảnh trong HAR\n")
print("thu_tu  sweep     res(har1/har2)  x        toa")
for r in rows:
    x = f"{float(r['x']):7.1f}" if r["x"] else "      ?"
    print(f"{r['thu_tu']:>5}   {r['sweep'][:8]}  {r['max_res_har1'] or '-':>4}/{r['max_res_har2'] or '-':<4}"
          f"       {x}   {r['toa_theo_room'] or r['toa_uoc_luong'] or '?'}")
print("\nChi tiết: data/visit_order.csv")