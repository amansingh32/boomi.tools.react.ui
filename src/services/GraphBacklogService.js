import ApiService from "./apiService";

class GraphBacklogService extends ApiService {
  constructor() {
    const serverIp = import.meta.env.VITE_SERVER_IP;
    if (!serverIp) {
      throw new Error("VITE_SERVER_IP environment variable is not defined");
    }

    const baseUrl = `http://${serverIp}:8181`;
    super(baseUrl);
  }

  /**
   * Fetch backlog data for 2011 MES
   * @param {string} dbIdentifier - Database identifier (required)
   * @param {string} startDate - Start date in ISO format (optional)
   * @param {string} endDate - End date in ISO format (optional)
   * @returns {Promise<Object>} API response object
   */
  async getBacklog2011Mes(
    dbIdentifier,
    startDate = null,
    endDate = null,
    id = null
  ) {
    if (!dbIdentifier) {
      return {
        success: false,
        error: "dbIdentifier is required",
        status: 400,
      };
    }

    // Build query parameters
    const params = { dbIdentifier };

    if (startDate) {
      // Ensure proper URL encoding for ISO date format
      params.startDate = startDate;
    }

    if (endDate) {
      // Ensure proper URL encoding for ISO date format
      params.endDate = endDate;
    }

    if (id != null && id != undefined) params.Id = id;

    try {
      return await this.get("/api/backlog-2011-mes", params);
    } catch (error) {
      console.error("Error fetching backlog data:", error);
      return {
        success: false,
        error: "Failed to fetch backlog data",
        status: 500,
      };
    }
  }

  /**
   * Convenience method to get backlog data for a specific date range
   * @param {string} dbIdentifier - Database identifier
   * @param {Date} startDate - Start date as Date object
   * @param {Date} endDate - End date as Date object
   * @returns {Promise<Object>} API response object
   */
  async getBacklogByDateRange(dbIdentifier, startDate, endDate, id = null) {
    // const formatDate = (date) => {
    //   return date.toISOString().split(".")[0]; // Remove milliseconds
    // };
    const formatDate = (date) => date.toISOString(); // Don't strip 'Z'

    return await this.getBacklog2011Mes(
      dbIdentifier,
      formatDate(startDate),
      formatDate(endDate),
      id
    );
  }

  /**
   * Convenience method to get backlog data for today
   * @param {string} dbIdentifier - Database identifier
   * @returns {Promise<Object>} API response object
   */
  async getTodaysBacklog(dbIdentifier) {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    return await this.getBacklogByDateRange(dbIdentifier, startOfDay, endOfDay);
  }

  /**
   * Convenience method to get backlog data for yesterday
   * @param {string} dbIdentifier - Database identifier
   * @returns {Promise<Object>} API response object
   */
  async getYesterdaysBacklog(dbIdentifier) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const startOfDay = new Date(yesterday.setHours(0, 0, 0, 0));
    const endOfDay = new Date(yesterday.setHours(23, 59, 59, 999));

    return await this.getBacklogByDateRange(dbIdentifier, startOfDay, endOfDay);
  }

  /**
   * Convenience method to get backlog data for last N days
   * @param {string} dbIdentifier - Database identifier
   * @param {number} days - Number of days to look back
   * @returns {Promise<Object>} API response object
   */
  async getBacklogForLastNDays(dbIdentifier, days = 7) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const startOfPeriod = new Date(startDate.setHours(0, 0, 0, 0));
    const endOfPeriod = new Date(endDate.setHours(23, 59, 59, 999));

    return await this.getBacklogByDateRange(
      dbIdentifier,
      startOfPeriod,
      endOfPeriod
    );
  }

  /**
   * Convenience method to get backlog data for the last N hours
   * @param {string} dbIdentifier - Database identifier
   * @param {number} hours - Number of hours to look back
   * @returns {Promise<Object>} API response object
   */
  async getBacklogForLastNHours(dbIdentifier, hours = 1) {
    const endDate = new Date(); // current time
    const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000); // N hours ago

    return await this.getBacklogByDateRange(dbIdentifier, startDate, endDate);
  }
}

export default GraphBacklogService;
