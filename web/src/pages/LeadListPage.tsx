import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createLead, listLeads } from "../api";
import { LEAD_STATUSES, STATUS_LABELS, type Lead, type LeadStatus } from "../types";

const emptyForm = { name: "", company: "", email: "", phone: "", inquiry: "" };

export default function LeadListPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "">("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await listLeads({
        status: statusFilter || undefined,
        q: q || undefined,
      });
      setLeads(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.company || !form.email) return;
    await createLead(form);
    setForm(emptyForm);
    setShowForm(false);
    refresh();
  }

  return (
    <div>
      <div className="toolbar">
        <h1>リード一覧</h1>
        <button type="button" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "閉じる" : "＋ 新規リード"}
        </button>
      </div>

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <div className="form-grid">
            <label>
              氏名
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              会社名
              <input
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </label>
            <label>
              メールアドレス
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              電話番号
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            <label className="form-grid-full">
              問い合わせ内容
              <textarea
                value={form.inquiry}
                onChange={(e) => setForm({ ...form, inquiry: e.target.value })}
              />
            </label>
          </div>
          <button type="submit">作成</button>
        </form>
      )}

      <div className="toolbar">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as LeadStatus | "")}
        >
          <option value="">すべてのステータス</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <input
          placeholder="氏名・会社名・メールで検索"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && refresh()}
        />
        <button type="button" onClick={refresh}>
          検索
        </button>
      </div>

      {loading && <p>読み込み中...</p>}
      {error && <p className="error">エラー: {error}</p>}

      {!loading && !error && (
        <table className="table">
          <thead>
            <tr>
              <th>氏名</th>
              <th>会社名</th>
              <th>メールアドレス</th>
              <th>ステータス</th>
              <th>作成日</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <Link to={`/leads/${lead.id}`}>{lead.name}</Link>
                </td>
                <td>{lead.company}</td>
                <td>{lead.email}</td>
                <td>
                  <span className={`badge badge-${lead.status}`}>
                    {STATUS_LABELS[lead.status]}
                  </span>
                </td>
                <td>{new Date(lead.createdAt).toLocaleString("ja-JP")}</td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr>
                <td colSpan={5}>リードがありません</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
