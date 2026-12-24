import axios from "axios";

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach Django's CSRF token to every request
api.interceptors.request.use((config) => {
  const csrfToken = getCookie("csrftoken");
  if (csrfToken) {
    config.headers["X-CSRFToken"] = csrfToken;
  }
  return config;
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

export interface CurrentUser {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
}

export interface Comment {
  id: string;
  author_email: string;
  author_name: string;
  body: string;
  visibility: "public" | "internal";
  created_at: string;
}

export interface IssueActivity {
  id: string;
  actor_email: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export async function fetchIssues(): Promise<Issue[]> {
  const { data } = await api.get<Issue[]>("/issues/");
  return data;
}

export async function fetchIssueDetail(identifier: string): Promise<Issue> {
  const { data } = await api.get<Issue>(`/issues/${identifier}/`);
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

export async function updateIssue(
  identifier: string,
  payload: Partial<Pick<Issue, "status" | "priority" | "title" | "description">>
): Promise<Issue> {
  const { data } = await api.patch<Issue>(`/issues/${identifier}/`, payload);
  return data;
}

export async function triageIssue(
  identifier: string,
  action: "accept" | "decline" | "duplicate",
  target_status = "todo",
  priority?: string
): Promise<Issue> {
  const { data } = await api.post<Issue>(`/issues/${identifier}/triage/`, {
    action,
    target_status,
    ...(priority ? { priority } : {}),
  });
  return data;
}
export async function fetchComments(identifier: string): Promise<Comment[]> {
  const { data } = await api.get<Comment[]>(`/issues/${identifier}/comments/`);
  return data;
}

export async function addComment(
  identifier: string,
  body: string,
  visibility: "public" | "internal" = "public"
): Promise<Comment> {
  const { data } = await api.post<Comment>(`/issues/${identifier}/comments/`, {
    body,
    visibility,
  });
  return data;
}

export async function fetchIssueActivity(
  identifier: string
): Promise<IssueActivity[]> {
  const { data } = await api.get<IssueActivity[]>(
    `/issues/${identifier}/activity/`
  );
  return data;
}

export async function fetchMe(): Promise<CurrentUser> {
  const { data } = await api.get<CurrentUser>("/auth/me/");
  return data;
}

export async function loginUser(
  email: string,
  password: string
): Promise<CurrentUser> {
  try {
    const { data } = await api.post<CurrentUser>("/auth/login/", {
      email,
      password,
    });
    return data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(err.response?.data?.detail || "Login failed");
    }
    throw new Error("Login failed");
  }
}

export async function signupUser(
  name: string,
  email: string,
  password: string
): Promise<CurrentUser> {
  try {
    const { data } = await api.post<CurrentUser>("/auth/signup/", {
      name,
      email,
      password,
    });
    return data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(err.response?.data?.detail || "Signup failed");
    }
    throw new Error("Signup failed");
  }
}

export async function logoutUser(): Promise<void> {
  await api.post("/auth/logout/");
}

export interface IncidentUpdate {
  id: string;
  status: string;
  message: string;
  author_email: string | null;
  created_at: string;
}

export interface Incident {
  id: string;
  issue: string;
  issue_identifier: string;
  issue_title: string;
  severity: "SEV1" | "SEV2" | "SEV3";
  status: "investigating" | "identified" | "monitoring" | "resolved";
  acknowledged_at: string | null;
  acknowledged_by_email: string | null;
  escalated_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updates: IncidentUpdate[];
}

export async function fetchIncidents(): Promise<Incident[]> {
  const { data } = await api.get<Incident[]>("/incidents/");
  return data;
}

export async function acknowledgeIncident(id: string): Promise<Incident> {
  const { data } = await api.post<Incident>(`/incidents/${id}/acknowledge/`);
  return data;
}

export async function postIncidentUpdate(
  id: string,
  status: string,
  message: string,
): Promise<Incident> {
  const { data } = await api.post<Incident>(`/incidents/${id}/updates/`, {
    status,
    message,
  });
  return data;
}

export async function resolveIncident(id: string): Promise<Incident> {
  const { data } = await api.post<Incident>(`/incidents/${id}/resolve/`);
  return data;
}