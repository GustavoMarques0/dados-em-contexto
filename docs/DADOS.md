# Fontes e dicionário

Fonte principal: IBGE, PIB dos Municípios, arquivo fornecido “PIB dos Municípios - base de dados 2010-2023.xlsx”.

- Página institucional: https://www.ibge.gov.br/estatisticas/economicas/contas-nacionais/9088-produto-interno-bruto-dos-municipios.html
- IPCA: https://sidra.ibge.gov.br/tabela/1737
- Consulta: https://apisidra.ibge.gov.br/values/t/1737/n1/1/v/2266/p/201001-202312

Não se afirma que seja a edição mais recente. Suas notas indicam possibilidade de revisão em 2022–2023.

| Campo web | Conteúdo | Unidade |
| --- | --- | --- |
| year | Ano | ano |
| id | Código territorial IBGE | texto |
| city, uf, region | Identificação territorial | texto |
| nominal | PIB per capita nominal | reais correntes/habitante |
| value | PIB per capita ajustado pelo IPCA | reais médios de 2023/habitante |
| sectors | Agropecuária, indústria, serviços excluindo administração pública e administração pública | fração; null se ausente |
| hasSectors | Disponibilidade de composição | booleano |

No CSV, pib_mil_reais_nominal e valores adicionados permanecem em milhares de reais. pib_total_reais_2023 é expresso em reais ajustados.

O snapshot contém somente indicadores territoriais públicos. PDF de referência e conversa original não integram o repositório. Os dados permanecem atribuídos ao IBGE; consulte os termos da fonte para reutilização. Não foi atribuída licença de terceiros ao código.
