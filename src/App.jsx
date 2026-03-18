import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, ComposedChart, Legend
} from "recharts";

// ─── CONFIGURAÇÃO SUPABASE ───────────────────────────────────────────────────
const SUPABASE_URL = "https://zvjhhdoychzwlzgbuwuh.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2amhoZG95Y2h6d2x6Z2J1d3VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxMDU5NTYsImV4cCI6MjA4ODY4MTk1Nn0.ej-R28Kzgo-ALmlma8wiAOx9PqvHCR6cr9FAZjT3jdI";

// ─── PALETA DE CORES (baseada no MIV) ────────────────────────────────────────
const CORES = {
  // Marca
  verdeMenta:   "#43E0C6",   // acento principal
  verdeMedio:   "#00806A",   // elementos secundários
  verdeEscuro:  "#003D2F",   // textos de destaque, header
  // Interface
  fundo:        "#FFFFFF",   // background geral
  superficie:   "#F7FAF9",   // cards e painéis
  borda:        "#E2EDEA",   // bordas suaves
  // Textos
  textoPrincipal: "#1A2E28", // texto corrido
  textoSecundario:"#5A7A72", // labels e subtítulos
  textoMuted:   "#9DB8B2",   // placeholders, info discreta
  // Indicadores de dados
  selic:        "#00806A",   // verde médio para Selic
  ipca:         "#E05C43",   // laranja/vermelho para inflação
  positivo:     "#43E0C6",   // verde menta para positivo
  negativo:     "#E05C43",   // vermelho para negativo
  cnpj:         "#003D2F",   // verde escuro para CNPJs
};

// ─── TIPOGRAFIA ──────────────────────────────────────────────────────────────
const FONT = {
  titulo:   "'Sora', sans-serif",
  corpo:    "'Sora', sans-serif",
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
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
  "01": "Jan","02": "Fev","03": "Mar","04": "Abr",
  "05": "Mai","06": "Jun","07": "Jul","08": "Ago",
  "09": "Set","10": "Out","11": "Nov","12": "Dez"
};

function mesLabel(mesAno) {
  if (!mesAno) return "";
  const [m, a] = mesAno.split("/");
  return `${MESES_LABEL[m] || m}/${a?.slice(2)}`;
}

// ─── FETCH SUPABASE ──────────────────────────────────────────────────────────
async function fetchTabela(tabela, order = "data.asc") {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${tabela}?select=*&order=${order}`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
  );
  return res.json();
}

// ─── TOOLTIPS CUSTOMIZADOS ───────────────────────────────────────────────────
const TooltipMacro = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: `1px solid ${CORES.borda}`,
      borderRadius: 8, padding: "12px 16px",
      fontFamily: FONT.corpo, boxShadow: "0 4px 16px rgba(0,62,47,0.08)"
    }}>
      <p style={{ color: CORES.textoSecundario, fontSize: 11, marginBottom: 8, fontWeight: 600 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 700, marginBottom: 2 }}>
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(2) + "%" : p.value}
        </p>
      ))}
    </div>
  );
};

const TooltipCnpj = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: `1px solid ${CORES.borda}`,
      borderRadius: 8, padding: "12px 16px",
      fontFamily: FONT.corpo, boxShadow: "0 4px 16px rgba(0,62,47,0.08)"
    }}>
      <p style={{ color: CORES.textoSecundario, fontSize: 11, marginBottom: 8, fontWeight: 600 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 700, marginBottom: 2 }}>
          {p.name}: {Number(p.value).toLocaleString("pt-BR")}
        </p>
      ))}
    </div>
  );
};

// ─── COMPONENTE: KPI CARD ─────────────────────────────────────────────────────
function KpiCard({ label, value, sub, accentColor, icon }) {
  return (
    <div style={{
      background: CORES.fundo,
      border: `1px solid ${CORES.borda}`,
      borderRadius: 12,
      padding: "20px 24px",
      borderTop: `3px solid ${accentColor}`,
      boxShadow: "0 2px 8px rgba(0,62,47,0.05)",
      flex: 1,
      minWidth: 160,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <p style={{
          fontFamily: FONT.corpo, fontSize: 11, fontWeight: 600,
          letterSpacing: "0.08em", textTransform: "uppercase",
          color: CORES.textoSecundario, marginBottom: 10
        }}>{label}</p>
        <span style={{ fontSize: 18 }}>{icon}</span>
      </div>
      <p style={{
        fontFamily: FONT.titulo, fontSize: 32, fontWeight: 800,
        color: accentColor, lineHeight: 1, marginBottom: 6
      }}>{value}</p>
      <p style={{
        fontFamily: FONT.corpo, fontSize: 11,
        color: CORES.textoMuted
      }}>{sub}</p>
    </div>
  );
}

// ─── COMPONENTE: BOTÃO DE FILTRO ─────────────────────────────────────────────
function FiltroBtn({ label, ativo, onClick }) {
  return (
    <button onClick={onClick} style={{
      fontFamily: FONT.corpo, fontSize: 12, fontWeight: ativo ? 700 : 400,
      padding: "6px 16px", borderRadius: 20,
      border: `1.5px solid ${ativo ? CORES.verdeMenta : CORES.borda}`,
      background: ativo ? CORES.verdeMenta : CORES.fundo,
      color: ativo ? CORES.verdeEscuro : CORES.textoSecundario,
      cursor: "pointer", transition: "all 0.15s",
    }}>{label}</button>
  );
}

// ─── COMPONENTE: ABA ─────────────────────────────────────────────────────────
function Aba({ label, ativo, onClick }) {
  return (
    <button onClick={onClick} style={{
      fontFamily: FONT.corpo, fontSize: 13, fontWeight: ativo ? 700 : 400,
      padding: "12px 24px", cursor: "pointer",
      border: "none", background: "transparent",
      color: ativo ? CORES.verdeEscuro : CORES.textoSecundario,
      borderBottom: ativo ? `2.5px solid ${CORES.verdeMenta}` : "2.5px solid transparent",
      transition: "all 0.15s",
    }}>{label}</button>
  );
}

// ─── COMPONENTE: CARD ─────────────────────────────────────────────────────────
function Card({ children, style = {} }) {
  return (
    <div style={{
      background: CORES.fundo,
      border: `1px solid ${CORES.borda}`,
      borderRadius: 12,
      padding: "28px 24px",
      boxShadow: "0 2px 8px rgba(0,62,47,0.05)",
      marginBottom: 20,
      ...style
    }}>
      {children}
    </div>
  );
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
export default function Dashboard() {
  const [macro, setMacro] = useState([]);
  const [cnpj, setCnpj] = useState([]);
  const [loading, setLoading] = useState(true);
  const [anoSelecionado, setAnoSelecionado] = useState("todos");
  const [activeTab, setActiveTab] = useState("macro");
  const [mostrarSelic, setMostrarSelic] = useState(true);
  const [mostrarIpca, setMostrarIpca] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  // ── Busca dados ─────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rawMacro, rawCnpj] = await Promise.all([
        fetchTabela("indicadores_macro"),
        fetchTabela("cnpj_movimentacao", "ano.asc"),
      ]);
      setMacro(Array.isArray(rawMacro) ? rawMacro : []);
      setCnpj(Array.isArray(rawCnpj) ? rawCnpj : []);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Processamento ────────────────────────────────────────────────────────
  const selicData = macro.filter(d => d.indicador === "SELIC");
  const ipcaData  = macro.filter(d => d.indicador === "IPCA");

  const filtrarAno = arr =>
    anoSelecionado === "todos" ? arr : arr.filter(d => parseAno(d.data) === anoSelecionado);

  const selicFilt = filtrarAno(selicData);
  const ipcaFilt  = filtrarAno(ipcaData);

  // Agrupa Selic por mês (último valor)
  const selicPorMes = {};
  selicFilt.forEach(d => {
    const parts = d.data?.split("/");
    if (parts?.length === 3) selicPorMes[`${parts[1]}/${parts[2]}`] = parseFloat(d.valor);
  });

  // IPCA por mês
  const ipcaPorMes = {};
  ipcaFilt.forEach(d => {
    const m = parseMes(d.data);
    if (m) ipcaPorMes[m] = parseFloat(d.valor);
  });

  const allMeses = [...new Set([...Object.keys(selicPorMes), ...Object.keys(ipcaPorMes)])].sort();

  const dadosGrafico = allMeses.map(m => ({
    mes: mesLabel(m),
    Selic: selicPorMes[m] ?? null,
    IPCA:  ipcaPorMes[m]  ?? null,
  }));

  // KPIs
  const ultimaSelic = selicData.length ? parseFloat(selicData[selicData.length - 1].valor) : null;
  const ultimoIpca  = ipcaData.length  ? parseFloat(ipcaData[ipcaData.length - 1].valor)   : null;
  const juroReal    = ultimaSelic && ultimoIpca ? (ultimaSelic - ultimoIpca).toFixed(2) : null;

  // CNPJs filtrados
  const cnpjFilt = anoSelecionado === "todos"
    ? cnpj : cnpj.filter(d => String(d.ano) === anoSelecionado);

  const dadosCnpj = cnpjFilt.map(d => ({
    ano: String(d.ano),
    Aberturas:    d.aberturas,
    Encerramentos: d.encerramentos,
    Saldo: d.aberturas - d.encerramentos,
  }));

  // Dados correlação
  const dadosCorrelacao = cnpj.map(c => {
    const selicAno = selicData.filter(d => parseAno(d.data) === String(c.ano));
    const selicMedia = selicAno.length
      ? selicAno.reduce((s, d) => s + parseFloat(d.valor), 0) / selicAno.length : null;
    return {
      ano: String(c.ano),
      "Selic Média (%)": selicMedia ? parseFloat(selicMedia.toFixed(2)) : null,
      "Saldo CNPJs (mil)": Math.round((c.aberturas - c.encerramentos) / 1000),
    };
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ background: CORES.superficie, minHeight: "100vh", fontFamily: FONT.corpo }}>

      {/* Google Fonts — Sora */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${CORES.superficie}; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: ${CORES.superficie}; }
        ::-webkit-scrollbar-thumb { background: ${CORES.borda}; border-radius: 4px; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade { animation: fadeUp 0.4s ease both; }
        .fade-1 { animation-delay: 0.05s; }
        .fade-2 { animation-delay: 0.1s; }
        .fade-3 { animation-delay: 0.15s; }
        button:hover { opacity: 0.85; }
      `}</style>

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="fade" style={{
        background: CORES.verdeEscuro,
        padding: "28px 40px",
        display: "flex", justifyContent: "space-between",
        alignItems: "center", flexWrap: "wrap", gap: 16,
      }}>
        <div>
          {/* Eyebrow */}
          <p style={{
            fontFamily: FONT.corpo, fontSize: 10, fontWeight: 600,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: CORES.verdeMenta, marginBottom: 8,
            display: "flex", alignItems: "center", gap: 8
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: "50%",
              background: CORES.verdeMenta,
              boxShadow: `0 0 8px ${CORES.verdeMenta}`, display: "inline-block"
            }}/>
            Banco Central do Brasil · IBGE · Receita Federal
          </p>
          {/* Título */}
          <h1 style={{
            fontFamily: FONT.titulo, fontSize: "clamp(22px, 3.5vw, 34px)",
            fontWeight: 800, color: "#FFFFFF", lineHeight: 1.15,
          }}>
            Juros vs. Empreendedorismo{" "}
            <span style={{ color: CORES.verdeMenta }}>Brasil</span>
          </h1>
          <p style={{
            fontFamily: FONT.corpo, fontSize: 13, fontWeight: 300,
            color: "rgba(255,255,255,0.55)", marginTop: 8,
          }}>
            Correlação entre taxa Selic, inflação e abertura de empresas · 2020–2025
          </p>
        </div>

        {/* Botão atualizar + timestamp */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          <button onClick={loadData} style={{
            fontFamily: FONT.corpo, fontSize: 12, fontWeight: 600,
            padding: "8px 20px", borderRadius: 20,
            border: `1.5px solid ${CORES.verdeMenta}`,
            background: "transparent", color: CORES.verdeMenta,
            cursor: "pointer", letterSpacing: "0.05em",
          }}>↻ Atualizar</button>
          {lastUpdate && (
            <span style={{
              fontFamily: FONT.corpo, fontSize: 10,
              color: "rgba(255,255,255,0.3)"
            }}>Atualizado às {lastUpdate}</span>
          )}
        </div>
      </header>

      {/* ── CORPO ──────────────────────────────────────────────────────────── */}
      <main style={{ padding: "32px 40px", maxWidth: 1200, margin: "0 auto" }}>

        {/* KPIs */}
        <div className="fade fade-1" style={{
          display: "flex", gap: 16, marginBottom: 28, flexWrap: "wrap"
        }}>
          <KpiCard
            label="Selic Atual"
            value={ultimaSelic !== null ? `${ultimaSelic.toFixed(2)}%` : "—"}
            sub="Meta COPOM · ao ano"
            accentColor={CORES.selic}
            icon="📈"
          />
          <KpiCard
            label="IPCA Último"
            value={ultimoIpca !== null ? `${ultimoIpca.toFixed(2)}%` : "—"}
            sub="Variação mensal · IBGE"
            accentColor={CORES.ipca}
            icon="🏷️"
          />
          <KpiCard
            label="Juro Real"
            value={juroReal !== null ? `${juroReal}%` : "—"}
            sub="Selic − IPCA mensal"
            accentColor={parseFloat(juroReal) >= 0 ? CORES.positivo : CORES.negativo}
            icon="💡"
          />
          <KpiCard
            label="CNPJs Abertos (2025)"
            value={cnpj.find(d => d.ano === 2025)
              ? `${(cnpj.find(d => d.ano === 2025).aberturas / 1_000_000).toFixed(1)}M`
              : "—"}
            sub="Receita Federal · estimativa"
            accentColor={CORES.cnpj}
            icon="🏢"
          />
        </div>

        {/* FILTROS */}
        <div className="fade fade-2" style={{
          display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap", alignItems: "center"
        }}>
          <span style={{
            fontFamily: FONT.corpo, fontSize: 11, fontWeight: 600,
            letterSpacing: "0.1em", textTransform: "uppercase",
            color: CORES.textoSecundario, marginRight: 4
          }}>Filtrar por ano:</span>
          {["todos", ...ANOS].map(ano => (
            <FiltroBtn
              key={ano}
              label={ano === "todos" ? "Todos" : ano}
              ativo={anoSelecionado === ano}
              onClick={() => setAnoSelecionado(ano)}
            />
          ))}
        </div>

        {/* ABAS */}
        <div className="fade fade-2" style={{
          display: "flex", borderBottom: `2px solid ${CORES.borda}`,
          marginBottom: 28, background: CORES.fundo,
          borderRadius: "12px 12px 0 0", padding: "0 8px",
          boxShadow: "0 2px 8px rgba(0,62,47,0.05)"
        }}>
          <Aba label="📈 Selic & IPCA"    ativo={activeTab === "macro"} onClick={() => setActiveTab("macro")} />
          <Aba label="🏢 CNPJs"           ativo={activeTab === "cnpj"}  onClick={() => setActiveTab("cnpj")} />
          <Aba label="🔗 Correlação"      ativo={activeTab === "cross"} onClick={() => setActiveTab("cross")} />
        </div>

        {/* CONTEÚDO */}
        {loading ? (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            height: 300, fontFamily: FONT.corpo, fontSize: 13,
            color: CORES.textoSecundario, gap: 10,
          }}>
            <span style={{
              width: 16, height: 16, borderRadius: "50%",
              border: `2px solid ${CORES.verdeMenta}`,
              borderTopColor: "transparent",
              display: "inline-block",
              animation: "spin 0.8s linear infinite"
            }}/>
            Carregando dados...
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (

          <div className="fade fade-3">

            {/* ── ABA: MACRO ── */}
            {activeTab === "macro" && (
              <>
                <Card>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
                    <div>
                      <h2 style={{ fontFamily: FONT.titulo, fontSize: 18, fontWeight: 700, color: CORES.verdeEscuro, marginBottom: 4 }}>
                        Taxa Selic & IPCA Mensal
                      </h2>
                      <p style={{ fontFamily: FONT.corpo, fontSize: 12, color: CORES.textoSecundario }}>
                        {anoSelecionado === "todos" ? "2020–2025 · todos os períodos" : `Ano selecionado: ${anoSelecionado}`}
                        {" · "}Fontes: BCB e IBGE
                      </p>
                    </div>
                    {/* Toggles */}
                    <div style={{ display: "flex", gap: 10 }}>
                      {[
                        { label: "Selic", cor: CORES.selic, ativo: mostrarSelic, toggle: () => setMostrarSelic(p => !p) },
                        { label: "IPCA",  cor: CORES.ipca,  ativo: mostrarIpca,  toggle: () => setMostrarIpca(p => !p) },
                      ].map(ind => (
                        <button key={ind.label} onClick={ind.toggle} style={{
                          display: "flex", alignItems: "center", gap: 6,
                          fontFamily: FONT.corpo, fontSize: 12, fontWeight: 600,
                          padding: "5px 14px", borderRadius: 20,
                          border: `1.5px solid ${ind.ativo ? ind.cor : CORES.borda}`,
                          background: ind.ativo ? ind.cor + "18" : CORES.fundo,
                          color: ind.ativo ? ind.cor : CORES.textoMuted,
                          cursor: "pointer", transition: "all 0.15s",
                        }}>
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: ind.cor }}/>
                          {ind.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dadosGrafico} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CORES.borda} />
                      <XAxis
                        dataKey="mes"
                        tick={{ fill: CORES.textoMuted, fontSize: 10, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={{ stroke: CORES.borda }}
                        interval={anoSelecionado === "todos" ? 5 : 0}
                      />
                      <YAxis
                        tick={{ fill: CORES.textoMuted, fontSize: 10, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={false}
                        tickFormatter={v => `${v}%`}
                      />
                      <Tooltip content={<TooltipMacro />} />
                      <ReferenceLine y={0} stroke={CORES.borda} />
                      {mostrarSelic && (
                        <Line type="monotone" dataKey="Selic" name="Selic"
                          stroke={CORES.selic} strokeWidth={2.5}
                          dot={false} activeDot={{ r: 5, fill: CORES.selic }} connectNulls />
                      )}
                      {mostrarIpca && (
                        <Line type="monotone" dataKey="IPCA" name="IPCA"
                          stroke={CORES.ipca} strokeWidth={2.5}
                          dot={{ r: 3, fill: CORES.ipca, strokeWidth: 0 }}
                          activeDot={{ r: 5 }} connectNulls />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </Card>

                {/* Info cards */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                  {[
                    {
                      cor: CORES.selic, titulo: "O que é a Selic?",
                      texto: "Taxa básica de juros definida pelo COPOM a cada 45 dias. Atingiu o mínimo histórico de 2% a.a. na pandemia e 15% a.a. em 2025, maior nível em 20 anos."
                    },
                    {
                      cor: CORES.ipca, titulo: "O que é o IPCA?",
                      texto: "Índice oficial de inflação do Brasil, medido mensalmente pelo IBGE. Disparou para 10,06% em 2021, forçando o Banco Central a elevar os juros agressivamente."
                    },
                  ].map(c => (
                    <div key={c.titulo} style={{
                      background: CORES.fundo, border: `1px solid ${CORES.borda}`,
                      borderRadius: 12, padding: "20px 24px",
                      borderLeft: `4px solid ${c.cor}`,
                      boxShadow: "0 2px 8px rgba(0,62,47,0.04)"
                    }}>
                      <p style={{ fontFamily: FONT.titulo, fontSize: 13, fontWeight: 700, color: CORES.verdeEscuro, marginBottom: 8 }}>{c.titulo}</p>
                      <p style={{ fontFamily: FONT.corpo, fontSize: 13, color: CORES.textoSecundario, lineHeight: 1.7 }}>{c.texto}</p>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* ── ABA: CNPJs ── */}
            {activeTab === "cnpj" && (
              <>
                <Card>
                  <h2 style={{ fontFamily: FONT.titulo, fontSize: 18, fontWeight: 700, color: CORES.verdeEscuro, marginBottom: 4 }}>
                    Abertura & Encerramento de CNPJs
                  </h2>
                  <p style={{ fontFamily: FONT.corpo, fontSize: 12, color: CORES.textoSecundario, marginBottom: 24 }}>
                    {anoSelecionado === "todos" ? "2020–2025" : `Ano: ${anoSelecionado}`} · Receita Federal
                  </p>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={dadosCnpj} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CORES.borda} vertical={false} />
                      <XAxis
                        dataKey="ano"
                        tick={{ fill: CORES.textoMuted, fontSize: 11, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={{ stroke: CORES.borda }}
                      />
                      <YAxis
                        tick={{ fill: CORES.textoMuted, fontSize: 10, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={false}
                        tickFormatter={v => `${(v / 1_000_000).toFixed(1)}M`}
                      />
                      <Tooltip content={<TooltipCnpj />} />
                      <Legend wrapperStyle={{ fontFamily: FONT.corpo, fontSize: 12, color: CORES.textoSecundario, paddingTop: 16 }} />
                      <Bar dataKey="Aberturas"     fill={CORES.verdeMenta} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Encerramentos" fill={CORES.ipca}       radius={[4, 4, 0, 0]} opacity={0.8} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                {/* Tabela saldo */}
                <Card>
                  <h2 style={{ fontFamily: FONT.titulo, fontSize: 18, fontWeight: 700, color: CORES.verdeEscuro, marginBottom: 4 }}>
                    Saldo Líquido por Ano
                  </h2>
                  <p style={{ fontFamily: FONT.corpo, fontSize: 12, color: CORES.textoSecundario, marginBottom: 20 }}>
                    Aberturas menos encerramentos
                  </p>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr style={{ borderBottom: `2px solid ${CORES.borda}` }}>
                          {["Ano", "Aberturas", "Encerramentos", "Saldo"].map(h => (
                            <th key={h} style={{
                              fontFamily: FONT.corpo, fontSize: 11, fontWeight: 700,
                              letterSpacing: "0.08em", textTransform: "uppercase",
                              color: CORES.textoSecundario, textAlign: "left",
                              padding: "8px 16px 12px"
                            }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {dadosCnpj.map((row, i) => (
                          <tr key={row.ano} style={{
                            borderBottom: `1px solid ${CORES.borda}`,
                            background: i % 2 === 0 ? CORES.fundo : CORES.superficie
                          }}>
                            <td style={{ fontFamily: FONT.corpo, fontSize: 14, fontWeight: 700, padding: "12px 16px", color: CORES.verdeEscuro }}>{row.ano}</td>
                            <td style={{ fontFamily: FONT.corpo, fontSize: 13, padding: "12px 16px", color: CORES.verdeMedio }}>{row.Aberturas?.toLocaleString("pt-BR")}</td>
                            <td style={{ fontFamily: FONT.corpo, fontSize: 13, padding: "12px 16px", color: CORES.ipca }}>{row.Encerramentos?.toLocaleString("pt-BR")}</td>
                            <td style={{ fontFamily: FONT.corpo, fontSize: 13, fontWeight: 800, padding: "12px 16px", color: row.Saldo >= 0 ? CORES.selic : CORES.ipca }}>
                              {row.Saldo >= 0 ? "+" : ""}{row.Saldo?.toLocaleString("pt-BR")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )}

            {/* ── ABA: CORRELAÇÃO ── */}
            {activeTab === "cross" && (
              <>
                <Card>
                  <h2 style={{ fontFamily: FONT.titulo, fontSize: 18, fontWeight: 700, color: CORES.verdeEscuro, marginBottom: 4 }}>
                    Selic Média vs. Saldo de CNPJs
                  </h2>
                  <p style={{ fontFamily: FONT.corpo, fontSize: 12, color: CORES.textoSecundario, marginBottom: 24 }}>
                    Como a taxa de juros se relaciona com a sobrevivência das empresas · dados anuais
                  </p>
                  <ResponsiveContainer width="100%" height={320}>
                    <ComposedChart data={dadosCorrelacao} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CORES.borda} />
                      <XAxis dataKey="ano"
                        tick={{ fill: CORES.textoMuted, fontSize: 11, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={{ stroke: CORES.borda }} />
                      <YAxis yAxisId="left"
                        tick={{ fill: CORES.selic, fontSize: 10, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                      <YAxis yAxisId="right" orientation="right"
                        tick={{ fill: CORES.verdeMenta, fontSize: 10, fontFamily: FONT.corpo }}
                        tickLine={false} axisLine={false} tickFormatter={v => `${v}k`} />
                      <Tooltip content={<TooltipMacro />} />
                      <Legend wrapperStyle={{ fontFamily: FONT.corpo, fontSize: 12, color: CORES.textoSecundario, paddingTop: 16 }} />
                      <Bar yAxisId="right" dataKey="Saldo CNPJs (mil)" fill={CORES.verdeMenta} opacity={0.6} radius={[4, 4, 0, 0]} />
                      <Line yAxisId="left" type="monotone" dataKey="Selic Média (%)"
                        stroke={CORES.selic} strokeWidth={2.5} dot={{ r: 5, fill: CORES.selic }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </Card>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                  {[
                    { cor: CORES.selic,     titulo: "Hipótese central", texto: "Juros altos encarecem o crédito, comprimem margens e aumentam inadimplência — fatores que historicamente se correlacionam com maior encerramento de CNPJs, especialmente micro e pequenas empresas." },
                    { cor: CORES.verdeMenta, titulo: "Próximo passo",   texto: "Incorporar dados reais da Receita Federal segmentados por porte, setor e UF para uma análise mais granular e representativa da correlação." },
                  ].map(c => (
                    <div key={c.titulo} style={{
                      background: CORES.fundo, border: `1px solid ${CORES.borda}`,
                      borderRadius: 12, padding: "20px 24px",
                      borderLeft: `4px solid ${c.cor}`,
                      boxShadow: "0 2px 8px rgba(0,62,47,0.04)"
                    }}>
                      <p style={{ fontFamily: FONT.titulo, fontSize: 13, fontWeight: 700, color: CORES.verdeEscuro, marginBottom: 8 }}>{c.titulo}</p>
                      <p style={{ fontFamily: FONT.corpo, fontSize: 13, color: CORES.textoSecundario, lineHeight: 1.7 }}>{c.texto}</p>
                    </div>
                  ))}
                </div>
              </>
            )}

          </div>
        )}
      </main>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer style={{
        background: CORES.verdeEscuro, padding: "24px 40px",
        display: "flex", justifyContent: "space-between",
        alignItems: "center", flexWrap: "wrap", gap: 12,
        marginTop: 40,
      }}>
        <p style={{ fontFamily: FONT.corpo, fontSize: 11, color: "rgba(255,255,255,0.4)", maxWidth: 500, lineHeight: 1.7 }}>
          Dados: Banco Central do Brasil (BCB/COPOM) · IBGE (IPCA) · Receita Federal (CNPJs) · Atualização automática via pipeline Python
        </p>
        <p style={{ fontFamily: FONT.titulo, fontSize: 12, fontWeight: 700, color: CORES.verdeMenta }}>
          br-juros-vs-empreendedorismo
        </p>
      </footer>

    </div>
  );
}
