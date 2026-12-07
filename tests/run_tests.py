import http.server
import json
import os
import re
import socketserver
import subprocess
import sys
import threading

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def log_message(self, format, *args):
        pass


def find_browser():
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for path in candidates:
        if os.path.exists(path):
            return path
    return None


def main():
    suite = sys.argv[1] if len(sys.argv) > 1 else "all"
    browser = find_browser()
    if not browser:
        print("ERROR: Neither Microsoft Edge nor Google Chrome found for headless testing.")
        return 1

    server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    url = f"http://127.0.0.1:{port}/tests/runner.html?suite={suite}"
    file_url = "file:///" + os.path.join(ROOT_DIR, "tests", "runner.html").replace("\\", "/") + f"?suite={suite}"
    cmd_http = [
        browser,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--autoplay-policy=no-user-gesture-required",
        "--virtual-time-budget=60000",
        "--dump-dom",
        url,
    ]
    cmd_file = [
        browser,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--allow-file-access-from-files",
        "--autoplay-policy=no-user-gesture-required",
        "--virtual-time-budget=60000",
        "--dump-dom",
        file_url,
    ]
    try:
        proc = subprocess.run(cmd_http, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)
        if "ERR_NETWORK_ACCESS_DENIED" in proc.stderr or '<script id="test-result"' not in proc.stdout:
            for _ in range(2):
                proc = subprocess.run(cmd_file, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)
                if '<script id="test-result"' in proc.stdout:
                    break
    finally:
        server.shutdown()
        server.server_close()

    match = re.search(r'<script id="test-result" type="application/json">(.*?)</script>', proc.stdout, re.DOTALL)
    if not match:
        print(f"ERROR: Could not extract test result for suite '{suite}'.")
        print("STDOUT snippet:", proc.stdout[:500])
        print("STDERR snippet:", proc.stderr[:500])
        return 1

    report = json.loads(match.group(1))
    passed = report.get("passed", 0)
    failed = report.get("failed", 0)
    total = report.get("total", passed + failed)

    if failed > 0:
        print(f"FAIL ({passed}/{total} passed, {failed} failed) [suite={suite}]")
        for f in report.get("failures", []):
            print(f"  - {f['name']}: {f['error']}")
        return 1

    print(f"PASS ({passed}/{total}) [suite={suite}]")
    return 0


if __name__ == "__main__":
    sys.exit(main())
