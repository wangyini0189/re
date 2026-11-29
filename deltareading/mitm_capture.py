"""mitmproxy addon: capture all flows, with extra highlighting for deltareading."""
import json
import os
import time

LOG_DIR = r"C:/Users/Lenovo/mitm_capture"
os.makedirs(LOG_DIR, exist_ok=True)
flows_file = os.path.join(LOG_DIR, "flows.jsonl")
delta_file = os.path.join(LOG_DIR, "deltareading.jsonl")


def _write(path, entry):
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def response(flow):
    try:
        host = (flow.request.pretty_host or "").lower()
        entry = {
            "ts": time.strftime("%H:%M:%S"),
            "method": flow.request.method,
            "host": host,
            "path": flow.request.path,
            "req_headers": dict(flow.request.headers),
            "req_body": flow.request.get_text(strict=False)[:50000],
            "status": flow.response.status_code if flow.response else None,
            "resp_headers": dict(flow.response.headers) if flow.response else {},
            "resp_body": flow.response.get_text(strict=False)[:300000] if flow.response else "",
        }
        _write(flows_file, entry)
        if "deltareading" in host:
            _write(delta_file, entry)
            print(f"[DELTA] {entry['method']} {entry['path'][:90]} -> {entry['status']}")
    except Exception as e:
        with open(os.path.join(LOG_DIR, "errors.log"), "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%H:%M:%S')} {e}\n")
