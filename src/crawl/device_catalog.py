"""
Lập danh mục thiết bị từ dữ liệu gốc của tour (62 Points of Interest), kèm tọa độ
theo mét, sweep gần nhất và hướng nhìn tới thiết bị. Không cần AI xem ảnh.

Chạy:
  python device_catalog.py            tạo bảng (nhanh, không dùng ảnh)
  python device_catalog.py --sheets   tạo thêm 1 ảnh tổng hợp nhỏ cho mỗi loại thiết bị

Kết quả trong thư mục devices/:
  devices.csv / devices.json   từng thiết bị: toa, x/y/z (m), hướng pháp tuyến, sweep gần nhất,
                               góc nhìn từ sweep tới thiết bị, file đính kèm, mô tả
  devices_summary.csv          mỗi loại thiết bị một dòng: số lượng, toa nào có
  sheets/<loai>.jpg            (với --sheets) 6 mặt cubemap của sweep gần nhất, xếp 3x2, thu nhỏ

Lưu ý: vị trí tag do người dựng tour đặt bằng tay nên là xấp xỉ.
"""
import argparse, csv, glob, json, math, os, re
from collections import defaultdict

ap = argparse.ArgumentParser()
ap.add_argument("--sheets", action="store_true")
ap.add_argument("--material", help="thư mục chứa tour_ordered/ (mặc định: tự tìm material/)")
ap.add_argument("--data", help="thư mục chứa all_sweeps.csv và các JSON (mặc định: tự tìm data/)")
ap.add_argument("--max-dist", type=float, default=6.0, help="khoảng cách tối đa (m) tới sweep có ảnh khi tạo ảnh tổng hợp")
args = ap.parse_args()

from pathlib import Path


def find_material():
    if args.material:
        return Path(args.material)
    here = Path(__file__).resolve().parent
    for p in [here, *here.parents, Path.cwd()]:
        if (p / "materials" / "tour_ordered").is_dir():
            return p / "materials"
        if (p / "tour_ordered").is_dir():
            return p
    return Path.cwd()


MAT = find_material()
_cands = [Path(args.data)] if args.data else [MAT / "data", MAT.parent / "data", Path.cwd() / "data"]
DATA = next((str(c) for c in _cands if (c / "all_sweeps.csv").exists()), str(_cands[0]))
TOUR, OUT = str(MAT / "tour_ordered"), str(MAT / "devices")
print(f"material: {MAT}\ndata:     {DATA}")
os.makedirs(f"{OUT}/sheets", exist_ok=True)

ROOM_TO_COACH = {
    "tt6gm2a0463x9wmnx7rn6gugc": "A", "cdz3fkt38kae7tapstpt0eaeb": "B",
    "613htqkzf66zz7hf7n8kzszed": "C", "xy2x8mpaaqknp7q2c3nnbw1ma": "D",
    "h26t7ky77ew74yb0pg8qqf5rd": "E", "2qdmc5i9byxi79ry1pxdkqzea": "D",
    "8cf76ax8hir": "E", "m8npxsuk79xy21dd09x9wtped": "A", "19ab05tns5h6y4qm42esqqpea": "E",
}


def coach_by_x(x):  # ước lượng thô khi tag không có room
    for lim, c in ((19, "E"), (44, "D"), (72, "C"), (96, "B")):
        if x < lim:
            return c
    return "A"


def find_tags():
    best = []

    def walk(o):
        nonlocal best
        if isinstance(o, dict):
            mt = o.get("mattertags")
            if isinstance(mt, list) and mt and isinstance(mt[0], dict) and "anchorPosition" in mt[0]:
                if len(mt) > len(best):
                    best = mt
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    for p in sorted(glob.glob(f"{DATA}/*.json")):
        try:
            walk(json.load(open(p, encoding="utf-8")))
        except Exception:
            pass
    return best


tags = find_tags()
if not tags:
    raise SystemExit("Không tìm thấy mattertags trong data/*.json. Chạy analyze_har.py trước.")

sweeps = []
for r in csv.DictReader(open(f"{DATA}/all_sweeps.csv", encoding="utf-8-sig")):
    if r["x"]:
        sweeps.append((r["sweep"], float(r["x"]), float(r["y"]), float(r["z"])))

# sweep nào đã có ảnh (cả bố cục phẳng cũ lẫn theo toa)
have = {}
for p in glob.glob(f"{TOUR}/*") + glob.glob(f"{TOUR}/*/*"):
    m = re.search(r"([0-9a-f]{8})$", p)
    if m and os.path.exists(f"{p}/face0.jpg"):
        have[m.group(1)] = p


def nearest(pos, only_with_images=False):
    best = None
    for sw, x, y, z in sweeps:
        if only_with_images and sw[:8] not in have:
            continue
        d = math.dist(pos, (x, y, z))
        if best is None or d < best[0]:
            best = (d, sw, x, y, z)
    return best


devices = []
for t in tags:
    a = t["anchorPosition"]
    pos = (a["x"], a["y"], a["z"])
    room = (t.get("room") or {}).get("id", "")
    coach = ROOM_TO_COACH.get(room) or coach_by_x(a["x"])
    n = nearest(pos)
    ni = nearest(pos, True)
    ref = ni or n
    az = el = None
    if ref:
        dx, dy, dz = pos[0] - ref[2], pos[1] - ref[3], pos[2] - ref[4]
        az = round(math.degrees(math.atan2(dy, dx)), 1)
        el = round(math.degrees(math.atan2(dz, math.hypot(dx, dy))), 1)
    sn = t.get("stemNormal") or {}
    devices.append({
        "id": t["id"], "label": t["label"].strip(),
        "label_norm": re.sub(r"\s+", " ", t["label"].strip().lower()),
        "coach": coach, "x": round(a["x"], 3), "y": round(a["y"], 3), "z_height_m": round(a["z"], 3),
        "facing_normal": f"{sn.get('x', 0):.2f};{sn.get('y', 0):.2f};{sn.get('z', 0):.2f}",
        "icon": t.get("icon", ""), "room": room,
        "nearest_sweep": n[1] if n else "", "nearest_dist_m": round(n[0], 2) if n else "",
        "sweep_with_images": ni[1] if ni else "", "images_dist_m": round(ni[0], 2) if ni else "",
        "images_folder": have.get(ni[1][:8], "") if ni else "",
        "view_azimuth_deg": az, "view_elevation_deg": el,
        "attachments": ";".join(f["filename"] for f in t.get("fileAttachments", []) if f.get("filename")),
        "description": (t.get("description") or "").replace("\r", "").strip(),
    })

devices.sort(key=lambda d: (-d["x"]))
with open(f"{OUT}/devices.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=list(devices[0].keys()))
    w.writeheader()
    w.writerows(devices)
json.dump(devices, open(f"{OUT}/devices.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

groups = defaultdict(list)
for d in devices:
    groups[d["label_norm"]].append(d)
summary = []
for k, g in sorted(groups.items(), key=lambda kv: -len(kv[1])):
    summary.append({
        "thiet_bi": g[0]["label"], "so_luong": len(g),
        "toa": ",".join(sorted({d["coach"] for d in g})), "icon": g[0]["icon"],
        "chieu_cao_z_m": ";".join(f"{d['z_height_m']:.2f}" for d in g),
        "co_dinh_kem": bool(any(d["attachments"] for d in g)),
        "mo_ta": g[0]["description"][:160].replace("\n", " "),
    })
with open(f"{OUT}/devices_summary.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=list(summary[0].keys()))
    w.writeheader()
    w.writerows(summary)

print(f"{len(devices)} thiết bị/POI, {len(summary)} loại khác nhau")
print(f"Có ảnh gần (<= {args.max_dist} m): {len([d for d in devices if d['images_folder'] and d['images_dist_m'] <= args.max_dist])}")
print("Top loại thiết bị:")
for s in summary[:12]:
    print(f"  {s['so_luong']:>2}x {s['thiet_bi']}  [{s['toa']}]")

if args.sheets:
    from PIL import Image, ImageDraw

    T = 400
    made = 0
    for k, g in groups.items():
        cand = [d for d in g if d["images_folder"] and d["images_dist_m"] <= args.max_dist]
        if not cand:
            continue
        d = min(cand, key=lambda d: d["images_dist_m"])
        sheet = Image.new("RGB", (T * 3, T * 2 + 36), "white")
        dr = ImageDraw.Draw(sheet)
        for i in range(6):
            im = Image.open(f"{d['images_folder']}/face{i}.jpg").convert("RGB").resize((T, T))
            sheet.paste(im, ((i % 3) * T, 36 + (i // 3) * T))
            dr.text(((i % 3) * T + 6, 40 + (i // 3) * T), f"face{i}", fill="yellow")
        dr.text((6, 10), f"{d['label']} | toa {d['coach']} | cao {d['z_height_m']} m | "
                         f"azimuth {d['view_azimuth_deg']} el {d['view_elevation_deg']} | cach sweep {d['images_dist_m']} m", fill="black")
        slug = re.sub(r"[^a-z0-9]+", "_", k)[:50]
        sheet.save(f"{OUT}/sheets/{slug}.jpg", quality=80)
        made += 1
    print(f"Đã tạo {made} ảnh tổng hợp trong {OUT}/sheets/")