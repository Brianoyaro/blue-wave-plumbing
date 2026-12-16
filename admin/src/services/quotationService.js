
const API_URL = (
  import.meta.env.VITE_BACKEND_URL_QUOTATIONS || "http://localhost:5000"
).replace(/\/$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}/api${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

export const quotationService = {
  create: (data) =>
    request("/quotations", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getAll: () =>
    request("/quotations"),

  getById: (id) =>
    request(`/quotations/${id}`),

  update: (id, data) =>
    request(`/quotations/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  issue: (id) =>
    request(`/quotations/${id}/issue`, {
      method: "PATCH",
    }),

  delete: (id) =>
    request(`/quotations/${id}`, {
      method: "DELETE",
    }),
};
