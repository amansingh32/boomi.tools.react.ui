import ApiService from "./apiService";

class ProcessLogService extends ApiService {
  constructor(serverIp = import.meta.env.VITE_SERVER_IP) {
    const baseURL = `http://${serverIp}:8181/api/procedure`;
    super(baseURL);
  }

  /**
   * Fetch process log data for a given site, date range, and app
   * @param {Object} params - { site, startDate, endDate, app }
   * @returns {Promise<{ success: boolean, data?: any, error?: string, status: number }>}
   */
  async fetchProcessLog(params) {
    return await this.post("/get-process-log", params);
  }

  /**
   * Fetch logs for multiple site/app combos (parallel requests)
   * @param {Array<Object>} requests - Array of { site, startDate, endDate, app }
   * @returns {Promise<Object>} - keyed by site/app
   */
  async fetchMultipleProcessLogs(requests) {
    const promises = requests.map((req) => this.fetchProcessLog(req));

    const results = await Promise.allSettled(promises);

    const processed = {};
    results.forEach((res, index) => {
      const key = `${requests[index].site}||${requests[index].app}`;
      if (res.status === "fulfilled") {
        processed[key] = res.value;
      } else {
        processed[key] = {
          success: false,
          error: res.reason?.message || "Failed to fetch process log",
          data: null,
        };
      }
    });

    return processed;
  }

  /**
   * Update the API base URL with a new server IP
   * @param {string} newServerIp
   */
  updateServerIp(newServerIp) {
    const newBaseUrl = `http://${newServerIp}:8181/api/procedure`;
    this.updateBaseUrl(newBaseUrl);
  }
}

export default ProcessLogService;
