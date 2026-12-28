export type Job = {
  id: number;
  name: string;
  desc: string;
  skills: string;
};

const baseUrl = import.meta.env.VITE_API_URL ?? '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export const jobsApi = {
  list: async () => (await request<{ Jobs: Job[] }>('/jobs')).Jobs,
  create: (job: Omit<Job, 'id'>) => request<{ id: number; Job: Omit<Job, 'id'> }>('/jobs', {
    method: 'POST', body: JSON.stringify(job),
  }),
  update: (job: Job) => request<{ message: string }>(`/jobs/${job.id}`, {
    method: 'PUT', body: JSON.stringify({ name: job.name, desc: job.desc, skills: job.skills }),
  }),
  remove: (id: number) => request<{ message: string }>(`/jobs/${id}`, { method: 'DELETE' }),
};
