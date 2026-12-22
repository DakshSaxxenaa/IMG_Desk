import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface Issue {
  id: string;
  identifier: string;
  app_key: string;
  title: string;
  description: string;
  issue_type: string;
  status: string;
  priority: string;
  reporter_email: string;
  assignee_email: string | null;
  created_at: string;
}

export async function fetchIssues(): Promise<Issue[]> {
  const { data } = await api.get<Issue[]>("/issues/");
  return data;
}

export async function createIssue(payload: {
  app_slug: string;
  title: string;
  description?: string;
  issue_type?: string;
  priority?: string;
}): Promise<Issue> {
  const { data } = await api.post<Issue>("/issues/", payload);
  return data;
}

export async function triageIssue(
  identifier: string,
  action: "accept" | "decline" | "duplicate",
  target_status = "todo"
): Promise<Issue> {
  const { data } = await api.post<Issue>(`/issues/${identifier}/triage/`, {
    action,
    target_status,
  });
  return data;
}