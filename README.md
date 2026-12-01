# 词汇总览 · CL Vocab Catalogue

What Chinese vocabulary Bukit View Secondary School students learn, and when: course (G1, G2, G3, Higher CL) → year (Sec 1–4) → 2027 term → unit → textbook section → word, with pinyin and English.

**Live:** <https://kaixinbuilds.github.io/cl-cihui/>

The words come from the CL unit's [词山学海 · Vocab Summit](https://btvssclunit.github.io/VocabSummit/) word lists, so word ids match Vocab Summit's. Terms come from the 2027 CL schemes of work. Sister sites: [Lumbung Kata](https://kaixinbuilds.github.io/ml-kosa-kata/) (ML) and [சொற்களஞ்சியம்](https://kaixinbuilds.github.io/tl-sorkalanjiyam/) (TL). All three are linked from the [MTL Curriculum Roadmap](https://kaixinbuilds.github.io/sec-mtl-roadmap/).

## Views

- **When**: words per course and year, term by term.
- **By unit**: the words for each unit, grouped by 2027 term, with Chinese explanations.
- **Chinese–English**: a plain table (Chinese, pinyin, English) for printing or CSV.

## Rebuilding the data

```bash
python3 tools/build_cl.py <dir with Vocab Summit data/g1.json g2.json g3.json hcl.json> "<drive>/2027/02 SOW and Guides/SOW"
```

Needs openpyxl. Static site, no build step, no student data.
