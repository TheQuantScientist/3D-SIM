"""
Gắn các thư mục sweep trong tour/ với vị trí (x, y, z), phòng và toa,
bằng cách tìm sweepUuid trong các JSON đã trích ở data/.

Chạy (trong thư mục có data/ và tour/):
  python link_sweeps.py

Kết quả: data/sweep_positions.csv và bản tóm tắt in ra màn hình.
"""
import csv, glob, json, os, re
from collections import defaultdict

DATA, TOUR = "data", "tour"
ID = re.compile(r"(?<![0-9a-f])[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}(?![0-9a-f])")

# room id (lấy từ tags.csv) -> toa
ROOM_TO_COACH = {
    "tt6gm2a0463x9wmnx7rn6gugc": "A",
    "cdz3fkt38kae7tapstpt0eaeb": "B",
    "613htqkzf66zz7hf7n8kzszed": "C",
    "xy2x8mpaaqknp7q2c3nnbw1ma": "D",
    "h26t7ky77ew74yb0pg8qqf5rd": "E",
    "m8npxsuk79xy21dd09x9wtped": "cab_dau_A",
    "19ab05tns5h6y4qm42esqqpea": "cab_dau_E",
    "2qdmc5i9byxi79ry1pxdkqzea": "cua_giua_D_C",
}


def coach_by_x(x):
    """Ước lượng thô: trung điểm giữa các tag 'This is Coach X' trên trục x."""
    for lim, c in ((25.7, "E"), (52.8, "D"), (78.8, "C"), (102.1, "B")):
        if x < lim:
            return c
    return "A"


def d(o):
    return o if isinstance(o, dict) else {}


tour_ids = set(os.listdir(TOUR)) if os.path.isdir(TOUR) else set()
found, seen_in = {}, defaultdict(set)


def walk(o, title, fname):
    if isinstance(o, dict):
        t = o.get("title") or o.get("label") or title
        loc = o.get("snapshotLocation")
        if isinstance(loc, dict):
            anc = d(loc.get("anchor"))
            sw = (d(anc.get("pano")).get("sweepUuid") or "").replace("-", "")
            pos = d(loc.get("position"))
            if sw and "x" in pos:
                found.setdefault(sw, {
                    "x": pos["x"], "y": pos.get("y"), "z": pos.get("z"),
                    "room": d(anc.get("room")).get("id", ""),
                    "title": t if isinstance(t, str) else "",
                })
        for v in o.values():
            walk(v, t, fname)
    elif isinstance(o, list):
        for v in o:
            walk(v, title, fname)


for path in sorted(glob.glob(f"{DATA}/*.json")):
    fname = os.path.basename(path)
    text = open(path, encoding="utf-8").read()
    for m in ID.findall(text):
        seen_in[m.replace("-", "")].add(fname[:3])
    walk(json.loads(text), None, fname)

rows = []
for sw in sorted(set(found) | tour_ids):
    f = found.get(sw)
    rows.append({
        "sweep": sw,
        "co_thu_muc_tour": sw in tour_ids,
        "x": f["x"] if f else "", "y": f["y"] if f else "", "z": f["z"] if f else "",
        "room_id": f["room"] if f else "",
        "toa_theo_room": ROOM_TO_COACH.get(f["room"], "") if f else "",
        "toa_uoc_luong_theo_x": coach_by_x(f["x"]) if f else "",
        "tieu_de": f["title"] if f else "",
        "xuat_hien_trong_file": ",".join(sorted(seen_in.get(sw, []))),
    })
# A (x lớn) -> E (x nhỏ); dòng không có vị trí xuống cuối
rows.sort(key=lambda r: (r["x"] == "", -(r["x"] or 0)))

with open(f"{DATA}/sweep_positions.csv", "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

have_pos = [r for r in rows if r["co_thu_muc_tour"] and r["x"] != ""]
in_json = [r for r in rows if r["co_thu_muc_tour"] and r["x"] == "" and r["xuat_hien_trong_file"]]
nowhere = [r for r in rows if r["co_thu_muc_tour"] and r["x"] == "" and not r["xuat_hien_trong_file"]]
print(f"Thư mục trong tour/: {len(tour_ids)}")
print(f"  có vị trí:                         {len(have_pos)}")
print(f"  thấy trong JSON nhưng chưa có vị trí: {len(in_json)}")
print(f"  không thấy trong JSON nào:         {len(nowhere)}")
print(f"Sweep có vị trí nhưng chưa tải ảnh:  {len([r for r in rows if not r['co_thu_muc_tour']])}")
print("Chi tiết: data/sweep_positions.csv")