"""
Trích dữ liệu gốc của tour từ file HAR: sweep (điểm chụp) + tọa độ,
Points of Interest (tag), và link file đính kèm (pdf, ảnh, video...).

Chạy:
  python analyze_har.py                      (mặc định đọc 2 file HAR của bạn)
  python analyze_har.py a.har b.har

Kết quả trong thư mục data/:
  *.json       mọi response JSON tìm thấy (dữ liệu gốc)
  sweeps.csv   id sweep, x, y, z, tầng, neighbors
  tags.csv     Points of Interest: nhãn, vị trí, mô tả
  assets.txt   link file đính kèm (pdf, jpg, mp4...)
  requests.txt danh sách request JSON/GraphQL kèm operationName
"""
import base64, csv, json, os, re, sys
from urllib.parse import urlparse

HARS = sys.argv[1:] or ["www.lumo.co.uk.har", "www.lumo.co.uk1.har"]
OUT = "data"
os.makedirs(OUT, exist_ok=True)
HEX32 = re.compile(r"^[0-9a-f]{32}$")
ASSET = re.compile(
    r"https?://[^\s\"']+?\.(?:pdf|jpe?g|png|webp|mp4|docx?|xlsx?|glb|obj)(?:\?[^\s\"']*)?", re.I)

sweeps, tags, assets, log = {}, {}, set(), []


def body(entry):
    c = entry["response"].get("content", {})
    t = c.get("text")
    if not t:
        return None
    if c.get("encoding") == "base64":
        try:
            t = base64.b64decode(t).decode("utf-8")
        except Exception:
            return None
    return t


def walk(o, src):
    if isinstance(o, dict):
        pos = o.get("position")
        oid = o.get("id")
        if isinstance(oid, str) and HEX32.match(oid) and isinstance(pos, dict) and "x" in pos and "z" in pos:
            fl = o.get("floor")
            nb = o.get("neighbors")
            sweeps.setdefault(oid, {
                "id": oid, "x": pos.get("x"), "y": pos.get("y"), "z": pos.get("z"),
                "floor": fl.get("id") if isinstance(fl, dict) else fl,
                "neighbors": ";".join(n for n in nb if isinstance(n, str)) if isinstance(nb, list) else "",
                "src": src,
            })
        if "label" in o and any(k in o for k in ("anchorPosition", "position", "stemVector")):
            a = o.get("anchorPosition") or o.get("position") or {}
            key = str(o.get("id") or o["label"])
            tags.setdefault(key, {
                "id": o.get("id", ""), "label": o.get("label"),
                "x": a.get("x") if isinstance(a, dict) else "",
                "y": a.get("y") if isinstance(a, dict) else "",
                "z": a.get("z") if isinstance(a, dict) else "",
                "description": o.get("description", ""),
                "raw": json.dumps(o, ensure_ascii=False)[:3000],
            })
        for v in o.values():
            walk(v, src)
    elif isinstance(o, list):
        for v in o:
            walk(v, src)
    elif isinstance(o, str):
        for m in ASSET.findall(o):
            assets.add(m)


n = 0
for path in HARS:
    if not os.path.exists(path):
        print("Không thấy file:", path)
        continue
    har = json.load(open(path, encoding="utf-8"))
    for e in har["log"]["entries"]:
        mime = e["response"].get("content", {}).get("mimeType", "")
        if mime.startswith(("image/", "video/", "font/")):
            continue
        txt = body(e)
        if not txt or txt.lstrip()[:1] not in "{[":
            continue
        try:
            data = json.loads(txt)
        except Exception:
            continue
        u = e["request"]["url"]
        p = urlparse(u)
        op = ""
        pd = e["request"].get("postData", {}).get("text")
        if pd:
            try:
                j = json.loads(pd)
                op = (j[0] if isinstance(j, list) else j).get("operationName", "")
            except Exception:
                pass
        n += 1
        name = re.sub(r"[^A-Za-z0-9._-]+", "_", f"{n:03d}_{p.netloc}{p.path}")[:100]
        json.dump(data, open(f"{OUT}/{name}.json", "w", encoding="utf-8"),
                  ensure_ascii=False, indent=1)
        log.append(f"{n:03d} {len(txt):>9} bytes  op={op or '-':<28} {u[:140]}")
        walk(data, name)

open(f"{OUT}/requests.txt", "w", encoding="utf-8").write("\n".join(log))
open(f"{OUT}/assets.txt", "w", encoding="utf-8").write("\n".join(sorted(assets)))

for fname, rows in (("sweeps.csv", sweeps), ("tags.csv", tags)):
    vals = list(rows.values())
    if vals:
        with open(f"{OUT}/{fname}", "w", newline="", encoding="utf-8-sig") as f:
            w = csv.DictWriter(f, fieldnames=list(vals[0].keys()))
            w.writeheader()
            w.writerows(vals)

print(f"{n} response JSON | {len(sweeps)} sweep | {len(tags)} tag/POI | {len(assets)} link file")
print("Xem data/requests.txt để biết request nào chứa dữ liệu gì.")