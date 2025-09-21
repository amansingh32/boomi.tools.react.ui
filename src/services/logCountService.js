import ApiService from "./apiService";

class LogCountService extends ApiService {
  constructor(serverIp = import.meta.env.VITE_SERVER_IP) {
    const baseURL = `http://${serverIp}:8181/api`;
    super(baseURL);
  }

  // Fetch log count data for a specific database and procedure
  async fetchLogCountData(databaseIdentifier, procName) {
    const result = await this.get("/log-count", {
      db: databaseIdentifier,
      procName: procName,
    });

    if (result.success) {
      // Convert array to object for easier lookup by procedure name
      const logCountMap = {};
      result.data.forEach((item) => {
        logCountMap[item.name] = item.count;
      });

      return {
        ...result,
        data: result.data, //Keep original array
        logCountMap, //Lookup map
      };
    }

    return result;
  }

  async fetchMultipleLogCountData(databaseIdentifiers, procNames) {
    const promises = databaseIdentifiers.map((dbId, index) =>
      this.fetchLogCountData(dbId, procNames[index])
    );

    try {
      const result = await Promise.allSettled(promises);

      const processedResults = {};
      result.forEach((result, index) => {
        const dbId = databaseIdentifiers[index];
        if (result.status === "fulfilled") {
          processedResults[dbId] = result.value;
        } else {
          processedResults[dbId] = {
            success: false,
            error: result.reason?.message || "Failed to fetch log count data",
            data: null,
            logCountMap: {},
          };
        }
      });

      return processedResults;
    } catch (error) {
      throw new Error(
        `Failed to fetch multiple log count data: ${error.message}`
      );
    }
  }

  updateServerIp(newServerIp) {
    const newBaseUrl = `http://${newServerIp}:8181/api`;
    this.updateBaseUrl(newBaseUrl);
  }
}

export default LogCountService;
