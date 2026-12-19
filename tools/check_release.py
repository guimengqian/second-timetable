"""发布前检查：访谈未全部完成时禁止推到线上。运行：python3 -I tools/check_release.py"""
import json
import os
import sys

D = json.load(open(os.path.join(os.path.dirname(__file__), "..", "assets", "data", "story.json"), encoding="utf-8"))
iv = D["interviews"]
problems = [f"{r['id']} {r['alias']}（{r['school']}）" for r in iv["rows"] if not r["done"]]
problems += [f"叙事片段 {k}（{v['person']}）" for k, v in iv["slots"].items() if not v["text"].strip()]
problems += [f"{p} 的一周日程" for p in ("A", "B", "C") if p not in iv["weeks"]]
if problems:
    print(f"未完成 {len(problems)} 项，暂不能发布：")
    print("\n".join("  - " + p for p in problems))
    sys.exit(1)
print("访谈材料齐全，可以发布。")
