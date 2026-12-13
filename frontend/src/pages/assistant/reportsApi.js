const VOICE_URL =
  import.meta.env.VITE_VOICE_WS_URL ||
  "ws://127.0.0.1:8000/ws/voice";

function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  const url = new URL(VOICE_URL);

  if (url.protocol === "ws:") {
    url.protocol = "http:";
  } else if (url.protocol === "wss:") {
    url.protocol = "https:";
  } else {
    throw new Error("Invalid voice server URL.");
  }

  return url.origin;
}

export async function fetchReports(
  getToken,
  { limit = 50, offset = 0, signal } = {}
) {
  const token = await getToken({
    skipCache: true,
  });

  if (!token) {
    throw new Error("Authentication required.");
  }

  const url = new URL(`${getApiBaseUrl()}/api/reports`);

  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal,
  });

  if (response.status === 401) {
    throw new Error(
      "Your session has expired. Please sign in again."
    );
  }

  if (response.status === 503) {
    throw new Error(
      "Report history is temporarily unavailable."
    );
  }

  if (!response.ok) {
    throw new Error("Unable to retrieve crop reports.");
  }

  const data = await response.json();

  if (
    !Array.isArray(data.reports) ||
    !(
      data.next_offset === null ||
      Number.isInteger(data.next_offset)
    )
  ) {
    throw new Error("Invalid reports response.");
  }

  return {
    reports: data.reports,
    next_offset: data.next_offset,
  };
}
