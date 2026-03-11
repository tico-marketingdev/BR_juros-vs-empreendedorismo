import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine, ComposedChart, Area
} from "recharts";

// ─── SUPABASE CONFIG ────────────────────────────────────────────────────────
const SUPABASE_URL = "https://zvjhhdoychzwlzgbuwuh.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2amhoZG95Y2h6d2x6Z2J1d3VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxMDU5NTYsImV4cCI6MjA4ODY4MTk1Nn0.ej-R28Kzgo-ALmlma8wiAOx9PqvHCR6cr9FAZjT3jdI";

async function fetchSupabase(table, filters = "") {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${table}?select=*${filters}&order=data.asc`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
  );
  return res.json();
}

async function fetchCnpj() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cnpj_movimentacao?select=*&order=ano.asc`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
  );
  return res.json();
}

// ─── HELPERS ────────────────────────────────────────────────────────────────
const ANOS = ["2020", "2021", "2022", "2023", "2024", "2025"];

function parseAno(dataStr) {
  if (!dataStr) return null;
  const parts = dataStr.split("/");
  return parts.length === 3 ? parts[2] : null;
}

function parseMes(dataStr) {
  if (!dataStr) return null;
  const parts = dataStr.split("/");
  return parts.length === 3 ? `${parts[1]}/${parts[2]}` : dataStr;
}

const MESES_LABEL = {
  "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr",
  "05": "Mai", "06": "Jun", "07": "Jul", "08": "Ago",
  "09": "Set", "10": "Out", "11": "Nov", "12": "Dez"
};

function mesLabel(mesAno) {
  if (!mesAno) return "";
  const [m, a] = mesAno.split("/");
  return `${MESES_LABEL[m] || m}/${a?.slice(2)}`;
}

// ─── CUSTOM TOOLTIP ─────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#0f1117", border: "1px solid #2a2f3d",
      padding: "12px 16px", borderRadius: "4px", fontFamily: "'IBM Plex Mono', monospace"
    }}>
      <p style={{ color: "#6b7280", fontSize: 11, marginBottom: 8 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(2) + "%" : p.value}
        </p>
      ))}
    </div>
  );
};

const CnpjTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#0f1117", border: "1px solid #2a2f3d",
      padding: "12px 16px", borderRadius: "4px", fontFamily: "'IBM Plex Mono', monospace"
    }}>
      <p style={{ color: "#6b7280", fontSize: 11, marginBottom: 8 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>
          {p.name}: {Number(p.value).toLocaleString("pt-BR")}
        </p>
      ))}
    </div>
  );
};

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const [macro, setMacro] = useState([]);
  const [cnpj, setCnpj] = useState([]);
  const [loading, setLoading] = useState(true);
  const [anoSelecionado, setAnoSelecionado] = useState("todos");
  const [indicadores, setIndicadores] = useState({ selic: true, ipca: true });
  const [activeTab, setActiveTab] = useState("macro");
  const [lastUpdate, setLastUpdate] = useState(null);

  // ── Fetch data ──────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rawMacro, rawCnpj] = await Promise.all([
        fetchSupabase("indicadores_macro"),
        fetchCnpj()
      ]);
      setMacro(Array.isArray(rawMacro) ? rawMacro : []);
      setCnpj(Array.isArray(rawCnpj) ? rawCnpj : []);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Process macro data ──────────────────────────────────────────────────
  const selicData = macro.filter(d => d.indicador === "SELIC");
  const ipcaData = macro.filter(d => d.indicador === "IPCA");

  // Filter by year
  const filterByAno = (arr) =>
    anoSelecionado === "todos" ? arr : arr.filter(d => parseAno(d.data) === anoSelecionado);

  const selicFiltrada = filterByAno(selicData);
  const ipcaFiltrada = filterByAno(ipcaData);

  // Build combined chart data (monthly IPCA + Selic snapshot per month)
  const ipcaPorMes = {};
  ipcaFiltrada.forEach(d => {
    const m = parseMes(d.data);
    if (m) ipcaPorMes[m] = parseFloat(d.valor);
  });

  // For Selic: aggregate by month (last value of month)
  const selicPorMes = {};
  selicFiltrada.forEach(d => {
    const parts = d.data?.split("/");
    if (parts?.length === 3) {
      const key = `${parts[1]}/${parts[2]}`;
      selicPorMes[key] = parseFloat(d.valor);
    }
  });

  const allMeses = [...new Set([...Object.keys(ipcaPorMes), ...Object.keys(selicPorMes)])].sort();

  const chartData = allMeses.map(m => ({
    mes: mesLabel(m),
    SELIC: selicPorMes[m] ?? null,
    IPCA: ipcaPorMes[m] ?? null,
  }));

  // ── KPIs ────────────────────────────────────────────────────────────────
  const ultimaSelic = selicData.length ? parseFloat(selicData[selicData.length - 1].valor) : null;
  const ultimoIpca = ipcaData.length ? parseFloat(ipcaData[ipcaData.length - 1].valor) : null;
  const juroReal = ultimaSelic && ultimoIpca ? (ultimaSelic - ultimoIpca).toFixed(2) : null;

  // ── CNPJ chart data ─────────────────────────────────────────────────────
  const cnpjFiltrado = anoSelecionado === "todos"
    ? cnpj
    : cnpj.filter(d => String(d.ano) === anoSelecionado);

  const cnpjChart = cnpjFiltrado.map(d => ({
    ano: String(d.ano),
    Aberturas: d.aberturas,
    Encerramentos: d.encerramentos,
    Saldo: d.aberturas - d.encerramentos,
  }));

  // ── Styles ───────────────────────────────────────────────────────────────
  const S = {
    root: {
      minHeight: "100vh",
      background: "#080a0e",
      color: "#e2e4eb",
      fontFamily: "'IBM Plex Sans', sans-serif",
      padding: "0 0 80px",
    },
    header: {
      borderBottom: "1px solid #1a1f2e",
      padding: "32px 40px 24px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-end",
      flexWrap: "wrap",
      gap: 16,
    },
    logoArea: {},
    eyebrow: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 10,
      letterSpacing: "0.2em",
      textTransform: "uppercase",
      color: "#4b5563",
      marginBottom: 8,
      display: "flex", alignItems: "center", gap: 8,
    },
    flagDot: {
      display: "inline-block", width: 6, height: 6,
      borderRadius: "50%", background: "#22c55e",
      boxShadow: "0 0 6px #22c55e",
    },
    h1: {
      fontFamily: "'Playfair Display', serif",
      fontSize: "clamp(24px, 4vw, 38px)",
      fontWeight: 900,
      letterSpacing: "-0.02em",
      lineHeight: 1.1,
      margin: 0,
    },
    h1Accent: { color: "#f59e0b" },
    headerRight: {
      display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8,
    },
    refreshBtn: {
      background: "transparent",
      border: "1px solid #2a2f3d",
      color: "#6b7280",
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 11,
      padding: "6px 14px",
      borderRadius: 3,
      cursor: "pointer",
      transition: "all 0.2s",
    },
    lastUpdate: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 10,
      color: "#374151",
    },
    body: { padding: "32px 40px" },

    // KPIs
    kpiGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
      gap: 16,
      marginBottom: 32,
    },
    kpi: (accent) => ({
      background: "#0d1017",
      border: `1px solid #1a1f2e`,
      borderTop: `2px solid ${accent}`,
      padding: "20px 24px",
      position: "relative",
      overflow: "hidden",
    }),
    kpiLabel: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 10,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: "#4b5563",
      marginBottom: 10,
    },
    kpiValue: (color) => ({
      fontFamily: "'Playfair Display', serif",
      fontSize: 36,
      fontWeight: 700,
      color,
      lineHeight: 1,
      marginBottom: 6,
    }),
    kpiSub: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 10,
      color: "#374151",
    },

    // Filters
    filterBar: {
      display: "flex",
      gap: 12,
      marginBottom: 28,
      flexWrap: "wrap",
      alignItems: "center",
    },
    filterLabel: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 10,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      color: "#4b5563",
      marginRight: 4,
    },
    filterBtn: (active, color = "#f59e0b") => ({
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 11,
      padding: "5px 14px",
      borderRadius: 2,
      border: `1px solid ${active ? color : "#1e2330"}`,
      background: active ? `${color}18` : "transparent",
      color: active ? color : "#6b7280",
      cursor: "pointer",
      transition: "all 0.15s",
    }),

    // Tabs
    tabs: {
      display: "flex",
      gap: 0,
      marginBottom: 28,
      borderBottom: "1px solid #1a1f2e",
    },
    tab: (active) => ({
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 12,
      padding: "10px 24px",
      cursor: "pointer",
      border: "none",
      background: "transparent",
      color: active ? "#e2e4eb" : "#4b5563",
      borderBottom: active ? "2px solid #f59e0b" : "2px solid transparent",
      marginBottom: -1,
      transition: "all 0.15s",
      letterSpacing: "0.05em",
    }),

    // Chart card
    card: {
      background: "#0d1017",
      border: "1px solid #1a1f2e",
      padding: "28px 24px",
      marginBottom: 20,
    },
    cardTitle: {
      fontFamily: "'Playfair Display', serif",
      fontSize: 18,
      fontWeight: 700,
      marginBottom: 4,
    },
    cardSub: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 11,
      color: "#4b5563",
      marginBottom: 24,
    },

    // Toggle indicators
    toggleRow: {
      display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap",
    },
    toggle: (active, color) => ({
      display: "flex", alignItems: "center", gap: 8,
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 11,
      color: active ? color : "#374151",
      cursor: "pointer",
      padding: "4px 12px",
      border: `1px solid ${active ? color + "40" : "#1a1f2e"}`,
      borderRadius: 2,
      background: active ? color + "10" : "transparent",
      transition: "all 0.15s",
      userSelect: "none",
    }),
    toggleDot: (color) => ({
      width: 8, height: 8, borderRadius: "50%", background: color,
    }),

    // Loading
    loading: {
      display: "flex", alignItems: "center", justifyContent: "center",
      height: 300,
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 12,
      color: "#374151",
      letterSpacing: "0.1em",
    },

    // Info row
    infoRow: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
      gap: 16,
      marginTop: 20,
    },
    infoCard: (accent) => ({
      background: "#0d1017",
      border: "1px solid #1a1f2e",
      borderLeft: `3px solid ${accent}`,
      padding: "16px 20px",
    }),
    infoTitle: {
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 10,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: "#4b5563",
      marginBottom: 8,
    },
    infoText: {
      fontSize: 13,
      color: "#9ca3af",
      lineHeight: 1.7,
    },
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div style={S.root}>
      {/* Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=IBM+Plex+Mono:wght@300;400;600&family=IBM+Plex+Sans:wght@300;400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080a0e; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #080a0e; }
        ::-webkit-scrollbar-thumb { background: #1a1f2e; border-radius: 3px; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.5s ease both; }
        .fade-up-1 { animation-delay: 0.05s; }
        .fade-up-2 { animation-delay: 0.1s; }
        .fade-up-3 { animation-delay: 0.15s; }
        .fade-up-4 { animation-delay: 0.2s; }
        .refresh-btn:hover { border-color: #f59e0b !important; color: #f59e0b !important; }
      `}</style>

      {/* HEADER */}
      <header style={S.header} className="fade-up">
        <div style={S.logoArea}>
          <div style={S.eyebrow}>
            <span style={S.flagDot}/>
            Banco Central do Brasil · IBGE · Receita Federal
          </div>
          <h1 style={S.h1}>
            Juros & CNPJs <span style={S.h1Accent}>Brasil</span>
          </h1>
          <p style={{ fontSize: 13, color: "#4b5563", marginTop: 8, fontFamily: "'IBM Plex Sans', sans-serif" }}>
            Correlação entre taxa Selic, inflação e movimentação de empresas · 2020–2025
          </p>
        </div>
        <div style={S.headerRight}>
          <button
            className="refresh-btn"
            style={S.refreshBtn}
            onClick={loadData}
          >
            ↻ Atualizar dados
          </button>
          {lastUpdate && (
            <span style={S.lastUpdate}>Última atualização: {lastUpdate}</span>
          )}
        </div>
      </header>

      <div style={S.body}>

        {/* KPIs */}
        <div style={S.kpiGrid} className="fade-up fade-up-1">
          <div style={S.kpi("#f59e0b")}>
            <div style={S.kpiLabel}>Selic Atual</div>
            <div style={S.kpiValue("#f59e0b")}>
              {ultimaSelic !== null ? `${ultimaSelic.toFixed(2)}%` : "—"}
            </div>
            <div style={S.kpiSub}>ao ano · meta COPOM</div>
          </div>
          <div style={S.kpi("#ef4444")}>
            <div style={S.kpiLabel}>IPCA Último Registro</div>
            <div style={S.kpiValue("#ef4444")}>
              {ultimoIpca !== null ? `${ultimoIpca.toFixed(2)}%` : "—"}
            </div>
            <div style={S.kpiSub}>variação mensal · IBGE</div>
          </div>
          <div style={S.kpi("#10b981")}>
            <div style={S.kpiLabel}>Juro Real (aprox.)</div>
            <div style={S.kpiValue("#10b981")}>
              {juroReal !== null ? `${juroReal}%` : "—"}
            </div>
            <div style={S.kpiSub}>Selic − IPCA mensal</div>
          </div>
          <div style={S.kpi("#22d3ee")}>
            <div style={S.kpiLabel}>Empresas Abertas (2025)</div>
            <div style={S.kpiValue("#22d3ee")}>
              {cnpj.find(d => d.ano === 2025)
                ? (cnpj.find(d => d.ano === 2025).aberturas / 1_000_000).toFixed(1) + "M"
                : "—"}
            </div>
            <div style={S.kpiSub}>CNPJs abertos · Receita Federal</div>
          </div>
        </div>

        {/* FILTERS */}
        <div style={S.filterBar} className="fade-up fade-up-2">
          <span style={S.filterLabel}>Ano:</span>
          {["todos", ...ANOS].map(ano => (
            <button
              key={ano}
              style={S.filterBtn(anoSelecionado === ano)}
              onClick={() => setAnoSelecionado(ano)}
            >
              {ano === "todos" ? "Todos" : ano}
            </button>
          ))}
        </div>

        {/* TABS */}
        <div style={S.tabs} className="fade-up fade-up-2">
          {[
            { id: "macro", label: "📈 Selic & IPCA" },
            { id: "cnpj",  label: "🏢 CNPJs" },
            { id: "cross", label: "🔗 Correlação" },
          ].map(t => (
            <button key={t.id} style={S.tab(activeTab === t.id)} onClick={() => setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={S.loading}>⟳ &nbsp;Carregando dados do banco...</div>
        ) : (

          <>
            {/* ── TAB: MACRO ── */}
            {activeTab === "macro" && (
              <div className="fade-up fade-up-3">
                <div style={S.card}>
                  <div style={S.cardTitle}>Taxa Selic & IPCA Mensal</div>
                  <div style={S.cardSub}>
                    {anoSelecionado === "todos" ? "2020–2025 · todos os períodos" : `Ano: ${anoSelecionado}`}
                    {" · "}fonte: BCB e IBGE via Supabase
                  </div>

                  {/* Toggle indicators */}
                  <div style={S.toggleRow}>
                    {[
                      { key: "selic", label: "Taxa Selic", color: "#f59e0b" },
                      { key: "ipca",  label: "IPCA",       color: "#ef4444" },
                    ].map(ind => (
                      <div
                        key={ind.key}
                        style={S.toggle(indicadores[ind.key], ind.color)}
                        onClick={() => setIndicadores(prev => ({ ...prev, [ind.key]: !prev[ind.key] }))}
                      >
                        <span style={S.toggleDot(ind.color)}/>
                        {ind.label}
                      </div>
                    ))}
                  </div>

                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1a1f2e" />
                      <XAxis
                        dataKey="mes"
                        tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false}
                        axisLine={{ stroke: "#1a1f2e" }}
                        interval={anoSelecionado === "todos" ? 5 : 0}
                      />
                      <YAxis
                        tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={v => `${v}%`}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <ReferenceLine y={0} stroke="#2a2f3d" />
                      {indicadores.selic && (
                        <Line
                          type="monotone" dataKey="SELIC" name="Taxa Selic"
                          stroke="#f59e0b" strokeWidth={2}
                          dot={false} activeDot={{ r: 4, fill: "#f59e0b" }}
                          connectNulls
                        />
                      )}
                      {indicadores.ipca && (
                        <Line
                          type="monotone" dataKey="IPCA" name="IPCA"
                          stroke="#ef4444" strokeWidth={2}
                          dot={{ r: 3, fill: "#ef4444", strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: "#ef4444" }}
                          connectNulls
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Info cards */}
                <div style={S.infoRow}>
                  <div style={S.infoCard("#f59e0b")}>
                    <div style={S.infoTitle}>Taxa Selic</div>
                    <div style={S.infoText}>
                      Taxa básica de juros definida pelo COPOM a cada 45 dias. Atingiu o mínimo histórico de 2% a.a. durante a pandemia (2020) e o máximo recente de 15% a.a. em 2025.
                    </div>
                  </div>
                  <div style={S.infoCard("#ef4444")}>
                    <div style={S.infoTitle}>IPCA</div>
                    <div style={S.infoText}>
                      Índice oficial de inflação do Brasil, medido pelo IBGE. Disparou para 10,06% em 2021 — maior patamar desde 2015 — pressionando o BC a elevar os juros agressivamente.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── TAB: CNPJs ── */}
            {activeTab === "cnpj" && (
              <div className="fade-up fade-up-3">
                <div style={S.card}>
                  <div style={S.cardTitle}>Abertura & Encerramento de CNPJs</div>
                  <div style={S.cardSub}>
                    {anoSelecionado === "todos" ? "2020–2025 · todos os anos" : `Ano: ${anoSelecionado}`}
                    {" · "}fonte: Receita Federal
                  </div>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={cnpjChart} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1a1f2e" vertical={false} />
                      <XAxis
                        dataKey="ano"
                        tick={{ fill: "#4b5563", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false}
                        axisLine={{ stroke: "#1a1f2e" }}
                      />
                      <YAxis
                        tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={v => `${(v / 1_000_000).toFixed(1)}M`}
                      />
                      <Tooltip content={<CnpjTooltip />} />
                      <Legend
                        wrapperStyle={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontSize: 11, color: "#6b7280", paddingTop: 16
                        }}
                      />
                      <Bar dataKey="Aberturas" fill="#22d3ee" radius={[2, 2, 0, 0]} opacity={0.85} />
                      <Bar dataKey="Encerramentos" fill="#ef4444" radius={[2, 2, 0, 0]} opacity={0.85} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Saldo table */}
                <div style={S.card}>
                  <div style={S.cardTitle}>Saldo Líquido de CNPJs</div>
                  <div style={S.cardSub}>Aberturas menos encerramentos por ano</div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr>
                          {["Ano", "Aberturas", "Encerramentos", "Saldo"].map(h => (
                            <th key={h} style={{
                              fontFamily: "'IBM Plex Mono', monospace",
                              fontSize: 10, letterSpacing: "0.1em",
                              textTransform: "uppercase", color: "#4b5563",
                              textAlign: "left", padding: "8px 16px",
                              borderBottom: "1px solid #1a1f2e"
                            }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cnpjChart.map(row => (
                          <tr key={row.ano} style={{ borderBottom: "1px solid #0f1117" }}>
                            <td style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, padding: "12px 16px", color: "#e2e4eb", fontWeight: 600 }}>{row.ano}</td>
                            <td style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, padding: "12px 16px", color: "#22d3ee" }}>{row.Aberturas?.toLocaleString("pt-BR")}</td>
                            <td style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, padding: "12px 16px", color: "#ef4444" }}>{row.Encerramentos?.toLocaleString("pt-BR")}</td>
                            <td style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, padding: "12px 16px", color: row.Saldo >= 0 ? "#10b981" : "#ef4444", fontWeight: 700 }}>
                              {row.Saldo >= 0 ? "+" : ""}{row.Saldo?.toLocaleString("pt-BR")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ── TAB: CORRELAÇÃO ── */}
            {activeTab === "cross" && (
              <div className="fade-up fade-up-3">
                <div style={S.card}>
                  <div style={S.cardTitle}>Correlação: Selic vs. Saldo de CNPJs</div>
                  <div style={S.cardSub}>
                    Quanto a taxa de juros impacta a sobrevivência das empresas · dados anuais
                  </div>
                  <ResponsiveContainer width="100%" height={340}>
                    <ComposedChart
                      data={cnpj.map(c => {
                        const selicAno = selicData.filter(d => parseAno(d.data) === String(c.ano));
                        const selicMedia = selicAno.length
                          ? selicAno.reduce((s, d) => s + parseFloat(d.valor), 0) / selicAno.length
                          : null;
                        return {
                          ano: String(c.ano),
                          "Selic Média": selicMedia ? parseFloat(selicMedia.toFixed(2)) : null,
                          "Saldo CNPJs (mil)": Math.round((c.aberturas - c.encerramentos) / 1000),
                        };
                      })}
                      margin={{ top: 8, right: 24, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1a1f2e" />
                      <XAxis
                        dataKey="ano"
                        tick={{ fill: "#4b5563", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false} axisLine={{ stroke: "#1a1f2e" }}
                      />
                      <YAxis
                        yAxisId="left"
                        tick={{ fill: "#f59e0b", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false} axisLine={false}
                        tickFormatter={v => `${v}%`}
                      />
                      <YAxis
                        yAxisId="right" orientation="right"
                        tick={{ fill: "#22d3ee", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
                        tickLine={false} axisLine={false}
                        tickFormatter={v => `${v}k`}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#6b7280", paddingTop: 16 }} />
                      <Bar yAxisId="right" dataKey="Saldo CNPJs (mil)" fill="#22d3ee" opacity={0.6} radius={[2, 2, 0, 0]} />
                      <Line yAxisId="left" type="monotone" dataKey="Selic Média" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4, fill: "#f59e0b" }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                <div style={S.infoRow}>
                  <div style={S.infoCard("#f59e0b")}>
                    <div style={S.infoTitle}>Hipótese central</div>
                    <div style={S.infoText}>
                      Juros altos encarecem crédito, comprimem margens e aumentam inadimplência — fatores que historicamente correlacionam com maior encerramento de CNPJs, especialmente micro e pequenas empresas.
                    </div>
                  </div>
                  <div style={S.infoCard("#22d3ee")}>
                    <div style={S.infoTitle}>Próximo passo do projeto</div>
                    <div style={S.infoText}>
                      Incorporar dados reais da Receita Federal (dump mensal) e segmentar por porte, setor e UF para análise mais granular da correlação.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}