"""Dashboard desktop simples, interativo e feito apenas com Python/Tkinter."""
from __future__ import annotations

import tkinter as tk
from tkinter import ttk, messagebox
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / "data" / "processed" / "pib_municipal_tratado.csv"
REGIONS = ["Todas", "Norte", "Nordeste", "Sudeste", "Sul", "Centro-oeste"]
COLORS = {"Norte": "#277da1", "Nordeste": "#f8961e", "Sudeste": "#43aa8b",
          "Sul": "#9b5de5", "Centro-oeste": "#f94144"}


class Dashboard(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("PIB dos Municípios Brasileiros | 2010–2023")
        self.geometry("1280x820")
        self.minsize(1050, 700)
        if not DATA_FILE.exists():
            messagebox.showerror("Base tratada não encontrada",
                                 "Execute primeiro: python src/analise.py")
            self.destroy()
            return
        self.data = pd.read_csv(DATA_FILE)
        self.data["ano"] = self.data["ano"].astype(int)
        self.years = sorted(self.data["ano"].unique())
        self._style()
        self._build()
        self.refresh()

    def _style(self):
        self.configure(bg="#f4f6f8")
        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure("TFrame", background="#f4f6f8")
        style.configure("Card.TFrame", background="white", relief="flat")
        style.configure("TLabel", background="#f4f6f8", foreground="#243142", font=("Segoe UI", 10))
        style.configure("Title.TLabel", font=("Segoe UI", 20, "bold"), foreground="#172b4d")
        style.configure("Kpi.TLabel", background="white", font=("Segoe UI", 20, "bold"), foreground="#172b4d")
        style.configure("KpiName.TLabel", background="white", foreground="#637083", font=("Segoe UI", 9))
        style.configure("Treeview", rowheight=26, font=("Segoe UI", 9))
        style.configure("Treeview.Heading", font=("Segoe UI", 9, "bold"))

    def _build(self):
        header = ttk.Frame(self, padding=(22, 18, 22, 8))
        header.pack(fill="x")
        ttk.Label(header, text="PIB dos Municípios Brasileiros", style="Title.TLabel").pack(anchor="w")
        ttk.Label(header, text="PIB per capita em reais médios de 2023 · Fonte: IBGE/SIDRA + IPCA",
                  foreground="#65758b").pack(anchor="w", pady=(4, 0))

        filters = ttk.Frame(self, padding=(22, 8))
        filters.pack(fill="x")
        ttk.Label(filters, text="Ano").pack(side="left")
        self.year_var = tk.StringVar(value=str(self.years[-1]))
        years = ttk.Combobox(filters, textvariable=self.year_var, values=self.years, width=9, state="readonly")
        years.pack(side="left", padx=(7, 20))
        years.bind("<<ComboboxSelected>>", lambda _: self.refresh())
        ttk.Label(filters, text="Região").pack(side="left")
        self.region_var = tk.StringVar(value="Todas")
        regions = ttk.Combobox(filters, textvariable=self.region_var, values=REGIONS, width=18, state="readonly")
        regions.pack(side="left", padx=(7, 20))
        regions.bind("<<ComboboxSelected>>", lambda _: self.refresh())
        ttk.Label(filters, text="UF").pack(side="left")
        self.uf_var = tk.StringVar(value="Todas")
        self.uf_box = ttk.Combobox(filters, textvariable=self.uf_var, width=8, state="readonly")
        self.uf_box.pack(side="left", padx=(7, 20))
        self.uf_box.bind("<<ComboboxSelected>>", lambda _: self.refresh())
        ttk.Label(filters, text="Buscar município").pack(side="left")
        self.search_var = tk.StringVar()
        search = ttk.Entry(filters, textvariable=self.search_var, width=25)
        search.pack(side="left", padx=(7, 8))
        search.bind("<KeyRelease>", lambda _: self.refresh())
        ttk.Button(filters, text="Limpar filtros", command=self.reset_filters).pack(side="left")

        cards = ttk.Frame(self, padding=(22, 8))
        cards.pack(fill="x")
        self.kpis = {}
        for key, label in [("median", "Mediana municipal"), ("mean", "Média municipal"),
                           ("cities", "Municípios no recorte"), ("spread", "Diferença Q3 − Q1")]:
            card = ttk.Frame(cards, style="Card.TFrame", padding=14)
            card.pack(side="left", fill="x", expand=True, padx=(0, 10))
            ttk.Label(card, text=label, style="KpiName.TLabel").pack(anchor="w")
            value = ttk.Label(card, text="—", style="Kpi.TLabel")
            value.pack(anchor="w", pady=(5, 0))
            self.kpis[key] = value

        notebook = ttk.Notebook(self)
        notebook.pack(fill="both", expand=True, padx=22, pady=(8, 20))
        main_tab = ttk.Frame(notebook, padding=10)
        sector_tab = ttk.Frame(notebook, padding=10)
        notebook.add(main_tab, text="Evolução e ranking")
        notebook.add(sector_tab, text="Composição setorial (até 2021)")

        main_tab.columnconfigure(0, weight=1)
        main_tab.columnconfigure(1, weight=1)
        main_tab.rowconfigure(0, weight=1)
        chart_frame = ttk.LabelFrame(main_tab, text="Mediana do PIB per capita por região", padding=8)
        chart_frame.grid(row=0, column=0, sticky="nsew", padx=(0, 8))
        self.line_canvas = tk.Canvas(chart_frame, bg="white", highlightthickness=0, height=440)
        self.line_canvas.pack(fill="both", expand=True)
        table_frame = ttk.LabelFrame(main_tab, text="Municípios no ano e recorte selecionados", padding=8)
        table_frame.grid(row=0, column=1, sticky="nsew", padx=(8, 0))
        table_frame.rowconfigure(0, weight=1)
        table_frame.columnconfigure(0, weight=1)
        self.tree = ttk.Treeview(table_frame, columns=("rank", "municipio", "uf", "pib"), show="headings")
        for col, label, width in [("rank", "#", 45), ("municipio", "Município", 220),
                                  ("uf", "UF", 55), ("pib", "PIB per capita (R$)", 150)]:
            self.tree.heading(col, text=label)
            self.tree.column(col, width=width, anchor="e" if col == "pib" else "w")
        yscroll = ttk.Scrollbar(table_frame, orient="vertical", command=self.tree.yview)
        self.tree.configure(yscrollcommand=yscroll.set)
        self.tree.grid(row=0, column=0, sticky="nsew")
        yscroll.grid(row=0, column=1, sticky="ns")
        ttk.Label(table_frame, text="Ordenação decrescente; busca pelo nome filtra a lista.",
                  foreground="#637083").grid(row=1, column=0, sticky="w", pady=(7, 0))
        self.sector_canvas = tk.Canvas(sector_tab, bg="white", highlightthickness=0)
        self.sector_canvas.pack(fill="both", expand=True)
        ttk.Label(sector_tab, text="Mediana municipal da participação de cada setor no valor adicionado bruto, por região, em 2021.",
                  foreground="#637083").pack(anchor="w", pady=(8, 0))

    def reset_filters(self):
        self.region_var.set("Todas")
        self.uf_var.set("Todas")
        self.search_var.set("")
        self.year_var.set(str(self.years[-1]))
        self.refresh()

    def refresh(self):
        if not hasattr(self, "tree"):
            return
        region = self.region_var.get()
        base = self.data[self.data["ano"] == int(self.year_var.get())]
        if region != "Todas":
            base = base[base["regiao"] == region]
        available_ufs = ["Todas"] + sorted(base["uf"].dropna().unique().tolist())
        self.uf_box.configure(values=available_ufs)
        if self.uf_var.get() not in available_ufs:
            self.uf_var.set("Todas")
        if self.uf_var.get() != "Todas":
            base = base[base["uf"] == self.uf_var.get()]
        query = self.search_var.get().strip().casefold()
        if query:
            base = base[base["municipio"].str.casefold().str.contains(query, na=False)]
        values = base["pib_per_capita_reais_2023"].dropna()
        if len(values):
            self.kpis["median"].configure(text=self.money(values.median()))
            self.kpis["mean"].configure(text=self.money(values.mean()))
            self.kpis["cities"].configure(text=f"{base.codigo_municipio.nunique():,}".replace(",", "."))
            self.kpis["spread"].configure(text=self.money(values.quantile(.75)-values.quantile(.25)))
        else:
            for key in self.kpis:
                self.kpis[key].configure(text="—")
        ranked = base.sort_values("pib_per_capita_reais_2023", ascending=False).head(100)
        self.tree.delete(*self.tree.get_children())
        for rank, (_, row) in enumerate(ranked.iterrows(), 1):
            self.tree.insert("", "end", values=(rank, row.municipio, row.uf,
                                                self.money(row.pib_per_capita_reais_2023)))
        self.draw_trend()
        self.draw_sectors()

    @staticmethod
    def money(value):
        return ("R$ " + f"{value:,.0f}").replace(",", "X").replace(".", ",").replace("X", ".")

    def draw_trend(self):
        canvas = self.line_canvas
        canvas.delete("all")
        canvas.update_idletasks()
        width = max(canvas.winfo_width(), 550)
        height = max(canvas.winfo_height(), 380)
        left, right, top, bottom = 76, 20, 28, 50
        chosen = self.region_var.get()
        if chosen == "Todas":
            groups = list(COLORS)
        else:
            groups = [chosen]
        sub = self.data[self.data["regiao"].isin(groups)]
        med = sub.groupby(["ano", "regiao"])["pib_per_capita_reais_2023"].median().reset_index()
        vals = med["pib_per_capita_reais_2023"].dropna()
        if vals.empty:
            return
        low, high = float(vals.min()), float(vals.max())
        pad = (high-low)*.12 or 1
        low, high = max(0, low-pad), high+pad
        x = lambda year: left+(year-2010)/13*(width-left-right)
        y = lambda value: top+(high-value)/(high-low)*(height-top-bottom)
        for i in range(5):
            value = low+(high-low)*i/4
            yy = y(value)
            canvas.create_line(left, yy, width-right, yy, fill="#e4e9ef")
            canvas.create_text(left-8, yy, text=f"{value/1000:.0f}k", anchor="e", fill="#637083")
        for year in range(2010, 2024, 2):
            canvas.create_text(x(year), height-bottom+20, text=str(year), fill="#637083")
        for group, rows in med.groupby("regiao"):
            rows = rows.sort_values("ano")
            points = []
            for _, row in rows.iterrows():
                points.extend([x(row.ano), y(row.pib_per_capita_reais_2023)])
            if len(points) >= 4:
                canvas.create_line(*points, fill=COLORS[group], width=3, smooth=False)
                canvas.create_oval(points[-2]-4, points[-1]-4, points[-2]+4, points[-1]+4,
                                   fill=COLORS[group], outline="")
            canvas.create_rectangle(left+12, top+16*list(COLORS).index(group),
                                    left+24, top+16*list(COLORS).index(group)+4,
                                    fill=COLORS[group], outline="")
            canvas.create_text(left+31, top+16*list(COLORS).index(group)+2,
                               text=group, anchor="w", fill="#344054", font=("Segoe UI", 8))
        canvas.create_text(width/2, height-8, text="Ano (valores corrigidos para reais de 2023)",
                           fill="#637083")

    def draw_sectors(self):
        canvas = self.sector_canvas
        canvas.delete("all")
        canvas.update_idletasks()
        width = max(canvas.winfo_width(), 800)
        height = max(canvas.winfo_height(), 350)
        columns = ["participacao_agro", "participacao_industria",
                   "participacao_servicos", "participacao_administracao"]
        labels = ["Agropecuária", "Indústria", "Serviços privados", "Administração pública"]
        sectors = self.data[(self.data["ano"] == 2021) & self.data["tem_composicao_setorial"].astype(bool)]
        region = self.region_var.get()
        if region != "Todas":
            sectors = sectors[sectors["regiao"] == region]
        if self.uf_var.get() != "Todas":
            sectors = sectors[sectors["uf"] == self.uf_var.get()]
        med = sectors.groupby("regiao")[columns].median()
        if med.empty:
            canvas.create_text(width/2, height/2, text="Não há dados setoriais para este recorte.")
            return
        colors = ["#63a375", "#5377a8", "#d49342", "#8b6ca8"]
        regions = list(med.index)
        chart_top, chart_bottom = 35, height-65
        group_width = (width-120)/len(regions)
        bar_width = min(34, group_width/(len(columns)+1))
        for tick in range(0, 101, 20):
            yy = chart_bottom-tick/100*(chart_bottom-chart_top)
            canvas.create_line(65, yy, width-25, yy, fill="#e4e9ef")
            canvas.create_text(55, yy, text=f"{tick}%", anchor="e", fill="#637083")
        for i, reg in enumerate(regions):
            center = 80+(i+.5)*group_width
            canvas.create_text(center, chart_bottom+22, text=reg, fill="#344054")
            for j, col in enumerate(columns):
                val = float(med.loc[reg, col])
                x0 = center-(len(columns)*bar_width)/2+j*bar_width
                y0 = chart_bottom-val*(chart_bottom-chart_top)
                canvas.create_rectangle(x0, y0, x0+bar_width-4, chart_bottom,
                                        fill=colors[j], outline="")
        legend_y = 12
        legend_x = 70
        for j, label in enumerate(labels):
            xx = legend_x+j*180
            canvas.create_rectangle(xx, legend_y, xx+12, legend_y+12, fill=colors[j], outline="")
            canvas.create_text(xx+18, legend_y+6, text=label, anchor="w", fill="#344054")


if __name__ == "__main__":
    app = Dashboard()
    if app.winfo_exists():
        app.mainloop()
