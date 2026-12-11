"""
Gom các thư mục sweep đã tải theo toa:
  tour_ordered/001_A_8a724482  ->  tour_ordered/A/001_8a724482
và cập nhật cột folder trong tour_ordered/index.csv.

Chỉ di chuyển thư mục, không xóa hay tải lại ảnh. Chạy lại nhiều lần vẫn an toàn.
Chạy: python group_by_coach.py
"""
import argparse, csv, os, re, shutil
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--material", help="thư mục chứa tour_ordered/ (mặc định: tự tìm material/ từ vị trí script)")
args = ap.parse_args()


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


OUT = str(find_material() / "tour_ordered")
if not os.path.isdir(OUT):
    raise SystemExit(f"Không thấy thư mục {OUT}. Dùng --material <thư mục chứa tour_ordered>.")
print("Thư mục ảnh:", OUT)
PAT = re.compile(r"^(\d{3})_([A-Za-z]+)_([0-9a-f]{8})$")

moved = {}
for name in sorted(os.listdir(OUT)):
    src = f"{OUT}/{name}"
    m = PAT.match(name)
    if not (m and os.path.isdir(src)):
        continue
    stt, coach, h = m.groups()
    dst = f"{OUT}/{coach}/{stt}_{h}"
    if os.path.exists(dst):
        print("Bỏ qua (đã có):", dst)
        continue
    os.makedirs(f"{OUT}/{coach}", exist_ok=True)
    shutil.move(src, dst)
    moved[name] = f"{coach}/{stt}_{h}"

idx = f"{OUT}/index.csv"
if moved and os.path.exists(idx):
    rows = list(csv.DictReader(open(idx, encoding="utf-8-sig")))
    for r in rows:
        r["folder"] = moved.get(r["folder"], r["folder"])
    with open(idx, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

print(f"Đã chuyển {len(moved)} thư mục.\n")
for coach in sorted(d for d in os.listdir(OUT) if os.path.isdir(f"{OUT}/{d}")):
    n = len([d for d in os.listdir(f"{OUT}/{coach}") if os.path.isdir(f"{OUT}/{coach}/{d}")])
    print(f"  {coach:<3} {n} sweep")