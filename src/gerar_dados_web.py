"""Exporta os campos necessários para o explorador web."""
from __future__ import annotations
import json
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "processed" / "pib_municipal_tratado.csv"
DESTINATION = ROOT / "web" / "data.json"

def main():
    if not SOURCE.exists():
        raise FileNotFoundError("Base tratada ausente. Execute primeiro: python src/analise.py")
    frame = pd.read_csv(SOURCE)
    columns = ["participacao_agro", "participacao_industria",
               "participacao_servicos", "participacao_administracao"]
    records = []
    for row in frame.itertuples(index=False):
        records.append({
            "year": int(row.ano), "id": str(int(row.codigo_municipio)),
            "city": str(row.municipio), "uf": str(row.uf), "region": str(row.regiao),
            "value": None if pd.isna(row.pib_per_capita_reais_2023) else round(float(row.pib_per_capita_reais_2023), 2),
            "nominal": None if pd.isna(row.pib_per_capita_nominal) else round(float(row.pib_per_capita_nominal), 2),
            "sectors": [None if pd.isna(getattr(row, key)) else round(float(getattr(row, key)), 6) for key in columns],
            "hasSectors": all(pd.notna(getattr(row, key)) for key in columns),
        })
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    with DESTINATION.open("w", encoding="utf-8") as output:
        json.dump({"baseYear": 2023, "records": records}, output, ensure_ascii=False, separators=(",", ":"))
    print("Dados exportados: {:,} linhas -> {}".format(len(records), DESTINATION).replace(",", "."))

if __name__ == "__main__":
    main()
