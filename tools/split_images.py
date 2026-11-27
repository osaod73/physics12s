#!/usr/bin/env python3
"""يقسّم صور الأسئلة على مجلدات (حد أقصى 100 صورة للمجلد) ويولّد img/images.json
الاستخدام:  python3 tools/split_images.py  مجلد_الصور_المصدر  [مجلد_الخروج]
- يقرأ physics.csv ليعرف الصور المستخدمة (سؤال، حل، خيارات) ويرتّبها حسب أول ورود لها.
- الصورة المشتركة بين عدة أسئلة (مثل p2) تُخزَّن مرة واحدة فقط.
- يضيف صور صفحة القوانين (ch*.jpg) إن وُجدت.
- ALIAS: اسم مفقود في المصدر -> اسم صورة موجودة تطابقه."""
import csv, json, os, shutil, sys
MAX = 100
ALIAS = {"p0": "zero"}
LAWS = ["ch1s1","ch1s2","ch1s31","ch1s32","ch1s33","ch2s4","ch2s5","ch3s6","ch3s7","ch3s8"]
src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(root, "img")
rows = list(csv.reader(open(os.path.join(root, "physics.csv"), encoding="utf-8-sig"), delimiter=";"))[1:]
order = []
def want(n):
    n = n.strip()
    if n and n not in order: order.append(n)
for r in rows:
    if len(r) >= 11 and r[5].strip():
        for c in (5, 7, 8, 9, 10, 6): want(r[c])
for n in LAWS: want(n)
missing, mapping, files = [], {}, []
for n in order:
    real = n if os.path.exists(os.path.join(src, n + ".jpg")) else ALIAS.get(n)
    if real and os.path.exists(os.path.join(src, real + ".jpg")):
        if real not in files: files.append(real)
        mapping[n] = real
    else:
        missing.append(n)
if os.path.isdir(out): shutil.rmtree(out)
loc = {}
for i, real in enumerate(files):
    d = "%02d" % (i // MAX + 1)
    os.makedirs(os.path.join(out, d), exist_ok=True)
    shutil.copy(os.path.join(src, real + ".jpg"), os.path.join(out, d, real + ".jpg"))
    loc[real] = d + "/" + real
json.dump({n: loc[r] for n, r in mapping.items()}, open(os.path.join(out, "images.json"), "w"), separators=(",", ":"))
print("صور:", len(files), "| مجلدات:", (len(files) + MAX - 1) // MAX, "| مفقودة:", missing)
