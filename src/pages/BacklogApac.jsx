import React, { useState, useEffect, useCallback, useMemo } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Spinner,
  Nav,
  Tab,
  Form,
  InputGroup,
} from "react-bootstrap";
import {
  BiRefresh,
  BiTable,
  BiLineChart,
  BiCalendar,
  BiSearch,
} from "react-icons/bi";
// import "./Backlog.css";

import BacklogService from "../services/backlogService";
import LogCountService from "../services/logCountService";
import GraphBacklogService from "../services/GraphBacklogService";
import AutoRefresh from "../components/AutoRefresh";
import DataTable from "../components/DataTable";
import ProgressiveLineChart from "../components/ProgressiveLineChart";

const BacklogApac = () => {
  // Preset database identifiers
  const DATABASE_IDENTIFIERS = useMemo(() => ["AU.MAPEX.QA"], []);
  const LOG_IDENTIFIERS = useMemo(() => ["ASIA_Log"], []);

  // Mapping between database identifiers and their corresponding log identifiers
  const DB_TO_LOG_MAPPING = useMemo(
    () => ({
      "AU.MAPEX.QA": "ASIA_Log",
    }),
    []
  );

  const backlogService = useMemo(() => new BacklogService(), []);
  const logCountService = useMemo(() => new LogCountService(), []);
  const graphBacklogService = useMemo(() => new GraphBacklogService(), []);

  const [backlogData, setBacklogData] = useState({});
  const [logCountData, setLogCountData] = useState({});
  const [graphData, setGraphData] = useState({});
  const [graphLastIds, setGraphLastIds] = useState({}); // Track last IDs for each database
  const [isInitialGraphLoad, setIsInitialGraphLoad] = useState({}); // Track if initial load is done
  const [loadingStates, setLoadingStates] = useState({});
  const [graphLoadingStates, setGraphLoadingStates] = useState({});
  const [errors, setErrors] = useState({});
  const [graphErrors, setGraphErrors] = useState({});
  const [lastUpdated, setLastUpdated] = useState({});
  const [graphLastUpdated, setGraphLastUpdated] = useState({});
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [activeTab, setActiveTab] = useState({});

  // DateTime range picker states
  const [dateTimeRange, setDateTimeRange] = useState({});
  const [showDateTimePicker, setShowDateTimePicker] = useState({});

  // Auto-refresh is disabled - remove any intervals if they exist
  useEffect(() => {
    // Clear any existing intervals when component unmounts
    return () => {
      // Cleanup any intervals that might have been set elsewhere
    };
  }, []);

  // Define table columns
  const tableColumns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "serialNumber",
      },
      {
        header: "Procedure Name",
        accessor: "procedureName",
        cellClassName: () => "text-break",
      },
      {
        header: "Backlog",
        accessor: "rowCount",
        cellClassName: (item) =>
          item.rowCount === 0 ? "text-danger" : "text-success",
      },
      {
        header: "Log Count",
        accessor: "logcount",
        render: (item, rowIndex, additionalData) => {
          const logCountMap = additionalData?.logCountMap || {};
          const logCount = logCountMap[item.procedureName];
          return logCount !== undefined ? logCount : "-";
        },
        cellClassName: (item, additionalData) => {
          const logCountMap = additionalData?.logCountMap || {};
          const logCount = logCountMap[item.procedureName];
          if (logCount === undefined) return "text-muted";
          return logCount === 0 ? "text-warning" : "text-info";
        },
      },
    ],
    []
  );

  // Initialize active tabs, initial load states, and datetime ranges
  useEffect(() => {
    const initialTabs = {};
    const initialLoadStates = {};
    const initialDateTimeRanges = {};
    const initialShowPickers = {};

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    DATABASE_IDENTIFIERS.forEach((dbId) => {
      initialTabs[dbId] = "table";
      initialLoadStates[dbId] = false;
      initialDateTimeRanges[dbId] = {
        fromDateTime: oneHourAgo.toISOString().slice(0, 16),
        toDateTime: now.toISOString().slice(0, 16),
      };
      initialShowPickers[dbId] = false;
    });

    setActiveTab(initialTabs);
    setIsInitialGraphLoad(initialLoadStates);
    setDateTimeRange(initialDateTimeRanges);
    setShowDateTimePicker(initialShowPickers);
  }, [DATABASE_IDENTIFIERS]);

  // Helper function to get the last ID from graph data
  const getLastId = useCallback((data) => {
    if (!data || !Array.isArray(data) || data.length === 0) return null;
    const sortedData = [...data].sort((a, b) => b.id - a.id);
    return sortedData[0].id;
  }, []);

  // Helper function to format datetime for API - FIXED
  const formatDateTimeForAPI = useCallback((dateTimeString) => {
    if (!dateTimeString) {
      return null;
    }

    try {
      const date = new Date(dateTimeString);

      // Check if the date is valid
      if (isNaN(date.getTime())) {
        console.error("Invalid date:", dateTimeString);
        return null;
      }

      // FIXED: Return proper ISO format that the service expects
      return date.toISOString();
    } catch (error) {
      console.error("Error formatting date:", error);
      return null;
    }
  }, []);

  // Fetch graph data for a specific database identifier with optional date range
  const fetchGraphData = useCallback(
    async (dbIdentifier, showToast = true, useCustomRange = false) => {
      setGraphLoadingStates((prev) => ({ ...prev, [dbIdentifier]: true }));
      setGraphErrors((prev) => ({ ...prev, [dbIdentifier]: null }));

      try {
        const logIdentifier = DB_TO_LOG_MAPPING[dbIdentifier];
        if (!logIdentifier) {
          throw new Error(
            `No log identifier found for database: ${dbIdentifier}`
          );
        }

        let result;
        const isInitial = !isInitialGraphLoad[dbIdentifier];
        const currentRange = dateTimeRange[dbIdentifier];

        if (useCustomRange && currentRange) {
          // FIXED: Use the proper service method with Date objects
          const fromDate = new Date(currentRange.fromDateTime);
          const toDate = new Date(currentRange.toDateTime);

          // Validate dates
          if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
            throw new Error("Invalid date range provided");
          }

          result = await graphBacklogService.getBacklogByDateRange(
            logIdentifier,
            fromDate,
            toDate,
            null
          );
        } else if (isInitial) {
          // Initial load - fetch last 1 hour data
          result = await graphBacklogService.getBacklogForLastNHours(
            logIdentifier,
            1
          );
        } else {
          // Subsequent requests - use last ID
          const lastId = graphLastIds[dbIdentifier];
          if (lastId != null) {
            result = await graphBacklogService.getBacklog2011Mes(
              logIdentifier,
              null,
              null,
              lastId
            );
          } else {
            // Fallback to last 1 hour if no lastId
            result = await graphBacklogService.getBacklogForLastNHours(
              logIdentifier,
              1
            );
          }
        }

        if (result.success && result.data) {
          const newData = Array.isArray(result.data) ? result.data : [];

          if (isInitial || useCustomRange) {
            // Initial load or custom range - set the data directly
            setGraphData((prev) => ({
              ...prev,
              [dbIdentifier]: newData,
            }));
            setIsInitialGraphLoad((prev) => ({
              ...prev,
              [dbIdentifier]: true,
            }));
          } else {
            // Subsequent requests - merge with existing data
            setGraphData((prev) => {
              const existingData = prev[dbIdentifier] || [];
              const mergedData = [...existingData, ...newData];

              // Remove duplicates based on ID and sort by ID
              const uniqueData = mergedData.reduce((acc, current) => {
                const existingItem = acc.find((item) => item.id === current.id);
                if (!existingItem) {
                  acc.push(current);
                }
                return acc;
              }, []);

              return {
                ...prev,
                [dbIdentifier]: uniqueData.sort((a, b) => a.id - b.id),
              };
            });
          }

          // Update last ID for subsequent requests (only if not using custom range)
          if (newData.length > 0 && !useCustomRange) {
            const lastId = getLastId(newData);
            setGraphLastIds((prev) => ({
              ...prev,
              [dbIdentifier]: lastId,
            }));
          }

          setGraphLastUpdated((prev) => ({
            ...prev,
            [dbIdentifier]: new Date(),
          }));

          if (showToast) {
            const dataCount = newData.length;
            const message = useCustomRange
              ? `Chart data loaded for custom range (${dataCount} records)`
              : isInitial
              ? `Chart data loaded for ${dbIdentifier} (${dataCount} records)`
              : `Chart data refreshed for ${dbIdentifier} (+${dataCount} records)`;

            toast.success(message, {
              position: "top-right",
              autoClose: 2000,
            });
          }
        } else {
          const errorMsg = result.error || "Failed to fetch chart data";
          setGraphErrors((prev) => ({
            ...prev,
            [dbIdentifier]: errorMsg,
          }));

          if (showToast) {
            toast.error(
              `Failed to refresh chart data for ${dbIdentifier}: ${errorMsg}`,
              {
                position: "top-right",
                autoClose: 3000,
              }
            );
          }
        }
      } catch (error) {
        const errorMessage = error.message || "Failed to fetch chart data";
        setGraphErrors((prev) => ({
          ...prev,
          [dbIdentifier]: errorMessage,
        }));

        if (showToast) {
          toast.error(
            `Failed to refresh chart data for ${dbIdentifier}: ${errorMessage}`,
            {
              position: "top-right",
              autoClose: 3000,
            }
          );
        }
      } finally {
        setGraphLoadingStates((prev) => ({ ...prev, [dbIdentifier]: false }));
      }
    },
    [
      graphBacklogService,
      DB_TO_LOG_MAPPING,
      isInitialGraphLoad,
      graphLastIds,
      getLastId,
      dateTimeRange,
      formatDateTimeForAPI,
    ]
  );

  // Fetch table data for a specific database identifier
  const fetchBacklogData = useCallback(
    async (dbIdentifier, showToast = true) => {
      setLoadingStates((prev) => ({ ...prev, [dbIdentifier]: true }));
      setErrors((prev) => ({ ...prev, [dbIdentifier]: null }));

      try {
        // Use mapping to get the corresponding log identifier
        const logIdentifier = DB_TO_LOG_MAPPING[dbIdentifier];

        const [backlogResult, logCountResult] = await Promise.all([
          backlogService.fetchBacklogData(logIdentifier, true),
          logCountService.fetchLogCountData(logIdentifier),
        ]);

        if (backlogResult.success) {
          setBacklogData((prev) => ({
            ...prev,
            [dbIdentifier]: backlogResult.data,
          }));

          setLastUpdated((prev) => ({
            ...prev,
            [dbIdentifier]: new Date(),
          }));
        } else {
          setErrors((prev) => ({
            ...prev,
            [dbIdentifier]: backlogResult.error,
          }));
        }

        if (logCountResult.success) {
          setLogCountData((prev) => ({
            ...prev,
            [dbIdentifier]: logCountResult.logCountMap,
          }));
        } else {
          console.warn(
            `Failed to fetch log count for ${dbIdentifier} (log: ${logIdentifier}):`,
            logCountResult.error
          );
          setLogCountData((prev) => ({
            ...prev,
            [dbIdentifier]: {},
          }));
        }

        if (showToast) {
          if (backlogResult.success) {
            const logCountStatus = logCountResult.success
              ? "with log counts"
              : "without log counts";
            toast.success(
              `Table data refreshed for ${dbIdentifier} ${logCountStatus}`,
              {
                position: "top-right",
                autoClose: 2000,
              }
            );
          } else {
            toast.error(
              `Failed to refresh table data for ${dbIdentifier}: ${backlogResult.error}`,
              {
                position: "top-right",
                autoClose: 3000,
              }
            );
          }
        }
      } catch (error) {
        const errorMessage = error.message || "Failed to fetch table data";
        setErrors((prev) => ({
          ...prev,
          [dbIdentifier]: errorMessage,
        }));

        if (showToast) {
          toast.error(
            `Failed to refresh table data for ${dbIdentifier}: ${errorMessage}`,
            {
              position: "top-right",
              autoClose: 3000,
            }
          );
        }
      } finally {
        setLoadingStates((prev) => ({ ...prev, [dbIdentifier]: false }));
      }
    },
    [backlogService, logCountService, DB_TO_LOG_MAPPING]
  );

  // For refreshing graphdata BY Aman Singh
  useEffect(() => {
    const intervalIds = {};

    DATABASE_IDENTIFIERS.forEach((dbIdentifier) => {
      // Only set interval if initial graph load is complete
      if (isInitialGraphLoad[dbIdentifier]) {
        const intervalId = setInterval(() => {
          fetchGraphData(dbIdentifier, false); // Auto-refresh without toast
        }, 10000); // 10 seconds

        intervalIds[dbIdentifier] = intervalId;
      }
    });

    // Cleanup intervals on unmount or dependency change
    return () => {
      Object.values(intervalIds).forEach(clearInterval);
    };
  }, [DATABASE_IDENTIFIERS, isInitialGraphLoad, fetchGraphData]);

  // Fetch both table and chart data for a specific database identifier
  const fetchAllDataForDb = useCallback(
    async (dbIdentifier, showToast = true) => {
      await Promise.all([
        fetchBacklogData(dbIdentifier, false),
        fetchGraphData(dbIdentifier, false),
      ]);

      if (showToast) {
        toast.success(`All data refreshed for ${dbIdentifier}`, {
          position: "top-right",
          autoClose: 2000,
        });
      }
    },
    [fetchBacklogData, fetchGraphData]
  );

  // Fetch all database data (both table and chart)
  const fetchAllData = useCallback(
    async (showToast = true) => {
      setIsGlobalLoading(true);

      try {
        await Promise.all(
          DATABASE_IDENTIFIERS.map((dbId) => fetchAllDataForDb(dbId, false))
        );

        if (showToast) {
          toast.success("All data refreshed successfully", {
            position: "top-right",
            autoClose: 2000,
          });
        }
      } catch (error) {
        if (showToast) {
          toast.error(`Failed to refresh data: ${error.message}`, {
            position: "top-right",
            autoClose: 3000,
          });
        }
      } finally {
        setIsGlobalLoading(false);
      }
    },
    [DATABASE_IDENTIFIERS, fetchAllDataForDb]
  );

  // Initial data load - runs only once on component mount
  useEffect(() => {
    fetchAllData(false);
  }, []); // Empty dependency array ensures it runs only once

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    return timestamp ? timestamp.toLocaleTimeString() : "Never";
  };

  // Handle tab change
  const handleTabChange = (dbIdentifier, tabKey) => {
    setActiveTab((prev) => ({
      ...prev,
      [dbIdentifier]: tabKey,
    }));

    // Fetch chart data when switching to chart tab if not already loaded
    if (
      tabKey === "chart" &&
      !graphData[dbIdentifier] &&
      !graphLoadingStates[dbIdentifier]
    ) {
      fetchGraphData(dbIdentifier, false);
    }
  };

  // Handle datetime range change
  const handleDateTimeChange = (dbIdentifier, field, value) => {
    setDateTimeRange((prev) => ({
      ...prev,
      [dbIdentifier]: {
        ...prev[dbIdentifier],
        [field]: value,
      },
    }));
  };

  // Handle search with custom date range - FIXED
  const handleCustomRangeSearch = (dbIdentifier) => {
    const range = dateTimeRange[dbIdentifier];
    if (!range || !range.fromDateTime || !range.toDateTime) {
      toast.error("Please select both from and to date/time", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const fromDate = new Date(range.fromDateTime);
    const toDate = new Date(range.toDateTime);

    // Validate dates
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      toast.error("Invalid date/time format", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    if (fromDate >= toDate) {
      toast.error("From date/time must be earlier than to date/time", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    // FIXED: Add performance validation for large date ranges
    const timeDiff = toDate.getTime() - fromDate.getTime();
    const daysDiff = timeDiff / (1000 * 3600 * 24);

    if (daysDiff > 30) {
      toast.error("Date range cannot exceed 30 days for performance reasons", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    fetchGraphData(dbIdentifier, false, true);
    setShowDateTimePicker((prev) => ({
      ...prev,
      [dbIdentifier]: false,
    }));
  };

  // Toggle datetime picker visibility
  const toggleDateTimePicker = (dbIdentifier) => {
    setShowDateTimePicker((prev) => ({
      ...prev,
      [dbIdentifier]: !prev[dbIdentifier],
    }));
    };

  return (
    <Container
      fluid
      className="py-4 pt-1 pb-1"
      style={{ fontSize: "12px", backgroundColor: "#f8f9fa" }}
    >
      <div className="mb-3">
        <AutoRefresh
          onRefresh={fetchAllDataForDb}
          onRefreshAll={fetchAllData}
          isLoading={isGlobalLoading}
        />
      </div>

      <Row xs={1} md={2} lg={2} className="g-3" style={{ fontSize: "10px" }}>
        {DATABASE_IDENTIFIERS.map((dbIdentifier) => (
          <Col key={dbIdentifier} className="p-1 mt-0">
            <Card className="h-100 shadow-sm">
              <Card.Header className="bg-light py-1 d-flex justify-content-between align-items-center">
                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                  Database: {dbIdentifier}
                </div>
                <div className="d-flex align-items-center gap-2">
                  <small
                    className="text-muted small"
                    style={{ fontWeight: "bold" }}
                  >
                    Last updated:{" "}
                    {formatTimestamp(
                      activeTab[dbIdentifier] === "chart"
                        ? graphLastUpdated[dbIdentifier]
                        : lastUpdated[dbIdentifier]
                    )}
                  </small>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => fetchAllDataForDb(dbIdentifier, false)}
                    disabled={
                      loadingStates[dbIdentifier] ||
                      graphLoadingStates[dbIdentifier]
                    }
                    title="Refresh"
                    style={{ fontSize: "13px", padding: "2px 8px" }}
                  >
                    {loadingStates[dbIdentifier] ||
                    graphLoadingStates[dbIdentifier] ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <BiRefresh />
                    )}
                  </Button>
                </div>
              </Card.Header>

              <Card.Body className="p-0">
                <Tab.Container
                  activeKey={activeTab[dbIdentifier] || "table"}
                  onSelect={(tabKey) => handleTabChange(dbIdentifier, tabKey)}
                >
                  <Nav
                    variant="tabs"
                    className="px-2 pt-2"
                    style={{ fontSize: "11px" }}
                  >
                    <Nav.Item>
                      <Nav.Link eventKey="table" className="py-1 px-2">
                        <BiTable className="me-1" />
                        Table
                      </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                      <Nav.Link eventKey="chart" className="py-1 px-2">
                        <BiLineChart className="me-1" />
                        Chart
                      </Nav.Link>
                    </Nav.Item>
                  </Nav>

                  <Tab.Content>
                    <Tab.Pane eventKey="table">
                      <DataTable
                        data={backlogData[dbIdentifier]}
                        error={errors[dbIdentifier]}
                        identifier={dbIdentifier}
                        columns={tableColumns}
                        maxRows={10}
                        showRowLimit={true}
                        additionalData={{
                          logCountMap: logCountData[dbIdentifier],
                        }}
                      />
                    </Tab.Pane>

                    <Tab.Pane eventKey="chart">
                      <div className="p-2">
                        {/* DateTime Range Picker */}
                        <div className="mb-3">
                          <div className="d-flex align-items-center gap-2 mb-2">
                            <Button
                              variant="outline-primary"
                              size="sm"
                              onClick={() => toggleDateTimePicker(dbIdentifier)}
                              style={{ fontSize: "11px", padding: "4px 8px" }}
                            >
                              <BiCalendar className="me-1" />
                              Custom Range
                            </Button>
                            {showDateTimePicker[dbIdentifier] && (
                              <small className="text-muted">
                                Select date/time range for chart data
                              </small>
                            )}
                          </div>

                          {showDateTimePicker[dbIdentifier] && (
                            <Card className="bg-light border-0">
                              <Card.Body className="p-2">
                                <Row className="g-2">
                                  <Col md={5}>
                                    <Form.Group>
                                      <Form.Label className="small mb-1">
                                        From Date/Time
                                      </Form.Label>
                                      <Form.Control
                                        type="datetime-local"
                                        size="sm"
                                        value={
                                          dateTimeRange[dbIdentifier]
                                            ?.fromDateTime || ""
                                        }
                                        onChange={(e) =>
                                          handleDateTimeChange(
                                            dbIdentifier,
                                            "fromDateTime",
                                            e.target.value
                                          )
                                        }
                                        style={{ fontSize: "11px" }}
                                      />
                                    </Form.Group>
                                  </Col>
                                  <Col md={5}>
                                    <Form.Group>
                                      <Form.Label className="small mb-1">
                                        To Date/Time
                                      </Form.Label>
                                      <Form.Control
                                        type="datetime-local"
                                        size="sm"
                                        value={
                                          dateTimeRange[dbIdentifier]
                                            ?.toDateTime || ""
                                        }
                                        onChange={(e) =>
                                          handleDateTimeChange(
                                            dbIdentifier,
                                            "toDateTime",
                                            e.target.value
                                          )
                                        }
                                        style={{ fontSize: "11px" }}
                                      />
                                    </Form.Group>
                                  </Col>
                                  <Col
                                    md={2}
                                    className="d-flex align-items-end"
                                  >
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() =>
                                        handleCustomRangeSearch(dbIdentifier)
                                      }
                                      disabled={
                                        graphLoadingStates[dbIdentifier]
                                      }
                                      className="w-100"
                                      style={{ fontSize: "11px" }}
                                    >
                                      <BiSearch className="me-1" />
                                      Search
                                    </Button>
                                  </Col>
                                </Row>
                              </Card.Body>
                            </Card>
                          )}
                        </div>

                        {/* Chart Content */}
                        {graphErrors[dbIdentifier] ? (
                          <div
                            className="d-flex align-items-center justify-content-center text-danger"
                            style={{ height: "300px" }}
                          >
                            <div className="text-center">
                              <div style={{ fontSize: "14px" }}>
                                Chart Error
                              </div>
                              <small style={{ fontSize: "12px" }}>
                                {graphErrors[dbIdentifier]}
                              </small>
                            </div>
                          </div>
                        ) : (
                          <ProgressiveLineChart
                            data={graphData[dbIdentifier] || []}
                            title={`Backlog Trends - ${dbIdentifier}`}
                            height={300}
                            animationDuration={800}
                            progressiveSpeed={150}
                            nameDisplayMap={{
                              USP_Get_Bin_Dtl: "Bin Detail",
                              usp_Get_Assembly_Child_Part_Scrap:
                                "Assembly Child Part Scrap",
                            }}
                            disableAnimation={true}
                          />
                        )}
                      </div>
                    </Tab.Pane>
                  </Tab.Content>
                </Tab.Container>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      <ToastContainer position="top-right" />
    </Container>
  );
};

export default BacklogApac;
