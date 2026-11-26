"""Pipeline reproduzível para analisar o PIB dos municípios brasileiros."""
from __future__ import annotations

import json
import re
import unicodedata
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "raw" / "pib_municipios_2010_2023.xlsx"
PROCESSED = ROOT / "data" / "processed"
OUTPUTS = ROOT / "outputs"
IPCA_URL = "https://apisidra.ibge.gov.br/values/t/1737/n1/1/v/2266/p/201001-202312"
BASE_YEAR = 2023


def norm(value: object) -> str:
    text = unicodedata.normalize("NFKD", str(value)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", text.casefold()).strip()


def find_column(columns, fragment: str) -> str:
    key = norm(fragment)
    for col in columns:
        if key in norm(col):
            return col
    raise KeyError(f"Coluna não encontrada: {fragment}")


def download_ipca() -> pd.DataFrame:
    """Baixa número-índice mensal do IPCA, tabela SIDRA 1737, variável 2266."""
    cache = PROCESSED / "ipca_mensal_sidra.csv"
    if cache.exists():
        cached = pd.read_csv(cache)
        expected = {(year, month) for year in range(2010, 2024) for month in range(1, 13)}
        actual = set(zip(cached["ano"], cached["mes"]))
        if actual != expected or len(cached) != 168 or not cached["ipca_indice"].gt(0).all():
            raise ValueError("Cache IPCA incompleto ou inválido; confira a fonte antes de atualizar.")
        return cached
    try:
        request = urllib.request.Request(IPCA_URL, headers={"User-Agent": "TCC-analise-dados/1.0"})
        with urllib.request.urlopen(request, timeout=45) as response:
            payload = json.loads(response.read().decode("utf-8-sig"))
    except Exception:
        if cache.exists():
            return pd.read_csv(cache)
        raise
    records = []
    for row in payload[1:]:
        period = str(row.get("D3C", ""))
        if len(period) >= 6 and period[:6].isdigit():
            year, month = int(period[:4]), int(period[4:6])
        else:
            raise ValueError(f"Período SIDRA inesperado: {period}")
        raw_value = str(row.get("V", ""))
        raw = raw_value.replace(".", "").replace(",", ".") if "," in raw_value else raw_value
        try:
            value = float(raw)
        except ValueError:
            continue
        records.append({"ano": year, "mes": month, "ipca_indice": value})
    ipca = pd.DataFrame(records).drop_duplicates(["ano", "mes"]).sort_values(["ano", "mes"])
    ipca = ipca[ipca["ano"].between(2010, BASE_YEAR)]
    counts = ipca.groupby("ano")["mes"].nunique()
    missing = [year for year in range(2010, BASE_YEAR + 1) if counts.get(year, 0) != 12]
    if missing:
        raise ValueError(f"Série IPCA incompleta (12 meses não encontrados): {missing}")
    ipca.to_csv(PROCESSED / "ipca_mensal_sidra.csv", index=False, encoding="utf-8-sig")
    return ipca


def prepare_data() -> tuple[pd.DataFrame, pd.DataFrame]:
    if not SOURCE.exists():
        raise FileNotFoundError(f"Base original não encontrada em {SOURCE}")
    raw = pd.read_excel(SOURCE, sheet_name=0, engine="openpyxl")
    columns = raw.columns
    mapping = {
        "ano": find_column(columns, "Ano"),
        "codigo_municipio": find_column(columns, "Código do Município"),
        "municipio": find_column(columns, "Nome do Município"),
        "uf": find_column(columns, "Sigla da Unidade da Federação"),
        "regiao": find_column(columns, "Nome da Grande Região"),
        "pib_mil_reais_nominal": find_column(columns, "Produto Interno Bruto, a preços correntes (R$ 1.000)"),
        "pib_per_capita_nominal": find_column(columns, "Produto Interno Bruto per capita, a preços correntes (R$ 1,00)"),
        "va_agro_mil_reais": find_column(columns, "Valor adicionado bruto da Agropecuária"),
        "va_industria_mil_reais": find_column(columns, "Valor adicionado bruto da Indústria"),
        "va_servicos_mil_reais": find_column(columns, "Valor adicionado bruto dos Serviços"),
        "va_administracao_mil_reais": find_column(columns, "Valor adicionado bruto da Administração"),
        "va_total_mil_reais": find_column(columns, "Valor adicionado bruto total"),
    }
    data = raw[list(mapping.values())].copy()
    data.columns = list(mapping.keys())
    data["ano"] = pd.to_numeric(data["ano"], errors="coerce").astype("Int64")
    data["codigo_municipio"] = pd.to_numeric(data["codigo_municipio"], errors="coerce").astype("Int64")
    numeric = [name for name in data.columns if name.endswith("nominal") or name.endswith("reais")]
    for col in numeric:
        data[col] = pd.to_numeric(data[col], errors="coerce")
    data = data[data["ano"].between(2010, 2023)].copy()
    ipca = download_ipca()
    annual = ipca.groupby("ano", as_index=False)["ipca_indice"].mean()
    base = float(annual.loc[annual["ano"] == BASE_YEAR, "ipca_indice"].iloc[0])
    annual["fator_correcao_2023"] = base / annual["ipca_indice"]
    data = data.merge(annual[["ano", "ipca_indice", "fator_correcao_2023"]], on="ano", how="left", validate="many_to_one")
    data["pib_per_capita_reais_2023"] = data["pib_per_capita_nominal"] * data["fator_correcao_2023"]
    data["pib_total_reais_2023"] = data["pib_mil_reais_nominal"] * 1000 * data["fator_correcao_2023"]
    data["tem_composicao_setorial"] = data["va_total_mil_reais"].notna()
    sector_cols = ["va_agro_mil_reais", "va_industria_mil_reais", "va_servicos_mil_reais", "va_administracao_mil_reais"]
    for col in sector_cols:
        share_name = col.replace("va_", "participacao_").replace("_mil_reais", "")
        data[share_name] = np.where(data["va_total_mil_reais"].gt(0), data[col] / data["va_total_mil_reais"], np.nan)
    data = data.sort_values(["ano", "regiao", "uf", "municipio"]).reset_index(drop=True)
    if data.duplicated(["ano", "codigo_municipio"]).any():
        raise ValueError("A fonte contém mais de uma linha para município/ano.")
    data.to_csv(PROCESSED / "pib_municipal_tratado.csv", index=False, encoding="utf-8-sig")
    return data, ipca


def summarize(data: pd.DataFrame) -> dict[str, pd.DataFrame]:
    valid = data.dropna(subset=["pib_per_capita_reais_2023"])
    def gini(values):
        values = np.sort(np.asarray(values, dtype=float))
        if np.any(values < 0):
            return np.nan
        total = values.sum()
        n = len(values)
        return np.nan if n == 0 or total <= 0 else (2 * np.dot(np.arange(1, n + 1), values) / (n * total)) - (n + 1) / n
    annual = valid.groupby("ano").agg(
        municipios=("codigo_municipio", "nunique"),
        mediana_nominal=("pib_per_capita_nominal", "median"),
        media_nominal=("pib_per_capita_nominal", "mean"),
        mediana_reais_2023=("pib_per_capita_reais_2023", "median"),
        media_reais_2023=("pib_per_capita_reais_2023", "mean"),
        q1_reais_2023=("pib_per_capita_reais_2023", lambda s: s.quantile(.25)),
        q3_reais_2023=("pib_per_capita_reais_2023", lambda s: s.quantile(.75)),
        gini_municipal=("pib_per_capita_reais_2023", gini),
    ).reset_index()
    region = valid.groupby(["ano", "regiao"]).agg(
        municipios=("codigo_municipio", "nunique"),
        mediana_reais_2023=("pib_per_capita_reais_2023", "median"),
        media_reais_2023=("pib_per_capita_reais_2023", "mean"),
        q1_reais_2023=("pib_per_capita_reais_2023", lambda s: s.quantile(.25)),
        q3_reais_2023=("pib_per_capita_reais_2023", lambda s: s.quantile(.75)),
    ).reset_index()
    state = valid.groupby(["ano", "regiao", "uf"]).agg(
        municipios=("codigo_municipio", "nunique"),
        mediana_reais_2023=("pib_per_capita_reais_2023", "median"),
        media_reais_2023=("pib_per_capita_reais_2023", "mean"),
    ).reset_index()
    latest = valid[valid["ano"] == BASE_YEAR].nlargest(30, "pib_per_capita_reais_2023")[
        ["municipio", "uf", "regiao", "pib_per_capita_nominal", "pib_per_capita_reais_2023"]]
    latest.insert(0, "posicao", range(1, len(latest) + 1))
    bottom = valid[valid["ano"] == BASE_YEAR].nsmallest(30, "pib_per_capita_reais_2023")[
        ["municipio", "uf", "regiao", "pib_per_capita_nominal", "pib_per_capita_reais_2023"]]
    bottom.insert(0, "posicao", range(1, len(bottom) + 1))
    sector = data[(data["ano"] == 2021) & data["tem_composicao_setorial"]].groupby("regiao")[
        ["participacao_agro", "participacao_industria", "participacao_servicos", "participacao_administracao"]].median().reset_index()
    ids_by_year = {int(y): set(g["codigo_municipio"].dropna().astype(int)) for y, g in data.groupby("ano")}
    balanced_ids = set.intersection(*(ids_by_year[y] for y in range(2010, 2024)))
    balanced = valid[valid["codigo_municipio"].isin(balanced_ids)]
    balanced_summary = balanced.groupby("ano").agg(
        municipios=("codigo_municipio", "nunique"),
        mediana_reais_2023=("pib_per_capita_reais_2023", "median"),
        media_reais_2023=("pib_per_capita_reais_2023", "mean"),
    ).reset_index()
    balanced_region = balanced.groupby(["ano", "regiao"]).agg(
        municipios=("codigo_municipio", "nunique"),
        mediana_reais_2023=("pib_per_capita_reais_2023", "median"),
    ).reset_index()
    quality = pd.DataFrame([
        ("Linhas na fonte", len(data)),
        ("Municípios distintos", data["codigo_municipio"].nunique()),
        ("Anos cobertos", f"{data.ano.min()}–{data.ano.max()}"),
        ("Linhas sem PIB per capita", int(data.pib_per_capita_nominal.isna().sum())),
        ("Municípios no painel equilibrado (2010–2023)", len(balanced_ids)),
        ("Registros com composição setorial", int(data.tem_composicao_setorial.sum())),
        ("Fonte IPCA", "SIDRA/IBGE, tabela 1737, variável 2266; média dos 12 índices mensais por ano"),
        ("Ano de referência dos valores reais", BASE_YEAR),
    ], columns=["indicador", "valor"])
    return {"Resumo anual": annual, "Resumo regional": region, "Resumo estadual": state,
            "Top 30 2023": latest, "Menores 30 2023": bottom, "Setores 2021": sector, "Painel equilibrado": balanced_summary,
            "Painel regional equilibrado": balanced_region, "Qualidade": quality}


def save_svg_charts(tables: dict[str, pd.DataFrame]) -> None:
    OUTPUTS.mkdir(parents=True, exist_ok=True)
    colors = {"Norte":"#3578a8", "Nordeste":"#c97732", "Sudeste":"#357c61", "Sul":"#8a64a8", "Centro-oeste":"#bd5362", "Brasil":"#27364b"}
    def svg_line(path: Path, series: dict[str, list[tuple[int, float]]], title: str):
        width, height, left, right, top, bottom = 1000, 560, 100, 30, 65, 75
        allv = [v for vals in series.values() for _, v in vals if pd.notna(v)]
        low, high = min(allv), max(allv)
        pad = (high-low)*.12 or 1
        low, high = max(0, low-pad), high+pad
        def x(v): return left+(v-2010)/(2023-2010)*(width-left-right)
        def y(v): return top+(high-v)/(high-low)*(height-top-bottom)
        elements = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">', '<rect width="100%" height="100%" fill="white"/>', f'<text x="{left}" y="32" font-size="22" font-family="Arial" font-weight="bold">{title}</text>']
        for i in range(5):
            val=low+(high-low)*i/4; yy=y(val)
            elements.append(f'<line x1="{left}" y1="{yy:.1f}" x2="{width-right}" y2="{yy:.1f}" stroke="#e3e8ee"/>')
            elements.append(f'<text x="{left-10}" y="{yy+5:.1f}" text-anchor="end" font-size="12" font-family="Arial">R$ {val:,.0f}</text>')
        for yr in range(2010,2024,2):
            elements.append(f'<text x="{x(yr):.1f}" y="{height-38}" text-anchor="middle" font-size="12" font-family="Arial">{yr}</text>')
        legendx=left
        for label, vals in series.items():
            pts=' '.join(f'{x(a):.1f},{y(b):.1f}' for a,b in vals if pd.notna(b))
            color=colors.get(label,"#34495e")
            elements += [f'<polyline fill="none" stroke="{color}" stroke-width="3" points="{pts}"/>',
                         f'<line x1="{legendx}" y1="{height-12}" x2="{legendx+20}" y2="{height-12}" stroke="{color}" stroke-width="4"/>',
                         f'<text x="{legendx+27}" y="{height-8}" font-size="12" font-family="Arial">{label}</text>']
            legendx += 160
        elements.append('</svg>')
        path.write_text('\n'.join(elements), encoding="utf-8")
    annual=tables["Resumo anual"]
    svg_line(OUTPUTS/"mediana_nacional.svg", {"Brasil":list(zip(annual.ano.astype(int),annual.mediana_reais_2023))}, "Mediana municipal do PIB per capita — valores de 2023")
    region=tables["Resumo regional"]
    series={name:list(zip(group.ano.astype(int),group.mediana_reais_2023)) for name,group in region.groupby("regiao")}
    svg_line(OUTPUTS/"mediana_por_regiao.svg", series, "Mediana do PIB per capita real por região")


def main():
    PROCESSED.mkdir(parents=True, exist_ok=True)
    data, ipca = prepare_data()
    tables = summarize(data)
    OUTPUTS.mkdir(parents=True, exist_ok=True)
    with pd.ExcelWriter(OUTPUTS/"resultados_tcc.xlsx", engine="xlsxwriter") as writer:
        for name, table in tables.items():
            table.to_excel(writer, sheet_name=name[:31], index=False)
        ipca.to_excel(writer, sheet_name="IPCA mensal", index=False)
        for ws in writer.sheets.values():
            ws.freeze_panes(1, 0)
            ws.autofilter(0, 0, ws.dim_rowmax, ws.dim_colmax)
            ws.set_default_row(18)
            ws.set_column(0, 30, 22)
    save_svg_charts(tables)
    balanced = tables["Painel equilibrado"].set_index("ano")
    start = float(balanced.loc[2010, "mediana_reais_2023"])
    end = float(balanced.loc[2023, "mediana_reais_2023"])
    change = (end / start - 1) * 100
    regions = tables["Painel regional equilibrado"].pivot(index="ano", columns="regiao", values="mediana_reais_2023")
    region_changes = ((regions.loc[2023] / regions.loc[2010] - 1) * 100).sort_values(ascending=False)
    sector = tables["Setores 2021"].set_index("regiao")
    lead = tables["Top 30 2023"].iloc[0]
    def br(value, decimals=2):
        return f"{value:,.{decimals}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    gini = tables["Resumo anual"].set_index("ano")["gini_municipal"]
    result_text = [
        "# Síntese inicial dos resultados",
        "",
        "Valores de PIB per capita comparados em reais médios de 2023, corrigidos pelo IPCA anual médio.",
        "",
        f"- A mediana municipal no painel equilibrado de {br(int(balanced.loc[2010, 'municipios']), 0)} municípios passou de R$ {br(start)} em 2010 para R$ {br(end)} em 2023 (+{br(change, 1)}%).",
        f"- O município com maior PIB per capita em 2023 foi {lead['municipio']} ({lead['uf']}), com R$ {br(lead['pib_per_capita_reais_2023'])}.",
        f"- O Gini entre os municípios caiu de {br(gini.loc[2010], 3)} em 2010 para {br(gini.loc[2023], 3)} em 2023; é uma medida municipal não ponderada pela população.",
        "- A ordem das regiões pela mediana municipal em 2023 foi: " + ", ".join(regions.loc[2023].sort_values(ascending=False).index) + ".",
        "- Variação da mediana regional de 2010 a 2023 (mesmos municípios): " + "; ".join(
            f"{name}: {value:.1f}%".replace(".", ",") for name, value in region_changes.items()) + ".",
        "- Para 2021, a maior participação setorial mediana por região foi: " + "; ".join(
            f"{name}: {row.idxmax().replace('participacao_agro', 'agropecuária').replace('participacao_industria', 'indústria').replace('participacao_servicos', 'serviços').replace('participacao_administracao', 'administração pública')} ({row.max()*100:.1f}%)".replace(".", ",")
            for name, row in sector.iterrows()) + ".",
        "",
        "## Como interpretar",
        "",
        "A mediana representa o município central quando os municípios são ordenados pelo indicador; cada município tem o mesmo peso. O resultado não é uma média ponderada por habitantes e PIB per capita não equivale à renda recebida pelos moradores.",
        "",
        "A variação do painel equilibrado compara os mesmos municípios ao longo de todos os anos. Os valores reais são corrigidos pelo IPCA médio de cada ano, mas o PIB per capita também depende das revisões das Contas Regionais e das estimativas populacionais usadas pelo IBGE.",
        "",
        "A fonte informa que os componentes setoriais não foram divulgados para 2022 e 2023 e que os valores desses anos estavam sujeitos a revisão na publicação da base. Por isso, a composição setorial foi limitada a 2021.",
    ]
    (OUTPUTS / "sintese_resultados.md").write_text("\n".join(result_text) + "\n", encoding="utf-8")
    print(f"Linhas tratadas: {len(data):,}; municípios: {data.codigo_municipio.nunique():,}")
    print(f"Painel equilibrado: {int(tables['Painel equilibrado'].municipios.min()):,} municípios")
    print(tables["Resumo anual"].tail(3).to_string(index=False))
    print(f"Resultados em: {OUTPUTS}")


if __name__ == "__main__":
    main()
