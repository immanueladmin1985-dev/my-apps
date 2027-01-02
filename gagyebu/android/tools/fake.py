"""가상 폰 시험에서 Apps Script 를 흉내 낸다. 진짜처럼 302 로 답이 있는 곳을 알려 준다."""
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length', 0))).decode()
        mode = open('/tmp/mode').read().strip() if os.path.exists('/tmp/mode') else 'ok'
        with open('/tmp/got.jsonl', 'a') as f:
            f.write(json.dumps({'mode': mode, 'path': self.path, 'body': b}, ensure_ascii=False) + '\n')
        self.send_response(302)
        self.send_header('Location', f'http://10.0.2.2:8123/echo/{mode}')
        self.end_headers()

    def do_GET(self):
        m = self.path.rsplit('/', 1)[-1]
        self.send_response(200)
        self.end_headers()
        self.wfile.write({'ok': b'GAGYEBU OK', 'no': b'GAGYEBU NO', 'skip': b'GAGYEBU SKIP'}.get(m, b'<html>error</html>'))


HTTPServer(('0.0.0.0', 8123), H).serve_forever()
