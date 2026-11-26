"""Empacota somente os arquivos públicos para envio ao GitHub."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json
ROOT=Path(__file__).resolve().parents[1]
def main():
    paths=[ROOT/n for n in ["README.md","requirements.txt",".gitignore","iniciar_painel.cmd"]]
    paths += [p for name in ["web","src","tests","docs",".github"] for p in (ROOT/name).rglob("*") if p.is_file() and "__pycache__" not in p.parts]
    paths += [ROOT/"scripts/package_release.py",ROOT/"data/processed/ipca_mensal_sidra.csv"]
    data=json.loads((ROOT/"web/data.json").read_text(encoding="utf-8"))
    manifest={"coverage":"2010-2023","observations":len(data["records"]),"units":len({r["id"] for r in data["records"]}),"sources":"docs/DADOS.md","sha256":{}}
    for name in ["web/data.json","data/processed/ipca_mensal_sidra.csv"]:
        manifest["sha256"][name]=hashlib.sha256((ROOT/name).read_bytes()).hexdigest()
    original=ROOT/"data/raw/pib_municipios_2010_2023.xlsx"
    if original.exists():
        manifest["sha256"]["source_workbook_not_distributed"]=hashlib.sha256(original.read_bytes()).hexdigest()
    target=ROOT/"docs/manifest.json"
    target.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    if target not in paths:paths.append(target)
    (ROOT/"dist").mkdir(exist_ok=True)
    with ZipFile(ROOT/"dist/dados-em-contexto-github.zip","w",ZIP_DEFLATED) as archive:
        for p in sorted(set(paths)):archive.write(p,p.relative_to(ROOT).as_posix())
    print("Pacote pronto:",ROOT/"dist/dados-em-contexto-github.zip")
if __name__=="__main__":main()
