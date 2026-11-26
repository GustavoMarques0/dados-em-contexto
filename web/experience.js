/* Camada didática: interpretações determinísticas, sem API de IA ou envio de dados. */
"use strict";
gini=function(xs){
 const a=xs.filter(Number.isFinite).sort((x,y)=>x-y),n=a.length;
 if(!n||a.some(v=>v<0))return null;
 const total=a.reduce((s,x)=>s+x,0);if(!total)return 0;
 return 2*a.reduce((s,x,i)=>s+(i+1)*x,0)/(n*total)-(n+1)/n;
};
function commonPair(current,previous){
 const ids=new Set(previous.map(d=>d.id)),a=current.filter(d=>ids.has(d.id)),common=new Set(a.map(d=>d.id));
 return {current:a,previous:previous.filter(d=>common.has(d.id))};
}
function statTable(headers,body){
 return '<div class="table-wrap"><table class="data-table"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
function evidenceTable(){
 const data=rows(),selected=selectedId?data.find(d=>d.id===selectedId):null;
 const years=Array.from({length:14},(_,i)=>2010+i);
 const values=years.map(y=>{
  const a=rows(y),city=selectedId?a.find(d=>d.id===selectedId):null;
  return [y,a.length,med(a.map(d=>d.value)),city?city.value:null];
 });
 let html='<details class="evidence"><summary>Ver números da trajetória e conferir a interpretação</summary><p>Mediana do recorte em cada ano; a cobertura muda de 5.565 para 5.570 unidades a partir de 2013. A comparação anual do texto usa apenas municípios presentes nos dois anos.</p>';
 html+=statTable(["Ano","Municípios","Mediana ajustada pelo IPCA"].concat(selectedId?["Município selecionado"]:[]),values.map(v=>[v[0],fmt(v[1]),v[2]===null?"Sem dados":money(v[2])].concat(selectedId?[v[3]===null?"Sem dados":money(v[3])]:[])));
 return html+'</details>';
}
const teaching={
 overview:["Comece por esta pergunta","Qual é o valor central entre os municípios deste recorte?","A mediana divide a lista ao meio. Se ela for R$ 30 mil, cerca de metade dos municípios tem PIB per capita abaixo desse valor. Isso não significa que uma pessoa recebeu R$ 30 mil.","O texto compara a mediana de dois anos. Um aumento pode acompanhar mudanças na produção, nos preços relativos ou na população usada no cálculo. A base sozinha não identifica a causa."],
 regions:["Como fazer uma comparação justa","O município típico de uma região tem indicador maior que o de outra?","A comparação usa a mediana dos municípios, com um voto para cada cidade. Ela não representa o PIB per capita agregado da região, que exigiria somar PIB e população.","Ao escolher um estado, a primeira figura compara estados da região correspondente. A trajetória regional continua mostrando as cinco grandes regiões."],
 municipalities:["Como ler um ranking","Esta cidade se destaca dentro do grupo que escolhi?","A primeira posição significa maior PIB per capita no recorte e ano escolhidos. Uma cidade pequena com uma grande atividade produtiva pode aparecer no topo.","Clique no nome de um município ou selecione uma sugestão da busca. O texto apresenta sua posição, sua comparação regional e a variação anual."],
 sectors:["Entenda de onde vem a produção","Quais atividades têm maior participação no valor adicionado?","Valor adicionado é o valor que uma atividade acrescenta durante a produção. Agropecuária, indústria, serviços e administração pública representam partes dessa produção.","A indústria inclui diferentes atividades, como transformação, extração e construção. Esta base resumida não permite atribuir um resultado a uma empresa ou a um evento específico."],
 inequality:["Entenda a distância entre municípios","Os indicadores estão parecidos ou muito distantes?","O Gini resume a desigualdade relativa entre os valores municipais. Zero significa valores iguais. Cada município tem o mesmo peso, qualquer que seja sua população.","Use o Gini junto da mediana: municípios podem ficar mais parecidos tanto com aumento quanto com queda dos valores. Ele não mede a distribuição de renda entre pessoas."],
 guide:["Aprenda experimentando","Como uma cidade com valor extremo altera a média?","No exemplo abaixo, cinco cidades fictícias têm indicadores de 10, 20, 30, 40 e um último valor que você pode mudar. A mediana continua central, enquanto a média reage ao extremo.","Os exemplos são didáticos e não integram a base oficial."]
};
const baseRender=render;
render=function(){
 baseRender();
 const negative=rows().filter(d=>d.value<0);
 if(negative.length)$("content").insertAdjacentHTML("afterbegin",story("Há valores negativos na fonte",negative.length+" registro(s) neste recorte apresentam PIB per capita negativo. Eles foram preservados nas tabelas, nos rankings e na exportação. O Gini convencional não é apresentado para este recorte.","A escala logarítmica representa apenas valores positivos; consulte a tabela/exportação para a cobertura completa."));
 document.querySelectorAll("[data-topic]").forEach(b=>b.setAttribute("aria-current",b.dataset.topic===topic?"page":"false"));
 const t=teaching[topic],intro='<section class="lesson"><span class="eyebrow">'+t[0]+'</span><h2>'+t[1]+'</h2><p>'+t[2]+'</p><details><summary>Como aprofundar a leitura</summary><p>'+t[3]+'</p></details></section>';
 $("content").insertAdjacentHTML("afterbegin",intro);
 if(selectedId&&!yearRows(yr()).some(d=>d.id===selectedId)){
  $("content").insertAdjacentHTML("afterbegin",story("Município sem registro neste ano","Não há observação para a cidade selecionada no ano escolhido. Os demais números continuam descrevendo o recorte territorial.","Escolha outro ano para consultar a cidade."));
 }
 if(topic==="municipalities"&&selectedId){
  $("content").insertAdjacentHTML("beforeend",panel("Trajetória do município selecionado","PIB per capita ajustado pelo IPCA; lacunas significam ausência de observação.","city-trend",false));
 }
 if(topic!=="guide"&&topic!=="sectors")$("content").insertAdjacentHTML("beforeend",evidenceTable());
 if(topic==="sectors"){
  const year=2021,city=selectedId?yearRows(year).find(d=>d.id===selectedId):null;
  const a=rows(year).filter(d=>d.hasSectors),v=city?city.sectors:SECTORS.map((_,i)=>med(a.map(d=>d.sectors[i])));
  $("content").insertAdjacentHTML("beforeend",'<details class="evidence"><summary>Consultar participações em números</summary>'+statTable(["Setor",city?city.city:"Mediana do recorte em 2021"],SECTORS.map((n,i)=>[n,Number.isFinite(v[i])?dec(v[i]*100)+"%":"Sem dados"]))+'</details>');
 }
 if(topic==="guide")$("content").insertAdjacentHTML("beforeend",simulatorHTML());
 $("content").insertAdjacentHTML("beforeend",'<aside class="method-note"><b>Uma comparação em preços equivalentes.</b> O ajuste usa a média dos índices mensais do IPCA: valor do ano × IPCA médio de 2023 ÷ IPCA médio do ano. O IPCA mede preços ao consumidor; este ajuste não é o deflator oficial do PIB e não mede crescimento do volume de produção. A série termina em 2023, independentemente da data atual.</aside>');
 if(topic==="guide")bindSimulator();
 document.querySelectorAll("canvas").forEach(c=>{c.setAttribute("role","img");c.setAttribute("aria-label",c.closest(".panel").querySelector("h3")?.textContent||"Gráfico de dados municipais");});
};
const baseDraw=renderCharts;
renderCharts=function(){
 baseDraw();
 if($("city-trend")){
  lineChart("city-trend",Array.from({length:14},(_,i)=>{const y=2010+i,d=yearRows(y).find(r=>r.id===selectedId);return {x:y,y:d?d.value:null};}),"money");
 }
};
function simulatorHTML(){
 return '<section class="lesson simulator"><h2>Laboratório: média × mediana</h2><p>Cidades fictícias: 10, 20, 30, 40 e o valor escolhido abaixo (mil reais por habitante).</p><label for="extreme-value">Valor da quinta cidade</label><input id="extreme-value" type="range" min="50" max="500" step="10" value="100"><output id="simulation-result" aria-live="polite"></output><p>Experimente aumentar o último valor. A média muda; a mediana permanece 30 porque a posição central da lista não mudou.</p></section>'+
 '<section class="lesson"><h2>Um exemplo de inflação</h2><p>Se um indicador passa de R$ 100 para R$ 110, ele subiu 10% em valores nominais. Se os preços também subiram 10%, R$ 110 compram aproximadamente o mesmo que os R$ 100 anteriores. Esta é a razão para colocar os anos numa referência de preços comum.</p></section>';
}
function bindSimulator(){
 const slider=$("extreme-value"),out=$("simulation-result");
 function update(){const a=[10,20,30,40,Number(slider.value)];out.innerHTML='<b>Quinta cidade: '+slider.value+' mil</b><br>Média: '+dec(avg(a))+' mil · Mediana: '+fmt(med(a))+' mil';}
 slider.addEventListener("input",update);update();
}
/* Gráficos com eixos identificados e acesso aos valores numéricos. */
histogram=function(id,values){
 const s=setupCanvas(id);if(!s)return;
 const {ctx,w,h}=s,a=values.filter(v=>Number.isFinite(v)&&v>0);if(!a.length)return;
 const logs=a.map(Math.log10),lo=Math.min(...logs),hi=Math.max(...logs),span=hi-lo||1,n=8,bins=Array(n).fill(0);
 a.forEach(v=>bins[Math.min(n-1,Math.floor((Math.log10(v)-lo)/span*n))]++);
 const left=45,right=15,top=24,bottom=54,max=Math.max(...bins),bw=(w-left-right)/n;
 grid(ctx,w,h,left,right,top,bottom,0,max,v=>String(Math.round(v)));
 bins.forEach((c,i)=>{const bh=(h-top-bottom)*c/max;ctx.fillStyle="#327ac7";ctx.fillRect(left+i*bw+3,h-bottom-bh,bw-6,bh);});
 ctx.font="12px Arial";ctx.fillStyle="#435870";ctx.textAlign="left";ctx.fillText("Municípios",left,13);
 for(const i of [0,4,8]){ctx.textAlign=i===0?"left":i===8?"right":"center";ctx.fillText(money(10**(lo+span*i/n)),left+i*bw,h-bottom+20);}
 ctx.textAlign="center";ctx.fillText("PIB per capita · intervalos logarítmicos",w/2,h-6);
 const parent=$(id).parentElement;
 parent.insertAdjacentHTML("beforeend",'<details class="chart-values"><summary>Ver faixas e contagens</summary>'+statTable(["Faixa (R$ ajustados)","Municípios"],bins.map((count,i)=>[money(10**(lo+span*i/n))+" até "+money(10**(lo+span*(i+1)/n)),count]))+'</details>');
};
const initialDrawAll=drawAll;
drawAll=function(){document.querySelectorAll(".chart-values").forEach(el=>el.remove());renderCharts();};
window.addEventListener("resize",()=>document.querySelectorAll(".chart-values").forEach(el=>el.remove()));
document.addEventListener("click",e=>{
 if(e.target.closest("#export-csv")){
  const header=["ano","codigo_ibge","municipio","uf","regiao","pib_per_capita_nominal_rs","pib_per_capita_ajustado_ipca_2023_rs"];
  const csvCell=v=>'"'+String(v??"").replaceAll('"','""')+'"';
  const csv=[header,...rows().map(d=>[d.year,d.id,d.city,d.uf,d.region,d.nominal,d.value])].map(r=>r.map(csvCell).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");
  a.href=url;a.download="pib-municipal-"+yr()+"-"+($("state-filter").value||$("region-filter").value||"Brasil")+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 if(e.target.closest("#print-report"))window.print();
});
$("welcome").innerHTML='<section class="welcome"><div><span class="eyebrow">SEU ROTEIRO DE DESCOBERTA</span><h2>Transforme números em perguntas.</h2><p>Escolha um ano e um lugar. Leia a explicação, explore o gráfico e confira os valores. Cada tópico ensina uma maneira diferente de olhar a economia municipal.</p></div><ol><li><b>Explore</b> — escolha um tema no menu.</li><li><b>Compare</b> — altere ano, região ou estado.</li><li><b>Entenda</b> — leia o contexto e os limites.</li></ol></section>';
init();
