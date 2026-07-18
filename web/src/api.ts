import type { Lead, LeadDetail, LeadStatus } from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Request failed (${res.status}): ${body}`);
  }
  return res.json() as Promise<T>;
}

export function listLeads(params: { status?: LeadStatus; q?: string } = {}) {
  const search = new URLSearchParams();
  if (params.status) search.set("status", params.status);
  if (params.q) search.set("q", params.q);
  const qs = search.toString();
  return request<Lead[]>(`/leads${qs ? `?${qs}` : ""}`);
}

export function getLead(id: string) {
  return request<LeadDetail>(`/leads/${id}`);
}

export function createLead(input: {
  name: string;
  company: string;
  email: string;
  phone?: string;
  source?: string;
  inquiry?: string;
}) {
  return request<Lead>("/leads", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateLead(id: string, input: Partial<{ status: LeadStatus; assignedTo: string }>) {
  return request<Lead>(`/leads/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function addActivity(id: string, input: { type: "NOTE" | "EMAIL"; content: string }) {
  return request(`/leads/${id}/activities`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
