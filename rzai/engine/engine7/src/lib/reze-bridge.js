// Compatibility bridge: fitur port Haimiya wajib berjalan di atas core Haimiya.
import { getDatabase } from "./reze-database.js";
import { f as httpRequest } from "./reze-http.js";
import { fetchJson, randomInt, md5 } from "./reze-utils.js";
import { sendText } from "./reze-message.js";
import { rezeApiManager } from "./reze-apimanager.js";
import config from "../../config.js";

export { getDatabase, httpRequest, fetchJson, randomInt, md5, sendText, rezeApiManager, config };

export async function riooJson(url, options = {}) {
  const { method = "GET", headers = {}, body = null, timeout } = options;
  if (timeout) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  return fetchJson(url, options.fetchOptions || {});
}
