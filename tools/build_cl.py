#!/usr/bin/env python3
"""Build the CL catalogue data from the Vocab Summit word lists and the 2027 CL SOWs.

Usage:  python3 tools/build_cl.py <vocabsummit_data_dir> "<.../2027/02 SOW and Guides/SOW>"
<vocabsummit_data_dir> holds g1.json g2.json g3.json hcl.json from btvssclunit/VocabSummit/data.
Writes data/{g1,g2,g3,hcl}.json. Needs openpyxl (for the SOWs).
Word ids are Vocab Summit's own ids, so the two sites stay in step.
"""
import json, re, sys
from pathlib import Path
import openpyxl

vs, sowdir = Path(sys.argv[1]), Path(sys.argv[2])
out = Path(__file__).resolve().parent.parent / "data"
NUM = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6}
LVL = {"中一": 1, "中二": 2, "中三": 3, "中四": 4}
COURSE = {"g1": ("G1", "华文 G1（基础）"), "g2": ("G2", "华文 G2"), "g3": ("G3", "华文 G3（快捷）"), "hcl": ("HCL", "高级华文 HCL")}

def read_sow(c):
    ws = openpyxl.load_workbook(sowdir / f"2027 SOW CL {c} S1-4.xlsx", read_only=True, data_only=True)["S1-S4 SOW"]
    res = {}
    for r in ws.iter_rows(values_only=True):
        if not (r and len(r) > 1 and r[1] and "Units and teaching weeks" in str(r[1])):
            continue
        lvl = int(str(r[0])[1])
        for term, cell in enumerate(r[2:6], 1):
            lines = str(cell or "").split("\n")
            for i, l in enumerate(lines):
                m = re.match(r"^\s*(?:([12][AB])\s+)?U(\d)\s+(.*)$", l)
                if m:
                    en = lines[i + 1].strip() if i + 1 < len(lines) else ""
                    res[(lvl, int(m.group(2)))] = {"term": term, "code": (m.group(1) + " " if m.group(1) else "") + "U" + m.group(2),
                                                  "title_sow": m.group(3).strip(), "title_en": en}
    return res

for f, (cid, cname) in COURSE.items():
    src = json.loads((vs / f"{f}.json").read_text(encoding="utf-8"))
    sow = read_sow(cid)
    levels, n = [], 0
    for L in src["levels"]:
        ln = LVL[L["level"]]
        units = []
        for U in L["units"]:
            un = NUM[U["unit"][-1]]
            s = sow.get((ln, un), {})
            comps = []
            for C in U["components"]:
                ws = [{k: w[k] for k in ("id", "w", "py", "pos", "zh", "en") if w.get(k)} for w in C["words"]]
                n += len(ws)
                comps.append({"component": C["component"], "text": C.get("textTitle", ""), "words": ws})
            u = {"unit": U["unit"], "n": un, "code": s.get("code", f"U{un}"), "title": U["theme"], "title_en": s.get("title_en", ""),
                 "term": s.get("term"), "components": comps}
            if s and re.sub(r"\s", "", s["title_sow"]) != re.sub(r"\s", "", U["theme"]):
                u["title_sow"] = s["title_sow"]
            units.append(u)
        levels.append({"level": L["level"], "n": ln, "units": units})
    meta = {"course": cid, "courseName": cname, "generated": "2026-12-01", "wordCount": n, "schemaVersion": 1,
            "sources": [f"Vocab Summit {src['meta'].get('source','')} (generated {src['meta'].get('generated','')})", f"2027 SOW CL {cid} S1-4"]}
    (out / f"{f}.json").write_text(json.dumps({"meta": meta, "levels": levels}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    miss = [(l["n"], u["n"]) for l in levels for u in l["units"] if not u["term"]]
    diff = [(l["n"], u["n"], u["title"], u["title_sow"]) for l in levels for u in l["units"] if "title_sow" in u]
    print(cid, n, "no term:", miss, "title differs:", diff)
