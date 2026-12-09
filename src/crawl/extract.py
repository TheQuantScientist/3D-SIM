"""
Trích danh sách sweep + vị trí từ trang my.matterport.com/show/?m=... trong HAR.
Trang HTML này nhúng sẵn dữ liệu của model (thường trong MP_PREFETCHED_MODELDATA),
nên các script trước chỉ đọc JSON đã bỏ qua nó.

Chạy: python extract_sweeps.py
Kết quả:
  data/show_page_N.html   bản lưu trang HTML (để xem khi cần)
  data/all_sweeps.csv     toàn bộ sweep tìm được: vị trí, phòng, tầng, đã tải ảnh chưa
  data/context.txt        (chỉ khi không giải mã được) đoạn văn bản quanh ID để gửi cho Claude
"""
import ast, base64, csv, json, os, re, warnings

warnings.filterwarnings("ignore")
HARS = ["www.lumo.co.uk.har", "www.lumo.co.uk1.har"]
OUT, TOUR = "data", "tour"
os.makedirs(OUT, exist_ok=True)

ROOM_TO_COACH = {
    "tt6gm2a0463x9wmnx7rn6gugc": "A", "cdz3fkt38kae7tapstpt0eaeb": "B",
    "613htqkzf66zz7hf7n8kzszed": "C", "xy2x8mpaaqknp7q2c3nnbw1ma": "D",
    "h26t7ky77ew74yb0pg8qqf5rd": "E",
    "2qdmc5i9byxi79ry1pxdkqzea": "D",      # khu WC của Coach D
    "8cf76ax8hir": "E",                    # khu WC của Coach E
    "m8npxsuk79xy21dd09x9wtped": "cab_dau_A", "19ab05tns5h6y4qm42esqqpea": "cab_dau_E",
}
KEYS = ("sweepUuid", "sweepId")
HEX32 = re.compile(r"^[0-9a-f]{32}$")


def text_of(e):
    c = e["response"].get("content", {})
    t = c.get("text") or ""
    if t and c.get("encoding") == "base64":
        try:
            t = base64.b64decode(t).decode("utf-8", "ignore")
        except Exception:
            t = ""
    return t


def read_js_string(s, i):
    """s[i] là dấu nháy mở; trả về (nội dung thô, vị trí dấu nháy đóng)."""
    q, j, buf = s[i], i + 1, []
    while j < len(s):
        c = s[j]
        if c == "\\":
            buf.append(s[j:j + 2]); j += 2; continue
        if c == q:
            return "".join(buf), j
        buf.append(c); j += 1
    return None, None


def blobs(text):
    t = text.lstrip()
    if t[:1] in "{[":
        try:
            yield json.loads(t)
        except Exception:
            pass
        return
    for m in re.finditer(r"MP_PREFETCHED_MODELDATA\s*=\s*(?:parseJSON|JSON\.parse)\(\s*([\"'])", text):
        i = m.end() - 1
        inner, _ = read_js_string(text, i)
        if inner is None:
            continue
        q = text[i]
        try:
            s = json.loads(q + inner + q) if q == '"' else ast.literal_eval(q + inner + q)
            yield json.loads(s)
        except Exception as ex:
            print("  không giải mã được MP_PREFETCHED_MODELDATA:", ex)
    for m in re.finditer(r"MP_PREFETCHED_MODELDATA\s*=\s*\{", text):
        try:
            obj, _ = json.JSONDecoder().raw_decode(text, m.end() - 1)
            yield obj
        except Exception:
            pass


sweeps = {}


def walk(o, stack):
    if isinstance(o, dict):
        for k in KEYS:
            sw = o.get(k)
            if isinstance(sw, str) and HEX32.match(sw.replace("-", "")):
                sw = sw.replace("-", "")
                ctx = [o] + stack[::-1][:4]
                pos = next((c["position"] for c in ctx
                            if isinstance(c.get("position"), dict) and "x" in c["position"]), None)
                room = next((c["room"]["id"] for c in ctx
                             if isinstance(c.get("room"), dict) and c["room"].get("id")), "")
                floor = next((c["floor"]["id"] for c in ctx
                              if isinstance(c.get("floor"), dict) and c["floor"].get("id")), "")
                nb = next((c["neighbors"] for c in ctx if isinstance(c.get("neighbors"), list)), [])
                anchor = stack[-1].get("id", "") if stack and isinstance(stack[-1].get("id"), str) else ""
                rec = sweeps.setdefault(sw, {"sweep": sw})
                if pos and "x" not in rec:
                    rec.update(x=pos.get("x"), y=pos.get("y"), z=pos.get("z"))
                rec.setdefault("room", room); rec.setdefault("floor", floor)
                rec.setdefault("anchor", anchor)
                if nb and not rec.get("neighbors"):
                    rec["neighbors"] = ";".join(str(n) for n in nb)
        for v in o.values():
            walk(v, stack + [o])
    elif isinstance(o, list):
        for v in o:
            walk(v, stack)


n_page = 0
context_written = False
for path in HARS:
    if not os.path.exists(path):
        continue
    har = json.load(open(path, encoding="utf-8"))
    for i, e in enumerate(har["log"]["entries"]):
        url = e["request"]["url"]
        if "/tiles/" in url:
            continue
        txt = text_of(e)
        if not txt or ("sweepUuid" not in txt and "MP_PREFETCHED_MODELDATA" not in txt):
            continue
        if "/show" in url:
            n_page += 1
            open(f"{OUT}/show_page_{n_page}.html", "w", encoding="utf-8").write(txt)
            print(f"{path} [{i}] trang show: {len(txt)} ký tự, đã lưu show_page_{n_page}.html")
        got = False
        for blob in blobs(txt):
            got = True
            walk(blob, [])
        if "/show" in url and not got and not context_written:
            m = re.search(r"[0-9a-f]{32}", txt)
            if m:
                a = max(0, m.start() - 600)
                open(f"{OUT}/context.txt", "w", encoding="utf-8").write(txt[a:m.end() + 1400])
                context_written = True
                print("  chưa giải mã được; đã ghi đoạn quanh ID vào data/context.txt")

rows = []
for sw, r in sweeps.items():
    r["co_thu_muc_tour"] = os.path.isdir(f"{TOUR}/{sw}")
    r["toa_theo_room"] = ROOM_TO_COACH.get(r.get("room", ""), "")
    rows.append(r)
rows.sort(key=lambda r: (r.get("x") is None, -(r.get("x") or 0)))

cols = ["sweep", "x", "y", "z", "room", "toa_theo_room", "floor", "anchor", "neighbors", "co_thu_muc_tour"]
with open(f"{OUT}/all_sweeps.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
    w.writeheader()
    w.writerows(rows)

with_pos = [r for r in rows if r.get("x") is not None]
print(f"\nTổng sweep tìm được: {len(rows)} | có vị trí: {len(with_pos)}")
print(f"Đã có ảnh trong tour/: {len([r for r in rows if r['co_thu_muc_tour']])}"
      f" | chưa tải ảnh: {len([r for r in rows if not r['co_thu_muc_tour']])}")
print("Chi tiết: data/all_sweeps.csv")