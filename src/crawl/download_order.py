"""
Tải cubemap của TẤT CẢ sweep trong data/all_sweeps.csv, đánh số theo thứ tự đi
dọc tàu từ Coach A -> Coach E, và ghép tile thành 6 mặt.

Chuẩn bị: xuất HAR MỚI (token cũ đã hết hạn) vào cùng thư mục với script.
Script tự chọn token còn hạn lâu nhất trong các file *.har.

Ví dụ:
  python download_ordered.py --limit 3        thử 3 sweep đầu (nên làm trước)
  python download_ordered.py                  tải tất cả ở 2k
  python download_ordered.py --res 4k         chất lượng cao hơn, dung lượng lớn
  python download_ordered.py --coach A B      chỉ một số toa
  python download_ordered.py --swap           đổi thứ tự x/y của tile nếu ảnh bị xáo
  python download_ordered.py --attachments    tải thêm file đính kèm trong data/assets.txt

Kết quả: tour_ordered/<STT>_<toa>_<sweep8>/face0.jpg ... face5.jpg
         tour_ordered/index.csv  (thứ tự, tọa độ, phòng, độ phân giải, trạng thái)
"""
import argparse, csv, glob, io, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.parse import unquote, urlparse

import requests
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("--res", default="2k", choices=["512", "1k", "2k", "4k"])
ap.add_argument("--coach", nargs="*")
ap.add_argument("--limit", type=int)
ap.add_argument("--swap", action="store_true")
ap.add_argument("--attachments", action="store_true")
ap.add_argument("--force", action="store_true", help="bỏ qua cảnh báo token hết hạn")
ap.add_argument("--har", nargs="*", help="danh sách file HAR (mặc định: tất cả *.har)")
args = ap.parse_args()

SWEEPS_CSV, OUT = "data/all_sweeps.csv", "tour_ordered"
TILE = 512
GRID = {"512": 1, "1k": 2, "2k": 4, "4k": 8}
ORDER = ["4k", "2k", "1k", "512"]
HEADERS = {"Referer": "https://www.lumo.co.uk2/", "User-Agent": "Mozilla/5.0"}

# ---------- 1. Lấy base URL + token mới nhất từ HAR ----------
PAT = re.compile(r"^(?P<base>.*/assets/~/tiles/)[0-9a-f]{32}/\w+?_face\d_\d+_\d+\.jpg$")
EXP = re.compile(r"[?&]t=2-[0-9a-f]+-(\d+)-\d+")
har_paths = args.har or sorted(glob.glob("*.har"))
best = None  # (hạn, base, query)
for path in har_paths:
    har = json.load(open(path, encoding="utf-8"))
    for e in har["log"]["entries"]:
        p = urlparse(e["request"]["url"])
        m = PAT.match(f"{p.scheme}://{p.netloc}{p.path}")
        if not m:
            continue
        mm = EXP.search("?" + p.query)
        exp = int(mm.group(1)) if mm else 0
        if best is None or exp > best[0]:
            best = (exp, m["base"], p.query)
if not best:
    sys.exit("Không tìm thấy URL tile trong các file HAR: " + ", ".join(har_paths))
exp, base, query = best
if exp:
    when = datetime.fromtimestamp(exp, timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    if exp < time.time():
        print(f"Token trong HAR đã hết hạn ({when}). Hãy xuất HAR mới rồi chạy lại.")
        if not args.force:
            sys.exit(1)
    else:
        print(f"Token còn hạn đến {when}")

# ---------- 2. Đọc danh sách sweep, sắp xếp A -> E ----------
def coach_of(r):
    t = r.get("toa_theo_room", "")
    if t.startswith("cab_dau_"):
        return t[-1]           # buồng lái thuộc toa ở đầu đó
    return t or "CD"           # phòng chưa gán = khu giữa Coach C và D


rows = [r for r in csv.DictReader(open(SWEEPS_CSV, encoding="utf-8-sig")) if r["x"]]
rows.sort(key=lambda r: -float(r["x"]))
for i, r in enumerate(rows, 1):
    r["stt"], r["coach"] = i, coach_of(r)
    r["folder"] = f"{i:03d}_{r['coach']}_{r['sweep'][:8]}"
todo = [r for r in rows if not args.coach or r["coach"] in args.coach]
if args.limit:
    todo = todo[:args.limit]
print(f"{len(rows)} sweep trong tour, sẽ tải {len(todo)} sweep ở độ phân giải {args.res}")

# ---------- 3. Tải ----------
S = requests.Session()
S.headers.update(HEADERS)


def get(u, tries=3):
    for i in range(tries):
        try:
            r = S.get(u, timeout=30)
            if r.status_code == 200:
                return 200, r.content
            if r.status_code in (401, 403, 404):
                return r.status_code, None
        except requests.RequestException:
            pass
        time.sleep(1 + i)
    return 0, None


def url(sw, res, f, x, y):
    return f"{base}{sw}/{res}_face{f}_{x}_{y}.jpg?{query}"


def pick_res(sw):
    for res in ORDER[ORDER.index(args.res):]:
        st, _ = get(url(sw, res, 0, 0, 0))
        if st == 200:
            return res
        if st in (401, 403):
            return "AUTH"
    return None


def download(sw, outdir):
    res = pick_res(sw)
    if res in (None, "AUTH"):
        return res, 0
    n, missing = GRID[res], 0
    os.makedirs(outdir, exist_ok=True)
    coords = [(x, y) for x in range(n) for y in range(n)]
    for f in range(6):
        img = Image.new("RGB", (n * TILE, n * TILE))

        def one(c, f=f):
            return c, get(url(sw, res, f, c[0], c[1]))[1]

        with ThreadPoolExecutor(8) as ex:
            for (x, y), data in ex.map(one, coords):
                if not data:
                    missing += 1
                    continue
                t = Image.open(io.BytesIO(data)).convert("RGB")
                px, py = (y, x) if args.swap else (x, y)
                img.paste(t, (px * TILE, py * TILE))
        img.save(f"{outdir}/face{f}.jpg", quality=95)
    return res, missing


os.makedirs(OUT, exist_ok=True)
index = []
try:
    for k, r in enumerate(todo, 1):
        d = f"{OUT}/{r['folder']}"
        if all(os.path.exists(f"{d}/face{f}.jpg") for f in range(6)):
            res, missing, status = "", 0, "da_co"
        else:
            res, missing = download(r["sweep"], d)
            if res == "AUTH":
                sys.exit("Bị từ chối (401/403): token không dùng được. Xuất HAR mới rồi chạy lại.")
            status = "loi_khong_co_anh" if res is None else ("thieu_tile" if missing else "ok")
        print(f"[{k}/{len(todo)}] {r['folder']}  {res or '-'}  {status}" + (f" ({missing} tile thiếu)" if missing else ""))
        index.append({"stt": r["stt"], "folder": r["folder"], "sweep": r["sweep"], "coach": r["coach"],
                      "x": r["x"], "y": r["y"], "z": r["z"], "room": r["room"], "floor": r["floor"],
                      "anchor": r["anchor"], "neighbors": r["neighbors"],
                      "resolution": res, "status": status})
finally:
    if index:
        with open(f"{OUT}/index.csv", "w", newline="", encoding="utf-8-sig") as fh:
            w = csv.DictWriter(fh, fieldnames=list(index[0].keys()))
            w.writeheader()
            w.writerows(index)
        print(f"Đã ghi {OUT}/index.csv")

# ---------- 4. File đính kèm (tùy chọn) ----------
if args.attachments:
    if not os.path.exists("data/assets.txt"):
        print("Chưa có data/assets.txt. Chạy analyze_har.py với HAR mới trước.")
    else:
        os.makedirs("attachments", exist_ok=True)
        urls = sorted(set(open("data/assets.txt", encoding="utf-8").read().split()),
                      key=lambda u: ("width=" in u, u))
        done = set()
        for u in urls:
            name = unquote(os.path.basename(urlparse(u).path))
            if name in done or os.path.exists(f"attachments/{name}"):
                continue
            st, data = get(u)
            if data:
                open(f"attachments/{name}", "wb").write(data)
                done.add(name)
                print("Đính kèm:", name)
            elif st in (401, 403):
                print("Link đính kèm hết hạn:", name, "(chạy lại analyze_har.py với HAR mới)")