"use client";
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type Driver = { driverId: string; givenName: string; familyName: string };
type DriverRow = { position?: string; points: string; Driver: Driver };
type TeamRow = { position?: string; points: string; Constructor: { name: string } };
type Race = { round: string; raceName: string; date: string };
type Result = { position: string; Driver: Driver; Time?: { time: string }; status?: string; Q1?: string; Q2?: string; Q3?: string };
type Weekend = { name: string | null; results: Result[]; qualifying: Result[] };
type Point = { round: number; total: number; finish: number | null };
type News = { title: string; link: string };

function useApi<T>(path: string | null) {
  const [state, set] = useState<{ path?: string; data?: T; error?: string }>({});
  useEffect(() => {
    if (!path) return;
    let live = true;
    fetch(API + path)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Request failed (${r.status})`))))
      .then((data) => live && set({ path, data }))
      .catch((e) => live && set({ path, error: e.message }));
    return () => { live = false; };
  }, [path]);
  return state.path === path ? state : {};
}

function Table({ head, rows }: { head: string[]; rows: (string | undefined)[][] }) {
  return (
    <div className="scroll"><table>
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c ?? "–"}</td>)}</tr>)}</tbody>
    </table></div>
  );
}

const full = (d: Driver) => `${d.givenName} ${d.familyName}`;

export default function Home() {
  const [season, setSeason] = useState("current");
  const [round, setRound] = useState("last");
  const [fav, setFav] = useState("");
  useEffect(() => setFav(localStorage.getItem("fav") ?? ""), []);

  const drivers = useApi<DriverRow[]>(`/api/${season}/standings/driver`);
  const teams = useApi<TeamRow[]>(`/api/${season}/standings/constructor`);
  const schedule = useApi<Race[]>(`/api/${season}/schedule`);
  const weekend = useApi<Weekend>(`/api/${season}/race/${round}`);
  const news = useApi<News[]>("/api/news");

  const selected = drivers.data?.find((d) => d.Driver.driverId === fav) ?? drivers.data?.[0];
  const form = useApi<Point[]>(selected ? `/api/${season}/driver/${selected.Driver.driverId}` : null);
  const [today, setToday] = useState("");
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const next = schedule.data?.find((r) => r.date >= today);
  const error = drivers.error ?? schedule.error ?? weekend.error;

  return (
    <main>
      <header>
        <h1 aria-label="Pit Wall" className="tyres">
          <span style={{ borderColor: "#e10600" }}></span>
          <span style={{ borderColor: "#ffd600" }}></span>
          <span style={{ borderColor: "#f5f5f5" }}></span>
          <span style={{ borderColor: "#02ad14" }}></span>
          <span style={{ borderColor: "#310bec" }}></span>
        </h1>
        <label>Season{" "}
          <select value={season} onChange={(e) => { setSeason(e.target.value); setRound("last"); }}>
            {["current", "2026", "2025", "2024"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </header>
      {error && <p role="alert">{error}. Check that the backend is running, then refresh.</p>}
      <p className="next">{!schedule.data ? "Loading schedule…" : next ? `Next: ${next.raceName}, ${next.date}` : "No upcoming races in this season."}</p>

      <section>
        <div className="grid">
        <section><h2>Drivers Standings</h2>
          <Table head={["Pos", "Driver", "Pts"]} rows={(drivers.data ?? []).map((d) => [d.position, full(d.Driver), d.points])} />
        </section>
        <section><h2>Constructors Standings</h2>
          <Table head={["Pos", "Team", "Pts"]} rows={(teams.data ?? []).map((t) => [t.position, t.Constructor.name, t.points])} />
        </section>
        </div>
      </section>  

      <section>
        <h2>Driver's Points</h2>
        <select value={selected?.Driver.driverId ?? ""} aria-label="Favourite driver"
          onChange={(e) => { setFav(e.target.value); localStorage.setItem("fav", e.target.value); }}>
          {drivers.data?.map((d) => <option key={d.Driver.driverId} value={d.Driver.driverId}>{full(d.Driver)}</option>)}
        </select>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={form.data ?? []}>
            <XAxis dataKey="round" stroke="#1c0454" tick={{ fill: "#1c0454" }} />
            <YAxis width={40} stroke="#1c0454" tick={{ fill: "#1c0454" }} />
            <Tooltip contentStyle={{ background: "#f6ebdd", color: "#000000" }} />
            <Line dataKey="total" name="Points" stroke="#050227" strokeWidth={4} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section>
        <h2>{weekend.data?.name ?? "Race weekend"}</h2>
        <select value={round} onChange={(e) => setRound(e.target.value)} aria-label="Race">
          <option value="last">Latest race</option>
          {schedule.data?.filter((r) => r.date < today).map((r) => <option key={r.round} value={r.round}>{r.raceName}</option>)}
        </select>
        <div className="grid">
          <div><h3>Race</h3>
            <Table head={["Pos", "Driver", "Time or status"]} rows={(weekend.data?.results ?? []).map((r) => [r.position, full(r.Driver), r.Time?.time ?? r.status])} />
          </div>
          <div><h3>Qualifying</h3>
            <Table head={["Pos", "Driver", "Best"]} rows={(weekend.data?.qualifying ?? []).map((r) => [r.position, full(r.Driver), r.Q3 || r.Q2 || r.Q1])} />
          </div>
        </div>
      </section>

      <section><h2>News from BBC Sport</h2>
        <ul>{news.data?.map((n) => <li key={n.link}><a href={n.link} target="_blank" rel="noreferrer">{n.title}</a></li>)}</ul>
      </section>
    </main>
  );
}