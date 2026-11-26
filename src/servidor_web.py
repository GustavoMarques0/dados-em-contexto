"""Inicia o explorador web em localhost."""
from __future__ import annotations
import functools
import http.server
import socketserver
import sys
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
PORT = 8765
def main():
    data_file = WEB / "data.json"
    source_file = ROOT / "data" / "processed" / "pib_municipal_tratado.csv"
    if not data_file.exists() or (source_file.exists() and data_file.stat().st_mtime < source_file.stat().st_mtime):
        from gerar_dados_web import main as generate_web_data
        generate_web_data()
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(WEB))
    class Server(socketserver.TCPServer):
        allow_reuse_address = True
    try:
        server = Server(("127.0.0.1", PORT), handler)
    except OSError as error:
        raise SystemExit("A porta 8765 já está em uso. Feche o servidor anterior.") from error
    url = "http://127.0.0.1:{}".format(PORT)
    print("Aplicação aberta em {}".format(url))
    if "--no-open" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor encerrado.")
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
