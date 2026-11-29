"""Analyze captured deltareading flows for quiz/answer fields."""
import json
import re
import sys

DELTA = r"C:/Users/Lenovo/mitm_capture/deltareading.jsonl"

KEYWORDS = ["quiz", "answer", "right", "comparison", "analysis", "ansVip",
            "article", "task", "part=", "rId"]


def load():
    rows = []
    with open(DELTA, encoding="utf-8") as f:
        for line in f:
            try:
                rows.append(json.loads(line))
            except Exception:
                pass
    return rows


def summarize(rows):
    print(f"total flows: {len(rows)}\n")
    hits = []
    for e in rows:
        path = e.get("path", "")
        body = (e.get("req_body") or "") + (e.get("resp_body") or "")
        low = (path + body).lower()
        if any(k.lower() in low for k in KEYWORDS):
            hits.append(e)
    print(f"candidate flows: {len(hits)}\n")
    for e in hits:
        print("=" * 70)
        print(f"{e['method']} {e['path']}")
        print(f"status: {e['status']}")
        rb = e.get("req_body") or ""
        if rb:
            print(f"--- request body ({len(rb)}b) ---")
            print(rb[:1500])
        resp = e.get("resp_body") or ""
        if resp:
            print(f"--- response ({len(resp)}b) ---")
            print(resp[:2500])
        print()


def find_answer_fields(rows):
    """Specifically look for right/analysis inside JSON responses."""
    print("\n" + "#" * 70)
    print("# ANSWER FIELD SCAN")
    print("#" * 70)
    found = False
    for e in rows:
        resp = e.get("resp_body") or ""
        if not resp.strip().startswith(("{", "[")):
            continue
        try:
            data = json.loads(resp)
        except Exception:
            continue
        flat = json.dumps(data, ensure_ascii=False)
        if re.search(r'"(right|analysis|comparison)"', flat):
            found = True
            print(f"\n>>> {e['method']} {e['path']} (status {e['status']})")
            try:
                quiz = data.get("data", {}).get("quiz")
            except AttributeError:
                quiz = None
            if isinstance(quiz, list) and quiz:
                print(f"    quiz count: {len(quiz)}")
                for q in quiz[:3]:
                    print("    -", json.dumps({
                        k: q.get(k) for k in
                        ("id", "type", "right", "comparison", "analysis")
                        if k in q
                    }, ensure_ascii=False)[:300])
            else:
                print("    snippet:", flat[:600])
    if not found:
        print("\nNo right/analysis/comparison found yet — need post-login quiz flow.")


if __name__ == "__main__":
    rows = load()
    if "--scan" in sys.argv:
        find_answer_fields(rows)
    else:
        summarize(rows)
