"""招聘启事合并与能力编码 → research/jd_all.csv、research/jd_skill_matrix.csv

运行：python3 -I tools/code_jd.py
- 第一版53条：research/jd_raw_v2/jd_v1_53.csv
- 第二版新增：research/jd_raw_v2/*.jsonl（体制内、私企与外企）
按“一条启事是否点名”编码13项能力；专业要求原句单独抽出，不计入能力。
"""
import csv
import json
import os
import re

ROOT = os.path.join(os.path.dirname(__file__), "..")
R = lambda *p: os.path.join(ROOT, "research", *p)

SKILLS = [
    ("写作表达", r"写作|撰写|撰稿|文字|文案|采写|稿件|写稿|表达能力"),
    ("新闻采编与判断", r"采访|采写|采编|采、编|新闻敏感|新闻判断|新闻素养|新闻基本功|信源|核实|新闻价值|新闻专业主义"),
    ("选题策划", r"选题|策划"),
    ("视频与视听制作", r"视频|剪辑|拍摄|编导|后期|剪映|分镜|直播|音频|纪录片|PR(?![A-Za-z])|FCPX|Final Cut|Premiere|DaVinci|AE(?![A-Za-z])"),
    ("平台与账号运营", r"运营|社交媒体|新媒体|账号|抖音|小红书|B ?站|视频号|公众号|微信|网感|流量|做号"),
    ("外语", r"英语|英文|外语|六级|四级|雅思|托福|粤语|外文|越南语|专业八级|CET"),
    ("财经与商业知识", r"财经|金融|经济|商业|投资|财报|产业|证券|资本市场"),
    ("用户与传播效果", r"用户|受众|网民|传播效果|转化|增长|播放数据|互动|曝光"),
    ("视觉与设计", r"视觉设计|平面设计|封面设计|美术设计|设计软件|(?<![A-Za-z])PS(?![A-Za-z])|可视化|图表|制图|视觉|审美|图片|动画|Photoshop|InDesign|Illustrator"),
    ("数据分析与指标", r"数据分析|数据挖掘|数据敏感|数据洞察|数据复盘|数据跟踪|数据监控|定量|指标|A/B|漏斗|留存|统计|数据"),
    ("编程与数据工具", r"SQL|Python|(?<![A-Za-z])R(?![A-Za-z])|Tableau|Power ?BI|SPSS|Excel(?![a-z])|代码|建模|机器学习"),
    ("AI工具与大模型", r"AI|人工智能|大模型|AIGC|LLM|Prompt|人机协同"),
    ("沟通协作（通用）", r"沟通|协作|团队|合作|协调"),
]
# 英文原文启事（部分外企）用的对应英文关键词，不区分大小写；“AI”区分大小写
SKILLS_EN = {
    "写作表达": r"\bwrit(?!ten)|copywrit|press release",
    "新闻采编与判断": r"journalis|newsworth|news report",
    "选题策划": r"campaign|content plan|planning (?:&|and) design|topic",
    "视频与视听制作": r"video|livestream|filming",
    "平台与账号运营": r"social media|digital platform|wechat|weibo|douyin|xiaohongshu|community",
    "外语": r"english|bilingual|mandarin",
    "财经与商业知识": r"business|commercial|financ|economic|market dynamic",
    "用户与传播效果": r"consumer|\buser|audience|engagement",
    "视觉与设计": r"design|visual|graphic",
    "数据分析与指标": r"\bdata\b|analy[st]|metric|insight|\bKPI",
    "编程与数据工具": r"\bSQL|python|tableau|power ?bi|\bSPSS|\bexcel\b|\bVBA",
    "AI工具与大模型": r"(?-i:\bAI\b)|artificial intelligence|generative|\bLLM|machine learning",
    "沟通协作（通用）": r"communicat|\bteam|collaborat|stakeholder|cross-functional",
}
# 人工复核：这些启事里的“AI”指报道领域、行业或 Adobe Illustrator，不算 AI 工具能力
AI_NOT_TOOL = {
    "mkt-01": "人工智能为报道领域", "mkt-07": "AI为报道领域", "mkt-13": "AI为报道条线与知识储备",
    "mkt-16": "“AI、PS”指 Adobe Illustrator", "gov-02": "“PS、AI等图片设计软件”指 Adobe Illustrator",
}
# 人工复核：关键词命中但语义不符的其他条目 (id, 能力) -> 理由
NOT_SKILL = {
    ("gov-01", "财经与商业知识"): "“经济新闻部”为部门名称",
    ("gov-17", "数据分析与指标"): "“数据资源建设与管理”为档案资料管理，不是数据分析",
}
MAJOR_PATTERNS = {
    "提到新闻传播": r"新闻|传播|0503|0552|广播电视|网络与新媒体",
    "提到理工数统计算机": r"数学|统计|计算机|数据科学|理工|工科|软件|人机交互|运筹|信息管理|数字媒体技术|新媒体技术",
    "提到经管": r"经济|金融|管理|商科|商业分析|市场营销|财经",
}
FIELDS = ["id", "group", "subgroup", "employer", "title", "job_category", "recruit_type", "grad_year", "publish_date",
          "fetched_date", "url", "majors_text", "responsibilities", "requirements", "preferred", "notes"]


def load():
    with open(R("jd_raw_v2", "jd_v1_53.csv"), encoding="utf-8-sig") as f:
        rows = [dict(r, subgroup="") for r in csv.DictReader(f)]
    for name in sorted(os.listdir(R("jd_raw_v2"))):
        if name.endswith(".jsonl"):
            with open(R("jd_raw_v2", name), encoding="utf-8") as f:
                rows += [json.loads(l) for l in f if l.strip()]
    for r in rows:
        for k in FIELDS:
            r[k] = (r.get(k) or "").strip() if isinstance(r.get(k), str) or r.get(k) is None else str(r.get(k))
    ids = [r["id"] for r in rows]
    assert len(ids) == len(set(ids)), "启事 id 重复"
    return rows


def skill_text(d):
    text = d["responsibilities"] + "\n" + d["requirements"]
    if d["preferred"] and d["preferred"] not in text:
        text += "\n" + d["preferred"]
    for seg in re.split(r"[\n；;]", d["majors_text"]):
        seg = seg.strip()
        if len(seg) > 6:
            text = text.replace(seg, "")
    return text


def major_form(d):
    m = d["majors_text"] + d["requirements"]
    if re.search(r"专业不限|不限专业", m):
        return "专业不限"
    if not d["majors_text"]:
        return "未提专业"
    if re.search(r"优先|更佳", d["majors_text"]):
        return "专业优先"
    return "专业限定"


def main():
    rows = load()
    with open(R("jd_all.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, extrasaction="ignore"); w.writeheader(); w.writerows(rows)
    out = []
    for d in rows:
        t = skill_text(d)
        rec = {k: d[k] for k in ["id", "group", "subgroup", "employer", "title", "job_category", "recruit_type", "grad_year", "publish_date", "url"]}
        for name, pat in SKILLS:
            hit = bool(re.search(pat, t)) or bool(re.search(SKILLS_EN[name], t, re.I))
            if name == "AI工具与大模型" and d["id"] in AI_NOT_TOOL:
                hit = False
            if (d["id"], name) in NOT_SKILL:
                hit = False
            rec[name] = int(hit)
        rec["专业表述"] = major_form(d)
        for k, pat in MAJOR_PATTERNS.items():
            rec[k] = int(bool(re.search(pat, d["majors_text"])))
        rec["text_chars"] = len(t)
        out.append(rec)
    with open(R("jd_skill_matrix.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(out[0].keys())); w.writeheader(); w.writerows(out)
    from collections import Counter
    print("启事", len(out), Counter(r["group"] for r in out))


if __name__ == "__main__":
    main()
