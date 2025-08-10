import ApiService from "./apiService";

class BacklogService extends ApiService {
  constructor(serverIp = import.meta.env.VITE_SERVER_IP) {
    const baseURL = `http://${serverIp}:8181/api/sp`;
    super(baseURL);
  }

  // Fetch backlog data for a specific database
  async fetchBacklogData(databaseIdentifier , disableSort =false) {
    const result = await this.get("/backlog", { databaseIdentifier });

    if (result.success) {
      // Sort data by rowCount in descending order
      const data =disableSort ? result.data:result.data.sort((a,b) => b.backlogCount  - a.backlogCount);
      return{
        ...result,
        data,
      };
    }

    return result;
  }

  // Fetch backlog data for multiple databases
  async fetchMultipleBacklogData(databaseIdentifiers) {
    const promises = databaseIdentifiers.map((dbId) =>
      this.fetchBacklogData(dbId)
    );

    try {
      const results = await Promise.allSettled(promises);

      const processedResults = {};
      results.forEach((result, index) => {
        const dbId = databaseIdentifiers[index];
        if (result.status === "fulfilled") {
          processedResults[dbId] = result.value;
        } else {
          processedResults[dbId] = {
            success: false,
            error: result.reason?.message || "Failed to fetch data",
            data: null,
          };
        }
      });

      return processedResults;
    } catch (error) {
      throw new Error(
        `Failed to fetch multiple backlog data: ${error.message}`
      );
    }
  }

  // Update server IP
  updateServerIp(newServerIp) {
    const newBaseUrl = `http://${newServerIp}:8181/api/sp`;
    this.updateBaseUrl(newBaseUrl);
  }
}

export default BacklogService;
