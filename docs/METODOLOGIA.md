# Metodologia e limites

A unidade de análise é município-ano. A edição fornecida cobre 2010–2023: 77.965 observações e 5.570 códigos distintos, incluindo as unidades territoriais que o IBGE apresenta nessa base. Há 5.565 unidades em 2010–2012 e 5.570 a partir de 2013.

## Indicadores

- PIB per capita nominal: PIB dividido pela população de referência do IBGE, em reais correntes.
- Ajuste pelo IPCA: nominal × média dos números-índice mensais de 2023 ÷ média dos números-índice mensais do ano.
- Mediana: posição central dos valores ordenados; nos casos pares, média dos dois centrais.
- Quartis: interpolação linear nas posições (n − 1) × 0,25 e (n − 1) × 0,75.
- Gini: 2 × soma(i × xᵢ) ÷ (n × soma(xᵢ)) − (n + 1) ÷ n, com valores ordenados. Cada município tem o mesmo peso; não é Gini de renda individual.
- Participação setorial: valor adicionado do setor ÷ valor adicionado total. Medianas de participações calculadas separadamente não são aditivas.

O IPCA é um índice de preços ao consumidor. Seu uso oferece uma referência monetária comum; não substitui o deflator das Contas Nacionais e não mede oficialmente o crescimento do volume de produção.

## Comparabilidade

O texto da comparação anual usa a interseção dos códigos municipais dos dois anos. Gráficos e tabelas históricos mostram o universo disponível em cada ano. O relatório analítico também oferece painel de 5.565 códigos presentes em todos os anos. Código constante não garante fronteiras territoriais constantes: não foi feita harmonização das áreas.

As referências populacionais mudam em 2022–2023: Censo 2022 na primeira apuração e relação enviada ao TCU em 2023 com atualizações de limites, conforme notas da fonte. Isso pode alterar PIB per capita sem mudança equivalente da produção.

Os componentes setoriais terminam em 2021 nessa edição. A seção Setores usa explicitamente esse ano. Ausências permanecem ausentes.

A fonte inclui um PIB per capita negativo (Guamaré/RN, 2012), preservado no projeto. O Gini convencional não é calculado em recortes que contenham valores negativos. Histogramas logarítmicos representam apenas valores positivos, com aviso quando houver exclusões. Cinco observações têm participações setoriais indefinidas porque o valor adicionado total não é positivo; os campos normalizados permanecem ausentes.

## Interpretação e reprodutibilidade

Textos são gerados por regras transparentes sobre os valores selecionados. Não dependem de modelo de linguagem, API paga ou notícias. Descrevem mudanças e contexto conceitual; não atribuem causas a políticas, empresas ou acontecimentos.

Uma posição alta não implica renda alta de todos os moradores. Médias e medianas municipais não são PIB per capita agregado regional. Não há previsão, inferência causal, indicador educacional ou renda domiciliar.

O snapshot web é versionado. O manifesto registra contagem, cobertura e hashes. Para regenerar tudo, forneça a planilha em data/raw. A cobertura está fixada em 2010–2023, sem promessa de atualização automática.
