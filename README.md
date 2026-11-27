# Dados em contexto

Explorador didático do PIB dos municípios brasileiros. A aplicação transforma filtros e indicadores em perguntas, gráficos e explicações em linguagem simples.

**[Abrir o painel online](https://gustavomarques0.github.io/dados-em-contexto/)** · **Fonte:** IBGE · **Período:** 2010–2023 · **Cobertura:** 77.965 observações e 5.570 municípios.

## Prévia do painel

Resumo do Brasil com mediana, média e uma explicação automática do que mudou no ano selecionado:

![Visão geral do painel, com indicadores e explicação sobre o PIB per capita municipal](docs/screenshots/visao-geral.jpg)

<table>
  <tr>
    <th>Comparação entre regiões</th>
    <th>Ranking de municípios</th>
  </tr>
  <tr>
    <td><img src="docs/painel.jpg" alt="Medianas e trajetórias do PIB per capita por região" width="100%"></td>
    <td><img src="docs/screenshots/municipios.jpg" alt="Maiores e menores valores de PIB per capita entre os municípios" width="100%"></td>
  </tr>
  <tr>
    <td>Compare as regiões e veja como os valores mudaram ao longo do tempo.</td>
    <td>Explore os maiores e menores valores e selecione uma cidade para entender o resultado.</td>
  </tr>
</table>

## O que você pode fazer

- Explorar indicadores por ano, região, estado e município.
- Ler explicações calculadas a partir do recorte, com comparação anual entre municípios em comum.
- Consultar rankings, composição setorial de 2021 e distribuição dos valores.
- Acompanhar a trajetória de uma cidade e conferir os números em tabelas.
- Aprender média e mediana em um simulador com cidades fictícias.
- Exportar o recorte para CSV e imprimir a explicação.
- Navegar por teclado e usar a interface em telas pequenas.

Os textos são determinísticos. Não há API paga, cadastro, envio de dados ou consumo de tokens durante o uso.

## Rodar localmente

Instale Python 3.10 ou posterior. Com o repositório baixado, execute na pasta principal:

No Windows, você também pode dar dois cliques em **iniciar_painel.cmd**. Mantenha a janela aberta enquanto usa o painel.

    python src/servidor_web.py

O navegador abre em http://127.0.0.1:8765. O snapshot já está incluído: não precisa instalar pandas para apenas abrir a aplicação. Para encerrar, pressione Ctrl+C no terminal.

Alternativa para hospedagem estática:

    python -m http.server 8765 --bind 127.0.0.1 --directory web

Não abra index.html diretamente: o navegador precisa de um servidor para carregar data.json.

## GitHub Pages

O painel deste repositório está publicado em [GitHub Pages](https://gustavomarques0.github.io/dados-em-contexto/). Para publicar uma cópia em outro repositório, selecione **GitHub Actions** em Settings → Pages e acione **Publicar no GitHub Pages** na aba Actions.

A automação “Verificar projeto” roda as verificações em pushes e pull requests. Nenhum serviço externo de backend é necessário.

## Reproduzir a análise

Para refazer a preparação, coloque a planilha original do IBGE em:

    data/raw/pib_municipios_2010_2023.xlsx

Depois execute:

    python -m venv .venv
    .venv\Scripts\activate
    python -m pip install -r requirements.txt
    python src/analise.py
    python src/gerar_dados_web.py

Em macOS/Linux, ative o ambiente com source .venv/bin/activate. O pipeline usa a cópia versionada do IPCA para reprodutibilidade e valida sua cobertura; só consulta o SIDRA quando não há cache. Uma atualização da fonte deve ser feita conscientemente, acompanhada de nova conferência e novo manifesto.

## Verificações

Com Node.js 22 ou superior:

    node --test tests/analytics.test.cjs
    node --check web/app.js
    node --check web/experience.js
    python -m compileall -q src

A suíte verifica mediana, Gini, comparação por códigos comuns, ranking inferior, escape de texto e integridade do snapshot.

Para montar o pacote público de entrega:

    python scripts/package_release.py

O ZIP fica em dist/dados-em-contexto-github.zip. Ele exclui a planilha original, os CSVs intermediários extensos, os caches, o PDF de referência e qualquer conversa.

## Como interpretar

PIB per capita é produção por habitante, não salário. Médias e medianas são municipais e não ponderadas por população. O ajuste monetário pelo IPCA não é o deflator oficial do PIB, nem mede crescimento do volume de produção. O projeto não identifica causas das variações e não busca notícias para explicá-las.

As notas da edição utilizada sinalizam possibilidade de revisão em 2022–2023. A composição setorial termina em 2021. A cobertura permanece fixa em 2010–2023; não se afirma que seja a edição mais recente.

- [Metodologia e limites](docs/METODOLOGIA.md)
- [Fontes e dicionário](docs/DADOS.md)
- [Manifesto e hashes](docs/manifest.json)

## Organização

    web/                  aplicação estática e snapshot público
    src/                  preparação, exportação e servidor local
    tests/                verificações de cálculo e dados
    docs/                 metodologia, fontes e manifesto
    scripts/              empacotamento público
    .github/workflows/    verificação e publicação manual no Pages
    data/processed/       cache versionado do IPCA

Os dados são atribuídos ao IBGE. Este projeto não altera os direitos sobre as fontes. Não foi escolhida uma licença aberta para o código: essa decisão cabe ao autor antes de autorizar redistribuição por terceiros.

