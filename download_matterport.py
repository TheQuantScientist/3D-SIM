"""
Tải toàn bộ cubemap từ tour Matterport và ghép tile thành 6 mặt hoàn chỉnh.
Đọc nhiều file HAR và gộp danh sách sweep lại.

Cách dùng:
  pip install requests pillow
  python download_matterport.py
      -> đọc www.lumo.co.uk.har và www.lumo.co.uk1.har trong thư mục hiện tại
  python download_matterport.py a.har b.har
      -> đọc các file HAR bạn chỉ định

Kết quả: tour/<sweep_id>/face0.jpg ... face5.jpg
"""
import io, json, re, sys, os, requests
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

HARS = sys.argv[1:] or ["www.lumo.co.uk.har", "www.lumo.co.uk1.har"]
OUT = "tour"
TILE = 512
# độ phân giải thử từ cao xuống thấp; số tile mỗi cạnh của một mặt
RES = [("4k", 8), ("2k", 4), ("1k", 2), ("512", 1)]
HEADERS = {"Referer": "https://www.lumo.co.uk/", "User-Agent": "Mozilla/5.0"}

pat = re.compile(r"^(?P<base>.*/assets/~/tiles/)(?P<sweep>[0-9a-f]{32})/(?P<res>\w+)_face(?P<f>\d)_(?P<x>\d+)_(?P<y>\d+)\.jpg$")

# sweep -> (base, query). File HAR đọc sau sẽ ghi đè token của file đọc trước.
info = {}
fallback = None  # (base, query) dùng cho sweep không có trong HAR nào khác
for path in HARS:
    if not os.path.exists(path):
        print(f"Không thấy file: {path} (bỏ qua)")
        continue
    har = json.load(open(path, encoding="utf-8"))
    count = 0
    for e in har["log"]["entries"]:
        p = urlparse(e["request"]["url"])
        m = pat.match(f"{p.scheme}://{p.netloc}{p.path}")
        if m:
            info[m["sweep"]] = (m["base"], p.query)  # giữ token t=... và k=...
            fallback = (m["base"], p.query)
            count += 1
    print(f"{path}: {count} request tile")

if not info:
    sys.exit("Không tìm thấy URL tiles Matterport trong các file HAR.")
print(f"Tổng cộng {len(info)} sweep (đã gộp, loại trùng)")

def url(sweep, res, f, x, y):
    base, query = info[sweep]
    return f"{base}{sweep}/{res}_face{f}_{x}_{y}.jpg?{query}"

def fetch(u):
    try:
        r = requests.get(u, headers=HEADERS, timeout=30)
        return r.content if r.status_code == 200 else None
    except requests.RequestException:
        return None

def process(sweep):
    d = f"{OUT}/{sweep}"
    if all(os.path.exists(f"{d}/face{f}.jpg") for f in range(6)):
        print("Đã có", sweep)
        return
    os.makedirs(d, exist_ok=True)
    # chọn độ phân giải cao nhất có thật
    for res, n in RES:
        if fetch(url(sweep, res, 0, 0, 0)):
            break
    else:
        print("Bỏ qua", sweep, "(không tải được, token có thể hết hạn)")
        return
    for f in range(6):
        img = Image.new("RGB", (n * TILE, n * TILE))
        for x in range(n):
            for y in range(n):
                data = fetch(url(sweep, res, f, x, y))
                if data:
                    t = Image.open(io.BytesIO(data)).convert("RGB")
                    # nếu ảnh bị xáo trộn, đổi thành paste(t, (y*TILE, x*TILE))
                    img.paste(t, (x * TILE, y * TILE))
        img.save(f"{d}/face{f}.jpg", quality=95)
    print("OK", sweep, res)

with ThreadPoolExecutor(4) as ex:
    list(ex.map(process, sorted(info)))