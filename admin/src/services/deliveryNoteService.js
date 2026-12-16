const API_URL = (
  import.meta.env.VITE_BACKEND_URL_DELIVERY_NOTES || "http://localhost:5000"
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

export const deliveryNoteService = {
  createFromQuotation: (quotationId, data) =>
    request(`/delivery-notes/from-quotation/${quotationId}`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getAll: () => request("/delivery-notes"),

  update: (id, data) =>
    request(`/delivery-notes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    request(`/delivery-notes/${id}`, {
      method: "DELETE",
    }),
};
