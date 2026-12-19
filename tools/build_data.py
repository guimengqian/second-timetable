"""由 research/ 下的原始表计算全部图表数据 → assets/data/story.json

运行：python3 -I tools/build_data.py
页面上的每个数字都应能在这里找到计算过程，或在 MANUAL 中找到来源链接。
"""
import csv
import json
import os
import re
from collections import Counter, defaultdict

ROOT = os.path.join(os.path.dirname(__file__), "..")
R = lambda *p: os.path.join(ROOT, "research", *p)


def read(path):
    with open(path, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


SKILLS = ["写作表达", "新闻采编与判断", "选题策划", "视频与视听制作", "平台与账号运营", "外语", "财经与商业知识",
          "用户与传播效果", "视觉与设计", "数据分析与指标", "编程与数据工具", "AI工具与大模型", "沟通协作（通用）"]


# 第二版：五类雇主；互联网按内容岗、数据分析岗分列
GROUPS = [
    ("中央媒体", "中央媒体", "央媒"),
    ("体制内", "地方媒体·事业单位·国企", "地方|国企"),
    ("市场化媒体", "市场化媒体", "市场化"),
    ("私企与外企", "私企与外企", "私企|外企"),
    ("互联网·内容岗", "互联网·内容岗", "互联网|内容"),
    ("互联网·数据岗", "互联网·数据岗", "互联网|数据"),
]
BANDS = {"写作表达": "新闻本领", "新闻采编与判断": "新闻本领", "选题策划": "新闻本领",
         "视频与视听制作": "视听与平台", "平台与账号运营": "视听与平台", "视觉与设计": "视听与平台",
         "外语": "语言与行业", "财经与商业知识": "语言与行业", "用户与传播效果": "语言与行业",
         "数据分析与指标": "数据与技术", "编程与数据工具": "数据与技术", "AI工具与大模型": "数据与技术",
         "沟通协作（通用）": "通用"}
BAND_ORDER = ["新闻本领", "视听与平台", "语言与行业", "数据与技术", "通用"]


def group_of(row):
    if row["group"] == "互联网大厂":
        return "互联网·数据岗" if row["job_category"] == "数据分析" else "互联网·内容岗"
    return row["group"]


def jobs_block():
    m = read(R("jd_skill_matrix.csv"))
    jd = {x["id"]: x for x in read(R("jd_all.csv"))}
    by = defaultdict(list)
    for x in m:
        by[group_of(x)].append(x)
    groups = [{"key": k, "label": lab, "short": sh, "n": len(by[k])} for k, lab, sh in GROUPS if by[k]]
    heat = [{"skill": s, "band": BANDS[s], "groups": [{"group": g["key"], "k": sum(int(x[s]) for x in by[g["key"]]), "n": g["n"]} for g in groups]}
            for s in sorted(SKILLS, key=lambda k: BAND_ORDER.index(BANDS[k]))]

    # 专业门槛：互联网合并为一行
    big = defaultdict(list)
    for x in m:
        big[x["group"]].append(x)
    labels = {"体制内": "地方媒体·事业单位·国企", "互联网大厂": "互联网大厂"}
    majors = []
    for g in ["中央媒体", "体制内", "市场化媒体", "私企与外企", "互联网大厂"]:
        rows = big.get(g)
        if not rows:
            continue
        c = Counter(x["专业表述"] for x in rows)
        majors.append({"group": g, "label": labels.get(g, g), "n": len(rows),
                       "限定": c.get("专业限定", 0), "优先": c.get("专业优先", 0),
                       "未提或不限": c.get("未提专业", 0) + c.get("专业不限", 0),
                       "点名新传": sum(int(x["提到新闻传播"]) for x in rows),
                       "点名理工数统计算机": sum(int(x["提到理工数统计算机"]) for x in rows)})
    rtype = Counter(x["recruit_type"] for x in jd.values())
    dates = sorted(x["publish_date"] for x in jd.values() if x["publish_date"])
    employers = len(set(re.split(r"[（(]", x["employer"])[0].strip() for x in jd.values()))
    return {"n_total": len(m), "groups": groups, "heat": heat, "majors": majors,
            "recruit_type": dict(rtype), "date_range": [dates[0], dates[-1]], "n_dated": len(dates), "n_employers": employers}


# 失眠段落里弹出的招聘原文（id 对应 research/jd_all.csv）
JD_QUOTES = [
    ("net-05", "具备SQL、Python等数据分析相关能力"),
    ("net-12", "熟练使用AIGC工具辅助内容创作，在过程中能够进行有效判断并修改，而非直接依赖生成结果"),
    ("mkt-01", "大学本科及以上学历，经济、管理、理工科等相关专业优先"),
    ("net-02", "统计学、应用数学、计算机等相关专业背景优先"),
    ("net-19", "熟练使用AI工具（如通用对话式AI、AI写作助手等）辅助内容策划与生产"),
    ("mkt-04", "一周至少能出勤3天，持续实习3个月及以上"),
    ("net-05", "能对AI的输出进行高质量判断，具备人机协同的工作意识和习惯"),
    ("net-20", "熟练使用AI工具（如通用对话式AI、Copilot等）辅助SQL/Python代码生成与数据分析"),
]


def quotes_block():
    jd = {x["id"]: x for x in read(R("jd_all.csv"))}
    out = []
    for i, q in JD_QUOTES:
        x = jd[i]
        t = " ".join(x[f] for f in ("requirements", "preferred", "responsibilities")).replace(" ", "")
        assert q.replace(" ", "") in t, f"引文与原文不符：{i} {q}"
        out.append({"id": i, "quote": q, "employer": x["employer"].split("（")[0], "title": x["title"], "url": x["url"]})
    return out


def courses_block():
    rows = read(R("courses.csv"))
    return {"n": len(rows), "by_program": dict(Counter(r.get("program_id", "") for r in rows))}


# 无法由 CSV 计算、直接取自公开原文的数字（附来源）
MANUAL = {
    "moe_0503_2024": {
        "total": 44,
        "by_major": [["网络与新媒体", 23], ["国际新闻与传播", 7], ["传播学", 6], ["数字出版", 4], ["时尚传播", 3], ["新闻学", 1]],
        "beijing": 5,
        "src": "http://www.moe.gov.cn/srcsite/A08/moe_1034/s4930/202504/W020250422312780758186.pdf",
    },
    "cuc_directions": {
        "rows": [
            ["传播学（智能与计算传播）", "2022开设，2024升级", 7, 24],
            ["传播学（舆情分析）", "2022年开设", 7, 24],
            ["新闻学（数据新闻）", "2014年开设实验班", 7, 24],
            ["新闻学（新闻舆论学）", "官网未注明开设年份", 3, 24],
            ["新闻学", "1959年开设", 2, 25],
            ["传播学", "国内最早的传播学本科之一", 2, 25],
        ],
        "rule": "课程名称含“数据”“计算”“Python”“网页抓取”“自然语言”“统计”“社会网络分析”计入；以“数字”命名者不计入",
        "src": "https://xinwenxueyuan.cuc.edu.cn/7492/list.htm",
    },
    "cuc_minor": {
        "blocks": [["新闻史论", 6], ["新闻采写编", 6], ["数据与数字新闻", 4]],
        "data_courses": [["数据新闻报道概论", 2, 32], ["数字新闻学原理", 2, 32]],
        "price_per_credit": 130, "degree_credits": 40, "cert_credits": 25, "plan": 150,
        "time": "周三晚、周五晚及周末",
        "src": "https://jwc.cuc.edu.cn/_upload/article/files/a2/61/24a43fbe4205b88bba7295844445/54f7d5f7-2be3-436a-89fb-38efc9aa90de.pdf",
    },
    "cuc_cut16": {
        "groups": [
            ["直接停招", "艺术类5个，2026年起取消校考", ["摄影", "漫画", "视觉传达设计", "新媒体艺术", "动画（游戏艺术方向）"], 5],
            ["备案撤销", "报道称“7个经管理工专业，2025年已完成教育部备案”，名单列出8个", ["国际经济与贸易", "社会学", "应用统计学", "会计学", "公共事业管理", "税收学", "数学与应用数学", "电子科学与技术"], 7],
            ["合并升级", "语言类4个，并入国际传播、双语播音等方向", ["翻译", "波斯语", "越南语", "另1个（报道未列名）"], 4],
        ],
        "added": ["智能视听工程", "智能工程与创意设计", "智能影像艺术", "游戏艺术设计"],
        "src": ["https://finance.sina.com.cn/jjxw/2026-03-11/doc-inhqrfck5579652.shtml"],
    },
}


TRAD = {"050301", "050302", "050303", "050304", "050305"}


def bucket(code):
    if code in TRAD:
        return "传统五专业"
    if code == "050306T":
        return "网络与新媒体"
    return "其他新兴专业"


def moe_0503(rows):
    """教育部附件逐行统计：新传类（0503）每年新增 / 撤销，按专业分组。2023年度起附件不再列撤销名单。"""
    years = sorted({r["year"] for r in rows})
    out = []
    for y in years:
        ry = [r for r in rows if r["year"] == y]
        d = {"year": y, "add": Counter(), "del": Counter(), "has_del_list": y <= "2022"}
        for r in ry:
            (d["del"] if r["list_type"] == "撤销" else d["add"])[bucket(r["major_code"])] += 1
        d["add"] = dict(d["add"]); d["del"] = dict(d["del"]) if d["has_del_list"] else None
        d["二学位"] = sum(1 for r in ry if r["years"] == "二年" and r["list_type"] != "撤销")
        out.append(d)
    four = [r for r in rows if r["years"] == "四年"]
    trad_add_19_22 = sum(1 for r in four if r["major_code"] in TRAD and r["list_type"] != "撤销" and r["year"] <= "2022")
    trad_del_19_22 = sum(1 for r in rows if r["major_code"] in TRAD and r["list_type"] == "撤销")
    nm_add = sum(1 for r in rows if r["major_code"] == "050306T" and r["list_type"] != "撤销")
    nm_del = sum(1 for r in rows if r["major_code"] == "050306T" and r["list_type"] == "撤销")
    ad_del = sum(1 for r in rows if r["major_code"] == "050303" and r["list_type"] == "撤销")
    ad_add = sum(1 for r in rows if r["major_code"] == "050303" and r["list_type"] != "撤销" and r["year"] <= "2022")
    all_add = sum(1 for r in rows if r["list_type"] != "撤销")
    all_del = sum(1 for r in rows if r["list_type"] == "撤销")
    bj = [r for r in rows if r["beijing"] == "是"]
    facts = {"trad_add_19_22_4yr": trad_add_19_22, "trad_del_19_22": trad_del_19_22, "netmedia_add_19_24": nm_add,
             "netmedia_del_19_24": nm_del, "ad_del_19_22": ad_del, "ad_add_19_22": ad_add, "all_add_19_24": all_add,
             "all_del_19_22": all_del, "beijing_rows": len(bj),
             "beijing_del": [f'{r["year"]} {r["school"]} {r["major_name"]}' for r in bj if r["list_type"] == "撤销"]}
    return {"moe_0503_years": out, "moe_0503_facts": facts}


def surveys_block():
    rows = read(R("surveys", "surveys.csv"))
    out = []
    for r in rows:
        key = (r["survey"], r["year"], r["question"])
        g = next((g for g in out if (g["survey"], g["year"], g["question"]) == key), None)
        if not g:
            g = {"survey": r["survey"], "year": r["year"], "sample": r["sample"], "question": r["question"], "url": r["url"], "items": []}
            out.append(g)
        g["items"].append({"item": r["item"], "pct": float(r["pct"])})
    return out


def students_block():
    """公开报道中的学生原话（research/voices/students.jsonl），按 students_selected.txt 选取。"""
    path = R("voices", "students.jsonl")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        rows = [json.loads(l) for l in f if l.strip()]
    keep = R("voices", "students_selected.txt")
    if os.path.exists(keep):
        ids = [l.split("#")[0].strip() for l in open(keep, encoding="utf-8") if l.split("#")[0].strip()]
        rows = [next(r for r in rows if r["id"] == i) for i in ids]
    return rows


def interviews_block(sub=""):
    """15人访谈：research/interviews/ 下的样本表、叙事片段与一周日程。未完成的访谈保留为空，页面显示“待访谈”。"""
    base = ("interviews", sub) if sub else ("interviews",)
    rows = read(R(*base, "sample.csv"))
    for r in rows:
        r["done"] = r["status"] in ("已访谈", "示意")
        for k in ("weekly_hours", "extra_cost_yuan", "worth"):
            v = r.get(k, "")
            r[k] = (int(float(v)) if float(v).is_integer() else float(v)) if v else None
    slots = {r["slot"]: r for r in read(R(*base, "slots.csv"))}
    weeks = {}
    for w in read(R(*base, "weeks.csv")):
        weeks.setdefault(w["person"], []).append([int(w["day"]), int(w["start"]), int(w["end"]), w["category"], w["activity"]])
    done = sum(r["done"] for r in rows)
    filled = sum(bool(v["text"].strip()) for v in slots.values())
    return {"rows": rows, "n": len(rows), "n_done": done, "slots": slots, "n_slots": len(slots), "n_slots_filled": filled,
            "weeks": weeks, "complete": done == len(rows) and filled == len(slots) and all(p in weeks for p in ("A", "B", "C"))}


def recognition_block():
    rows = read(R("recognition.csv"))
    creds, gates = [], []
    for r in rows:
        if r["credential"] not in creds: creds.append(r["credential"])
        if r["gate"] not in gates: gates.append(r["gate"])
    return {"credentials": creds, "gates": gates, "cells": rows}


def paths_block():
    path = R("paths", "paths.csv")
    if not os.path.exists(path):
        return None
    rows = read(path)
    for r in rows:
        for k in ("credits", "hours", "fee", "months"):
            r[k] = float(r[k]) if r[k] else None
            if r[k] is not None and r[k].is_integer():
                r[k] = int(r[k])
    srcs = sorted({r["src_name"] for r in rows if r.get("src_name")})
    return {"rows": rows, "src": "；".join(srcs)}


def voices_block():
    path = R("voices", "voices.jsonl")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        rows = [json.loads(l) for l in f if l.strip()]
    keep = R("voices", "selected.txt")
    if os.path.exists(keep):
        ids = [l.strip() for l in open(keep, encoding="utf-8") if l.strip() and not l.startswith("#")]
        rows = [next(r for r in rows if r["id"] == i) for i in ids]
    return rows


def kunbox_block():
    return read(R("kunbox.csv"))

def main():
    story = json.load(open(os.path.join(ROOT, "story-data.json"), encoding="utf-8"))
    data = {
        "jobs": jobs_block(),
        "jd_quotes": quotes_block(),
        "courses": courses_block(),
        "admissions": story["admissions"],
        "costs": story["costs"],
        **MANUAL,
    }
    data["surveys"] = surveys_block()
    data["students"] = students_block()
    data["interviews"] = interviews_block()
    # 内部参考用的示意稿（页面加 ?draft 才显示，并整页标注“示意，非真实访谈”）
    if os.path.exists(R("interviews", "draft", "sample.csv")):
        data["interviews_draft"] = interviews_block("draft")
    data["recognition"] = recognition_block()
    data["paths"] = paths_block()
    data["voices"] = voices_block()
    data["kunbox"] = kunbox_block()
    rows_path = os.path.join(ROOT, "research", "moe", "moe_0503_rows.csv")
    if os.path.exists(rows_path):
        data.update(moe_0503(read(rows_path)))
    os.makedirs(os.path.join(ROOT, "assets", "data"), exist_ok=True)
    with open(os.path.join(ROOT, "assets", "data", "story.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    iv = data["interviews"]
    print(f"访谈 {iv['n_done']}/{iv['n']} 人，叙事片段 {iv['n_slots_filled']}/{iv['n_slots']}，主线一周 {len(iv['weeks'])}/3")
    j = data["jobs"]
    print("JD", j["n_total"], [(g["key"], g["n"]) for g in j["groups"]], "employers", j["n_employers"], j["date_range"], j["recruit_type"])
    for mrow in j["majors"]:
        print(mrow)


if __name__ == "__main__":
    main()
