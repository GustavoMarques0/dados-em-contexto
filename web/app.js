"use strict";
const REGIONS=["Norte","Nordeste","Sudeste","Sul","Centro-oeste"];
const REGION_COLORS={"Norte":"#3786ae","Nordeste":"#df8b36","Sudeste":"#3b967b","Sul":"#8866b4","Centro-oeste":"#ca5d65"};
const SECTORS=["Agropecuária","Indústria","Serviços privados","Administração pública"];
const SECTOR_COLORS=["#5c9d77","#567db3","#df9a43","#9271b2"];
const TOPICS=[["overview","◫","Visão geral"],["regions","⌖","Regiões"],["municipalities","⌂","Municípios"],["sectors","▦","Setores"],["inequality","≈","Desigualdade"],["guide","?","Como ler"]];
let records=[],topic="overview",selectedId=null;
let recordsByYear = new Map();
const $=id=>document.getElementById(id);
const fmt=n=>!Number.isFinite(n)?"Indisponível":Number(n).toLocaleString("pt-BR",{maximumFractionDigits:0});
const dec=n=>!Number.isFinite(n)?"Indisponível":Number(n).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const money=n=>"R$ "+fmt(n);
const percent=n=>(n>=0?"+":"")+dec(n)+"%";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const med=xs=>{const a=xs.filter(Number.isFinite).sort((x,y)=>x-y);if(!a.length)return null;const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2;};
const avg=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const quant=(xs,q)=>{const a=xs.filter(Number.isFinite).sort((x,y)=>x-y);if(!a.length)return null;const p=(a.length-1)*q,l=Math.floor(p),h=Math.ceil(p);return a[l]+(a[h]-a[l])*(p-l);};
function gini(xs){const a=xs.filter(Number.isFinite).sort((x,y)=>x-y),n=a.length,total=a.reduce((s,x)=>s+x,0);if(!n||!total)return null;let sum=0;for(let i=0;i<n;i++)sum+=(i+1)*a[i];return 2*sum/(n*total)-(n+1)/n;}
function yr(){return Number($("year-filter").value);}
function yearRows(y){return recordsByYear.get(y)||[];}
function rows(y=yr()){const region=$("region-filter").value,uf=$("state-filter").value;return yearRows(y).filter(d=>(!region||d.region===region)&&(!uf||d.uf===uf));}
function init(){
 fetch("data.json").then(r=>{if(!r.ok)throw Error("A base preparada não foi encontrada.");return r.json();}).then(json=>{records=json.records;recordsByYear=new Map([...new Set(records.map(d=>d.year))].map(y=>[y,records.filter(d=>d.year===y&&Number.isFinite(d.value))]));setupFilters();setupTopics();render();}).catch(e=>{$("content").innerHTML='<div class="empty-state"><b>Não foi possível abrir os dados.</b><br>'+esc(e.message)+'<br><br>Execute python src/servidor_web.py na pasta do projeto.</div>';});
}
function setupFilters(){
 const years=[...new Set(records.map(d=>d.year))].sort((a,b)=>a-b);
 $("year-filter").innerHTML=years.map(y=>'<option value="'+y+'" '+(y===2023?"selected":"")+'>'+y+"</option>").join("");
 $("region-filter").innerHTML='<option value="">Todas as regiões</option>'+REGIONS.map(r=>'<option value="'+esc(r)+'">'+esc(r)+"</option>").join("");
 updateOptions();
 $("year-filter").onchange=()=>{updateOptions();render();};
 $("region-filter").onchange=()=>{selectedId=null;$("city-filter").value="";updateOptions();render();};
 $("state-filter").onchange=()=>{selectedId=null;$("city-filter").value="";updateOptions();render();};
 $("city-filter").oninput=()=>{chooseTypedCity();render();};
 $("reset-button").onclick=()=>{$("year-filter").value="2023";$("region-filter").value="";$("state-filter").value="";$("city-filter").value="";selectedId=null;$("city-filter").value="";updateOptions();render();};
}
function updateOptions(){
 const region=$("region-filter").value,ufOld=$("state-filter").value;
 const states=[...new Set(records.filter(d=>!region||d.region===region).map(d=>d.uf))].sort();
 $("state-filter").innerHTML='<option value="">Todos os estados</option>'+states.map(u=>'<option>'+u+"</option>").join("");
 if(states.includes(ufOld))$("state-filter").value=ufOld;
 const uf=$("state-filter").value;
 const cityList=[...new Map(records.filter(d=>d.year===yr()&&(!region||d.region===region)&&(!uf||d.uf===uf)).map(d=>[d.id,d])).values()].sort((a,b)=>a.city.localeCompare(b.city,"pt-BR"));
 $("city-options").innerHTML=cityList.map(d=>'<option value="'+esc(d.city+" — "+d.uf)+'" label="'+d.id+'"></option>').join("");
}
function chooseTypedCity(){
 const input=$("city-filter").value.trim().toLocaleLowerCase("pt-BR");
 if(!input){selectedId=null;return;}
 const d=records.find(x=>x.year===yr()&&(x.city+" — "+x.uf).toLocaleLowerCase("pt-BR")===input);
 if(d){topic="municipalities";selectedId=d.id;$("region-filter").value=d.region;updateOptions();$("state-filter").value=d.uf;}
 else selectedId=null;
}
function setupTopics(){
 $("topic-nav").innerHTML=TOPICS.map(t=>'<button class="topic-button '+(t[0]===topic?"active":"")+'" data-topic="'+t[0]+'"><span class="topic-icon">'+t[1]+"</span>"+t[2]+"</button>").join("");
 $("topic-nav").onclick=e=>{const b=e.target.closest("[data-topic]");if(!b)return;topic=b.dataset.topic;setupTopics();render();};
}
function card(label,value,detail){return '<div class="kpi-card"><div class="kpi-label">'+label+'</div><div class="kpi-value">'+value+'</div><div class="kpi-detail">'+detail+"</div></div>";}
function story(title,text,note){return '<div class="story-card"><div class="story-icon">✦</div><div><h3>'+esc(title)+'</h3><p>'+esc(text)+'</p>'+(note?'<div class="caveat">'+esc(note)+"</div>":"")+"</div></div>";}
function section(title,sub,pill){return '<div class="content-heading"><div><h2>'+title+"</h2>"+(sub?'<p>'+sub+"</p>":"")+"</div>"+(pill?'<span class="pill">'+pill+"</span>":"")+"</div>";}
function panel(title,sub,id,short){return '<div class="panel"><div class="panel-title"><div><h3>'+title+'</h3><p>'+sub+'</p></div></div><canvas class="chart '+(short?"short":"")+'" id="'+id+'"></canvas><div class="legend" id="'+id+'-legend"></div></div>';}
function titleOnly(title,sub){return '<div class="panel-title"><div><h3>'+title+'</h3><p>'+sub+"</p></div></div>";}
function empty(){return '<div class="empty-state">Não há dados para esse recorte. Remova um filtro ou escolha outra região.</div>';}
function comparison(list,y){
 const pair=commonPair(list,rows(y-1));const current=med(pair.current.map(d=>d.value)),previous=med(pair.previous.map(d=>d.value));
 if(current===null)return "Este é o primeiro ano disponível para a comparação. Use o próximo ano para observar a variação.";
 if(previous===null)return "Em "+y+", a mediana do recorte é "+money(current)+". Não há comparação disponível com o ano anterior para essa seleção.";
 const change=(current/previous-1)*100,word=change>0?"mais alta":change<0?"mais baixa":"estável";
 return "A mediana do PIB per capita ficou "+word+" em "+y+" do que em "+(y-1)+": "+money(current)+" contra "+money(previous)+" em reais de 2023 ("+percent(change)+"). A comparação usa os mesmos municípios nos dois anos. Ela descreve a mudança do indicador; não identifica suas causas.";
}
function render(){
 document.querySelectorAll(".topic-button").forEach(b=>b.classList.toggle("active",b.dataset.topic===topic));
 const y=yr(),data=rows(),region=$("region-filter").value||"Brasil",uf=$("state-filter").value;
 $("filter-count").textContent=fmt(data.length)+" municípios";
 $("revision-note").classList.toggle("hidden",y<2022);
 const headings={
 overview:["PIB dos municípios, sem complicação","Explore a distribuição e a evolução do indicador."],
 regions:["As diferenças entre regiões","Compare medianas e trajetórias territoriais."],
 municipalities:["Municípios lado a lado","Explore o ranking e o resultado de um município."],
 sectors:["O que compõe a economia municipal?","Veja a participação dos setores nos dados disponíveis."],
 inequality:["Como os valores se distribuem?","Observe as diferenças entre municípios."],
 guide:["Como ler estes números","Conceitos e limites explicados sem jargão."]
 };
 $("page-title").textContent=headings[topic][0];$("page-subtitle").textContent=headings[topic][1];
 const renderers={overview:overview,regions:regionView,municipalities:municipalityView,sectors:sectors,inequality:inequality,guide:guide};
 $("content").innerHTML=renderers[topic](data,y,region,uf);
 requestAnimationFrame(drawAll);
}
function overview(data,y,region,uf){
 if(!data.length)return empty();
 const v=data.map(d=>d.value),m=med(v),a=avg(v),q1=quant(v,.25),q3=quant(v,.75);
 return section("Panorama de "+region+(uf?" · "+uf:""),"Ano "+y+". Cada município conta uma vez; a população não é o peso deste resumo.","")+
 '<div class="kpi-grid">'+card("Mediana municipal",money(m),"metade abaixo e metade acima")+card("Média municipal",money(a),"sobe com valores extremos")+card("Municípios",fmt(data.length),"com indicador disponível")+card("Faixa central",money(q1)+" – "+money(q3),"50% central dos municípios")+"</div>"+
 story("O que aconteceu?",comparison(data,y),"Valores em reais médios de 2023. PIB per capita não é renda recebida por uma pessoa.")+
 '<div class="grid-2">'+panel("Evolução ao longo do tempo","Mediana municipal, corrigida pelo IPCA","overview-chart",false)+panel("Distribuição dos municípios","Faixas de valores no ano "+y+"; escala logarítmica","histogram",false)+"</div>"+
 section("Por que olhar a mediana?","Poucos municípios com valores muito altos podem puxar a média para cima.","")+
 story("Uma comparação mais representativa","Em "+region+(uf?" ("+uf+")":"")+", a mediana é "+money(m)+" e a média é "+money(a)+". A diferença é "+money(a-m)+". A mediana ajuda a descrever o município central sem ser tão puxada pelos extremos.","Isso não significa que todos os municípios estejam perto da mediana.");
}
function regionView(data,y){
 if(!data.length)return empty();
 const selectedRegion=$("region-filter").value,selectedUF=$("state-filter").value;
 const whole=selectedUF?yearRows(y).filter(d=>!selectedRegion||d.region===selectedRegion):yearRows(y);
 const key=selectedUF?"uf":"region",names=selectedUF?[...new Set(whole.map(d=>d.uf))].sort():REGIONS;
 const groups=names.map(name=>({name:name,values:whole.filter(d=>d[key]===name).map(d=>d.value)})).map(g=>({name:g.name,value:med(g.values)})).filter(g=>g.value!==null).sort((a,b)=>b.value-a.value);
 const hi=groups[0],lo=groups[groups.length-1],gap=hi&&lo?(hi.value/lo.value-1)*100:0;
 return section("Comparação territorial em "+y,selectedUF?"Medianas por estado, em reais de 2023.":"Medianas por região, em reais de 2023.","Maior diferença: "+percent(gap))+
 story("O que os dados mostram?","A maior mediana é "+hi.name+" ("+money(hi.value)+"); a menor é "+lo.name+" ("+money(lo.value)+"). A maior está "+percent(gap)+" acima da menor neste ano. Isso descreve diferenças territoriais no indicador, não diferenças de salário.","A mediana regional dá o mesmo peso a cada município, não a cada morador.")+
 '<div class="grid-2">'+panel("Mediana por território","Ordenação decrescente no ano selecionado","region-chart",true)+panel("Trajetória das regiões","Mediana em reais de 2023","region-trend",false)+"</div>"+
 section("Como interpretar","Diferenças podem refletir atividades econômicas, concentração produtiva e população. Este gráfico não identifica a causa da diferença.","");
}
function municipalityView(data,y,region){
 if(!data.length)return empty();
 const ordered=data.slice().sort((a,b)=>b.value-a.value),chosen=selectedId?records.find(d=>d.id===selectedId&&d.year===y):null;
 let narrative="Selecione um município na busca para ver sua comparação. As tabelas mostram os dez maiores e menores valores dentro dos filtros.";
 if(chosen){
  const rank=ordered.filter(d=>d.value>chosen.value).length+1,above=100*ordered.filter(d=>d.value<chosen.value).length/ordered.length;
  const previous=records.find(d=>d.id===chosen.id&&d.year===y-1),regMedian=med(yearRows(y).filter(d=>d.region===chosen.region).map(d=>d.value));
  narrative=chosen.city+" ("+chosen.uf+") ocupa a posição "+fmt(rank)+" de "+fmt(ordered.length)+" no recorte e está acima de aproximadamente "+fmt(above)+"% dos municípios comparados. Seu indicador é "+money(chosen.value)+"; a mediana de "+chosen.region+" é "+money(regMedian)+".";
  narrative+=previous&&previous.value>0?" De "+(y-1)+" para "+y+", variou "+percent((chosen.value/previous.value-1)*100)+" após ajuste pelo IPCA.":previous?" O ano anterior tem valor zero ou negativo; a variação percentual usual não é apresentada.":" Não há valor anterior disponível para essa comparação.";
 }
 const top=ordered.slice(0,10),bottom=ordered.slice(-10).reverse();
 return section("Municípios em "+y,"Ranking dentro de "+region+($("state-filter").value?" · "+$("state-filter").value:"")+"; escolha uma linha para entender o município.","")+
 story(chosen?"O que significa a posição?":"Como usar o ranking",narrative,"Um PIB per capita alto ou baixo não mostra como a renda é distribuída entre os moradores.")+
 '<div class="grid-2"><div class="panel">'+titleOnly("Maiores valores","Dez maiores PIB per capita no recorte.")+table(top,1)+'</div><div class="panel">'+titleOnly("Menores valores","Dez menores PIB per capita no recorte.")+table(bottom,ordered.length,-1)+"</div></div>"+
 '<div class="panel">'+titleOnly("Vinte maiores do recorte","Escala linear; o comprimento das barras representa o valor do indicador.")+'<canvas class="chart short" id="municipality-chart"></canvas></div>';
}
function table(items,start,direction=1){return '<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>Município</th><th>UF</th><th class="num">PIB per capita</th></tr></thead><tbody>'+items.map((d,i)=>'<tr><td class="rank">'+(start+direction*i)+'</td><td><button class="city-link" data-id="'+d.id+'">'+esc(d.city)+'</button></td><td>'+d.uf+'</td><td class="num">'+money(d.value)+"</td></tr>").join("")+"</tbody></table></div>";}
function sectors(){
 const region=$("region-filter").value,uf=$("state-filter").value,selected=selectedId?records.find(d=>d.year===2021&&d.id===selectedId):null;
 const list=records.filter(d=>d.year===2021&&d.hasSectors&&(!region||d.region===region)&&(!uf||d.uf===uf));
 let text="A composição setorial mostra como o valor adicionado bruto se reparte entre atividades. Esta base tem valores setoriais até 2021.";
 if(selected){const pairs=selected.sectors.map((v,i)=>({name:SECTORS[i],value:v})).filter(x=>x.value!==null).sort((a,b)=>b.value-a.value);text="Em 2021, a maior participação no valor adicionado bruto de "+selected.city+" foi "+pairs[0].name.toLowerCase()+" ("+dec(pairs[0].value*100)+"%). Essa parcela não é a renda recebida pelos moradores.";}
 return section(selected?"Composição setorial de "+selected.city:"Composição setorial por região",selected?"Participações do município em 2021.":"Mediana municipal das participações em 2021.","Dados até 2021")+
 story("O que o gráfico representa?",text,"Serviços privados excluem administração pública. Medianas setoriais separadas podem não somar exatamente 100%.")+
 '<div class="panel">'+titleOnly("Participação no valor adicionado bruto","Barras separadas mostram cada participação. Ao selecionar uma cidade, são exibidas suas próprias participações.")+'<canvas class="chart" id="sector-chart"></canvas><div class="legend">'+SECTORS.map((s,i)=>'<span><i style="background:'+SECTOR_COLORS[i]+'"></i>'+s+"</span>").join("")+"</div></div>"+
 section("Por que só 2021?","Os componentes setoriais não foram publicados para 2022 e 2023 nesta planilha. Não extrapolamos os valores para esses anos.","");
}
function inequality(data,y,region){
 if(!data.length)return empty();
 const values=data.map(d=>d.value),g=gini(values),first=gini(rows(2010).map(d=>d.value)),q1=quant(values,.25),q3=quant(values,.75),hi=Math.max(...values),lo=Math.min(...values);
 const desc=g<first?"mais próxima entre municípios":g>first?"mais desigual entre municípios":"sem mudança em relação ao início da série";
 const msg=g===null?"O Gini convencional não é apresentado quando o recorte inclui valores negativos ou não possui observações.":first===null?"O Gini é "+dec(g)+" no ano selecionado. A referência de 2010 não permite comparação pelo Gini convencional.":"O Gini municipal é "+dec(g)+" em "+y+", contra "+dec(first)+" em 2010. Nesta medida, a distribuição está "+desc+".";
 return section("Distribuição dos valores · "+region,"O Gini compara a desigualdade entre municípios, atribuindo o mesmo peso para cada um.","")+
 '<div class="kpi-grid">'+card("Gini municipal",dec(g),"0 representa igualdade perfeita entre municípios")+card("Metade central",money(q1)+" – "+money(q3),"intervalo entre o 1º e o 3º quartil")+card("Maior valor",money(hi),"sensível a valores extremos")+card("Menor valor",money(lo),"menor indicador no recorte")+"</div>"+
 story("O que aconteceu?",msg,"Não mede desigualdade entre pessoas. Um Gini menor não prova que as famílias ficaram mais ricas.")+
 '<div class="grid-2">'+panel("Trajetória do Gini","Quanto maior o índice, maior a distância relativa entre os valores municipais","gini-chart",true)+panel("Faixas de PIB per capita","Distribuição no ano selecionado; escala logarítmica","histogram",true)+"</div>"+
 section("Leitura cautelosa","Considere mediana e quartis junto com o Gini. Municípios com atividades econômicas muito concentradas podem ter valores extremos.","");
}
function guide(){
 const defs=[
 ["PIB per capita","PIB municipal dividido pela população usada pelo IBGE. Não é salário, renda média recebida ou riqueza individual."],
 ["Reais de 2023","Valores anteriores foram corrigidos pelo IPCA médio anual para reduzir o efeito da inflação geral e compará-los numa mesma referência de preços."],
 ["Mediana municipal","Ordenamos os municípios e pegamos o valor do meio. Cada município pesa igual, independentemente de sua população."],
 ["Média municipal","Soma dos valores municipais dividida pelo número de municípios. Valores extremos puxam a média para cima."],
 ["Gini municipal","Resume a desigualdade entre os valores de PIB per capita dos municípios. Não é ponderado por população e não mede desigualdade entre moradores."],
 ["Valor adicionado setorial","Indica a contribuição das atividades à produção local. Serviços privados não incluem administração pública nesta base."],
 ["Limite de 2022–2023","A planilha informa possibilidade de revisão e uso de referências populacionais diferentes, relacionadas ao Censo 2022 e à estimativa de 2023."],
 ["O que não se pode concluir","A análise mostra padrões e diferenças, mas não identifica causas. Não prova que um setor, região ou política causou o resultado."]
 ];
 return section("Conceitos sem jargão","Leia estas definições antes de interpretar os rankings ou as variações.","")+
 story("Regra principal","Use os números para descrever diferenças e mudanças observadas. Sozinhos, eles não informam quanto cada pessoa recebe nem por que um município tem aquele resultado.","")+
 '<div class="definition-list">'+defs.map(d=>'<div class="definition"><b>'+d[0]+'</b><p>'+d[1]+"</p></div>").join("")+"</div>"+
 section("Fontes","Base municipal do IBGE e série do IPCA do SIDRA.","")+
 '<div class="panel"><p>PIB dos Municípios: <a href="https://www.ibge.gov.br/estatisticas/economicas/contas-nacionais/9088-produto-interno-bruto-dos-municipios.html" target="_blank" rel="noopener">página oficial do IBGE</a></p><p>IPCA mensal: <a href="https://sidra.ibge.gov.br/tabela/1737" target="_blank" rel="noopener">SIDRA, tabela 1737</a>, índice geral do Brasil.</p></div>';
}
function renderCharts(){
 const years=[...new Set(records.map(d=>d.year))].sort((a,b)=>a-b),region=$("region-filter").value,uf=$("state-filter").value;
 if($("overview-chart"))lineChart("overview-chart",years.map(y=>({x:y,y:med(rows(y).map(d=>d.value))})),"money");
 if($("histogram"))histogram("histogram",rows().map(d=>d.value));
 if($("region-chart")){
  const data=yearRows(yr()),useUF=Boolean(uf),key=useUF?"uf":"region";
  const list=useUF?[...new Set(data.filter(d=>!region||d.region===region).map(d=>d.uf))].sort():REGIONS;
  bars("region-chart",list.map(name=>({name,value:med(data.filter(d=>d[key]===name).map(d=>d.value))})).filter(x=>x.value!==null).sort((a,b)=>b.value-a.value),uf||region);
 }
 if($("region-trend"))multiLine("region-trend",REGIONS.map(name=>({name,points:years.map(y=>({x:y,y:med(yearRows(y).filter(d=>d.region===name).map(d=>d.value))}))})),region);
 if($("municipality-chart"))bars("municipality-chart",rows().slice().sort((a,b)=>b.value-a.value).slice(0,20).map(d=>({name:d.city,value:d.value})),null,true);
 if($("sector-chart")){
  const chosen=selectedId?records.find(d=>d.id===selectedId&&d.year===2021):null;
  const names=region?[region]:REGIONS;
  const set=names.map(name=>{const a=records.filter(d=>d.year===2021&&d.hasSectors&&d.region===name&&(!uf||d.uf===uf));return {name,values:SECTORS.map((_,i)=>med(a.map(d=>d.sectors[i]))) };});
  grouped("sector-chart",chosen?[{name:chosen.city,values:chosen.sectors}]:set);
 }
 if($("gini-chart"))lineChart("gini-chart",years.map(y=>({x:y,y:gini(rows(y).map(d=>d.value))})),"gini");
}
function setupCanvas(id){const c=$(id);if(!c)return null;const ratio=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;c.width=w*ratio;c.height=h*ratio;const ctx=c.getContext("2d");ctx.scale(ratio,ratio);return {ctx,w,h};}
function grid(ctx,w,h,left,right,top,bottom,lo,hi,formatter){
 ctx.font="10px Arial";ctx.textAlign="right";ctx.textBaseline="middle";ctx.fillStyle="#8492a4";
 for(let i=0;i<5;i++){const v=lo+(hi-lo)*i/4,y=top+(h-top-bottom)*(1-i/4);ctx.strokeStyle="#e8edf2";ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-right,y);ctx.stroke();ctx.fillText(formatter(v),left-8,y);}
}
function xlabels(ctx,fn,h,bottom){ctx.fillStyle="#8492a4";ctx.font="10px Arial";ctx.textAlign="center";ctx.textBaseline="top";for(const y of [2010,2013,2016,2019,2023])ctx.fillText(String(y),fn(y),h-bottom+8);}
function lineChart(id,points,kind){
 const s=setupCanvas(id);if(!s)return;const {ctx,w,h}=s,p=points.filter(d=>Number.isFinite(d.y));if(!p.length)return;
 const left=54,right=12,top=15,bottom=31,values=p.map(d=>d.y),min=Math.min(...values),max=Math.max(...values),pad=(max-min)*.12||.05,lo=min<0?min-pad:Math.max(0,min-pad),hi=max+pad;
 const x=v=>left+(v-2010)/13*(w-left-right),y=v=>top+(hi-v)/(hi-lo)*(h-top-bottom);
 grid(ctx,w,h,left,right,top,bottom,lo,hi,v=>kind==="gini"?v.toFixed(2):Math.round(v/1000)+"k");
 ctx.strokeStyle="#3172c7";ctx.lineWidth=2.5;ctx.beginPath();let connected=false;points.forEach(d=>{if(!Number.isFinite(d.y)){connected=false;return;}if(connected)ctx.lineTo(x(d.x),y(d.y));else ctx.moveTo(x(d.x),y(d.y));connected=true;});ctx.stroke();
 ctx.fillStyle="#3172c7";p.forEach(d=>{ctx.beginPath();ctx.arc(x(d.x),y(d.y),2.5,0,Math.PI*2);ctx.fill();});
 xlabels(ctx,x,h,bottom);
}
function multiLine(id,series,selected){
 const s=setupCanvas(id);if(!s)return;const {ctx,w,h}=s,all=series.flatMap(g=>g.points.map(p=>p.y).filter(Number.isFinite));if(!all.length)return;
 const left=54,right=12,top=15,bottom=31,min=Math.min(...all),max=Math.max(...all),pad=(max-min)*.1||1,lo=Math.max(0,min-pad),hi=max+pad;
 const x=v=>left+(v-2010)/13*(w-left-right),y=v=>top+(hi-v)/(hi-lo)*(h-top-bottom);
 grid(ctx,w,h,left,right,top,bottom,lo,hi,v=>Math.round(v/1000)+"k");
 series.forEach(g=>{const p=g.points.filter(d=>Number.isFinite(d.y));ctx.strokeStyle=REGION_COLORS[g.name];ctx.globalAlpha=(selected && g.name!==selected) ? 0.28 : 1;ctx.lineWidth=selected===g.name?3:2;ctx.beginPath();p.forEach((d,i)=>i?ctx.lineTo(x(d.x),y(d.y)):ctx.moveTo(x(d.x),y(d.y)));ctx.stroke();ctx.globalAlpha=1;});
 xlabels(ctx,x,h,bottom);const legend=$(id+"-legend");if(legend)legend.innerHTML=series.map(g=>'<span><i style="background:'+REGION_COLORS[g.name]+'"></i>'+g.name+"</span>").join("");
}
function bars(id,data,selected,wideLabels){
 const s=setupCanvas(id);if(!s)return;const {ctx,w,h}=s,list=data.filter(d=>Number.isFinite(d.value));if(!list.length)return;
 const left=wideLabels?155:110,right=110,top=8,bottom=9,max=Math.max(...list.map(d=>d.value)),rh=(h-top-bottom)/list.length;
 ctx.font="10px Arial";list.forEach((d,i)=>{const cy=top+i*rh+rh/2,bw=(w-left-right)*d.value/max;ctx.textAlign="right";ctx.textBaseline="middle";ctx.fillStyle="#6e7e91";ctx.fillText(d.name.length>(wideLabels?18:14)?d.name.slice(0,wideLabels?17:13)+"…":d.name,left-8,cy);ctx.fillStyle=selected===d.name?"#2765c5":"#95b6e2";ctx.fillRect(left,cy-Math.min(8,rh*.3),bw,Math.min(16,rh*.6));ctx.textAlign="left";ctx.fillStyle="#5d6e83";ctx.fillText(money(d.value),Math.min(left+bw+5,w-100),cy);});
}
function histogram(id,values){
 const s=setupCanvas(id);if(!s)return;const {ctx,w,h}=s,a=values.filter(Number.isFinite);if(!a.length)return;
 const logs=a.map(v=>Math.log10(Math.max(v,1))),lo=Math.min(...logs),hi=Math.max(...logs),n=12,bins=Array(n).fill(0);
 a.forEach(v=>bins[Math.min(n-1,Math.floor((Math.log10(Math.max(v,1))-lo)/(hi-lo||1)*n))]++);
 const max=Math.max(...bins),left=35,right=8,top=18,bottom=28,bw=(w-left-right)/n;
 bins.forEach((c,i)=>{const bh=(h-top-bottom)*c/max;ctx.fillStyle="#83a9dc";ctx.fillRect(left+i*bw+2,h-bottom-bh,bw-4,bh);});
 ctx.font="9px Arial";ctx.fillStyle="#8492a4";ctx.textAlign="left";ctx.fillText("menor valor",left,h-12);ctx.textAlign="right";ctx.fillText("maior",w-right,h-12);ctx.textAlign="center";ctx.fillText("Escala logarítmica · cada barra agrupa valores próximos",w/2,10);
}
function grouped(id,groups){
 const s=setupCanvas(id);if(!s)return;const {ctx,w,h}=s,left=58,right=14,top=22,bottom=42,plotH=h-top-bottom,plotW=w-left-right;
 ctx.font="10px Arial";ctx.textAlign="right";ctx.textBaseline="middle";ctx.fillStyle="#8492a4";
 for(let p=0;p<=100;p+=20){const y=top+plotH*(1-p/100);ctx.strokeStyle="#e8edf2";ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-right,y);ctx.stroke();ctx.fillText(p+"%",left-7,y);}
 const groupW=plotW/groups.length,barW=Math.min(24,groupW/(SECTORS.length+1));
 groups.forEach((g,i)=>{const center=left+(i+.5)*groupW;g.values.forEach((v,j)=>{if(!Number.isFinite(v))return;const bh=Math.min(100,v*100)*plotH/100,x=center-(SECTORS.length*barW)/2+j*barW,y=top+plotH-bh;ctx.fillStyle=SECTOR_COLORS[j];ctx.fillRect(x,y,barW-3,bh);});ctx.fillStyle="#68798d";ctx.textAlign="center";ctx.fillText(g.name,center,h-bottom+15);});
}
document.addEventListener("click",e=>{
 const button=e.target.closest("[data-id]");if(!button)return;
 const d=records.find(x=>x.id===button.dataset.id&&x.year===yr());if(!d)return;
 selectedId=d.id;$("city-filter").value=d.city+" — "+d.uf;$("region-filter").value=d.region;updateOptions();$("state-filter").value=d.uf;render();window.scrollTo({top:0,behavior:"smooth"});
});
window.addEventListener("resize",()=>requestAnimationFrame(renderCharts));
function drawAll(){renderCharts();}

