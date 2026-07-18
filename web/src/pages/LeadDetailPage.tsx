import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { addActivity, getLead, updateLead } from "../api";
import {
  LEAD_STATUSES,
  SOURCE_LABELS,
  STATUS_LABELS,
  type LeadDetail,
  type LeadStatus,
} from "../types";

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");

  async function refresh() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getLead(id);
      setLead(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleStatusChange(status: LeadStatus) {
    if (!id) return;
    await updateLead(id, { status });
    refresh();
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !note.trim()) return;
    await addActivity(id, { type: "NOTE", content: note.trim() });
    setNote("");
    refresh();
  }

  if (loading) return <p>読み込み中...</p>;
  if (error) return <p className="error">エラー: {error}</p>;
  if (!lead) return <p>リードが見つかりません</p>;

  return (
    <div>
      <p>
        <Link to="/">← リード一覧に戻る</Link>
      </p>
      <h1>{lead.name}</h1>
      <div className="card">
        <div className="detail-grid">
          <div>
            <strong>会社名</strong>
            <div>{lead.company}</div>
          </div>
          <div>
            <strong>メールアドレス</strong>
            <div>{lead.email}</div>
          </div>
          <div>
            <strong>電話番号</strong>
            <div>{lead.phone ?? "-"}</div>
          </div>
          <div>
            <strong>流入経路</strong>
            <div>{SOURCE_LABELS[lead.source]}</div>
          </div>
          <div>
            <strong>ステータス</strong>
            <div>
              <select
                value={lead.status}
                onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {lead.inquiry && (
          <div className="inquiry">
            <strong>問い合わせ内容</strong>
            <p>{lead.inquiry}</p>
          </div>
        )}
      </div>

      <h2>対応履歴</h2>
      <form className="card" onSubmit={handleAddNote}>
        <label>
          メモを追加
          <textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit">追加</button>
      </form>

      <ul className="timeline">
        {lead.activities.map((activity) => (
          <li key={activity.id}>
            <span className={`badge badge-activity-${activity.type}`}>
              {activity.type}
            </span>
            <span className="timeline-content">{activity.content}</span>
            <span className="timeline-date">
              {new Date(activity.createdAt).toLocaleString("ja-JP")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
