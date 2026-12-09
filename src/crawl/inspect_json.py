"""
In cấu trúc của một file JSON lớn (khóa, kiểu, số phần tử, 1 phần tử mẫu)
để biết dữ liệu sweep / tọa độ / URL ảnh nằm ở đâu.

Chạy:
  python inspect_json.py data\\013_my.matterport.com_api_mp_models_graph.json > structure.txt
Rồi mở structure.txt và gửi nội dung cho Claude.
"""
import json, re, sys

MAX_DEPTH = 8
MAX_KEYS = 40


def short(v):
    s = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
    s = re.sub(r"(t=)[^&\"\s]{20,}", r"\1<token>", s)  # che token
    return s[:120]


def show(o, name="$", depth=0):
    pad = "  " * depth
    if isinstance(o, dict):
        print(f"{pad}{name}  dict[{len(o)}]")
        if depth >= MAX_DEPTH:
            return
        for i, (k, v) in enumerate(o.items()):
            if i >= MAX_KEYS:
                print(f"{pad}  ... (+{len(o) - MAX_KEYS} khóa nữa)")
                break
            show(v, k, depth + 1)
    elif isinstance(o, list):
        print(f"{pad}{name}  list[{len(o)}]")
        if o and depth < MAX_DEPTH:
            show(o[0], "[0]", depth + 1)
    else:
        print(f"{pad}{name} = {short(o)}")


show(json.load(open(sys.argv[1], encoding="utf-8")))