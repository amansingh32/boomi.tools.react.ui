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
import axios from "axios";
import ProgressLogCountChart from "../components/LogCountChart";
import { API_URL, SERVER_URL } from "../utils/constants";
import BacklogLineChart from "../components/BacklogLineChart";
import DataTable1 from "../components/DataTable1";
import { formatDateForSQL } from "../utils/constants";
import { FaBackward, FaForward } from "react-icons/fa";

const BacklogThailand = () => {
  const G_dbServer = "TH.MAPEX.QA";
  const G_BACKLOG_Live 	= "USP_BACKLOG_Live_3001";		//2
  const G_BACKLOG_History = "USP_BACKLOG_History_3001";	//3	
  const G_LOG_Live 		= "USP_LOG_Live_3001";			//4	
  const G_LOG_History 	= "USP_LOG_History_3001";		//5	
  // Preset database identifiers
  const DATABASE_IDENTIFIERS = useMemo(() => [`${G_dbServer}`], []);
  const LOG_IDENTIFIERS = useMemo(() => ["ASIA_Log"], []);
  const BACKLOG_PROC_NAMES = useMemo(() => ["USP_INB_BACKLOG_Count"], []); // Backlog service procedures
  const LOG_COUNT_PROC_NAMES = useMemo(() => ["USP_INB_LOG_COUNT"], []); // Log count service procedures
  const GRAPH_BACKLOG_PROC_NAMES = useMemo(
    () => ["USP_Backlog_2011_MES_Get"],
    []
  ); // Graph backlog service procedures

  // Mapping between database identifiers and their corresponding log identifiers
  const DB_TO_LOG_MAPPING = useMemo(
    () => ({
      [`${G_dbServer}`]: "ASIA_Log",
    }),
    []
  );

  // Mapping between database identifiers and their corresponding backlog procedure names
  const DB_TO_BACKLOG_PROC_MAPPING = useMemo(
    () => ({
      [`${G_dbServer}`]: `${G_BACKLOG_Live}`,
    }),
    []
  );
  const DB_TO_BACKLOG_PROC_MAPPING1 = useMemo(
    () => ({
      [`${G_dbServer}`]: `${G_LOG_History}`,
    }),
    []
  );

  // Mapping between database identifiers and their corresponding log count procedure names
  const DB_TO_LOG_COUNT_PROC_MAPPING = useMemo(
    () => ({
      [`${G_dbServer}`]: `${G_LOG_Live}`,
    }),
    []
  );

  // Mapping between database identifiers and their corresponding graph backlog procedure names
  const DB_TO_GRAPH_BACKLOG_PROC_MAPPING = useMemo(
    () => ({
      [`${G_dbServer}`]: `${G_BACKLOG_History}`,
    }),
    []
  );

  const dbIdentifier = `${G_dbServer}`;
  const now = new Date();

  const backlogService = useMemo(() => new BacklogService(), []);
  const logCountService = useMemo(() => new LogCountService(), []);
  const graphBacklogService = useMemo(() => new GraphBacklogService(), []);

  const [backlogData, setBacklogData] = useState({});
  const [logCountData, setLogCountData] = useState({});
  const [logCountData1, setLogCountData1] = useState([]);
  const [graphData, setGraphData] = useState([]);
  const [graphLastIds, setGraphLastIds] = useState(null); // Track last IDs for each database
  const [isInitialGraphLoad, setIsInitialGraphLoad] = useState(true); // Track if initial load is done
  const [loadingStates, setLoadingStates] = useState(false);
  const [graphLoadingStates, setGraphLoadingStates] = useState(false);
  const [errors, setErrors] = useState(null);
  const [logCharterrors, setlogCharterrors] = useState(null);
  const [graphErrors, setGraphErrors] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [graphLastUpdated, setGraphLastUpdated] = useState(new Date());
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("table");
  const backlogoneHourAgo = new Date(now.getTime() - 1 * 60 * 60 * 1000);

  const [dateTimeRange, setDateTimeRange] = useState({
    fromDateTime: formatDateForSQL(backlogoneHourAgo),
    toDateTime: formatDateForSQL(now)
  });

  const logGraphOneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // for log count date range default one week

  const [dateTimeRangeLog, setDateTimeRangeLog] = useState({
    fromDateTime: logGraphOneWeekAgo.toISOString().slice(0, 16),
    toDateTime: now.toISOString().slice(0, 16),
  });
  const [showDateTimePicker, setShowDateTimePicker] = useState(false);

  const [showDateTimePickerLogGraph, setShowDateTimePickerLog] = useState(false);

  const [useDayNavigation, setUseDayNavigation] = useState(false);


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
  // useEffect(() => {
  //   const initialTabs = {};
  //   const initialLoadStates = {};
  //   const initialDateTimeRanges = {};
  //   const initialShowPickers = {};
  //   const initialDateTimeRangesLog = {};

  //   const now = new Date();
  //   const backlogoneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  //   const logGraphOneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // for log count date range default one week

  //   DATABASE_IDENTIFIERS.forEach((dbId) => {
  //     initialTabs[dbId] = "table";
  //     initialLoadStates[dbId] = false;
  //     initialDateTimeRanges[dbId] = {
  //       fromDateTime: backlogoneHourAgo.toISOString().slice(0, 16),
  //       toDateTime: now.toISOString().slice(0, 16),
  //     };
  //     initialDateTimeRangesLog[dbId] = {
  //       fromDateTime: logGraphOneWeekAgo.toISOString().slice(0, 16),
  //       toDateTime: now.toISOString().slice(0, 16),
  //     };
  //     initialShowPickers[dbId] = false;
  //   });

  //   console.log("hello", initialDateTimeRanges);

  //   setActiveTab(initialTabs);
  //   // setIsInitialGraphLoad(initialLoadStates);
  //   setDateTimeRange(initialDateTimeRanges);
  //   setDateTimeRangeLog(initialDateTimeRangesLog);
  //   setShowDateTimePicker(initialShowPickers);
  // }, [DATABASE_IDENTIFIERS]);

  // Helper function to get the last ID from graph data
  const getLastId = useCallback((data) => {
    console.log("getLastId", data[0]);
    const normalizedInfo = Array.isArray(data) ? data : Object.values(data);
    const sortedData = [...normalizedInfo].sort((a, b) => b.Id - a.Id);
    return sortedData[0].Id;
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


  // useEffect(() => {
  //   const dbIdentifier = [`${G_dbServer}`];

  //   const now = new Date();
  //   const backlogoneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  //   fetchGraphData(
  //     dbIdentifier,
  //     true,
  //     true,
  //     {
  //       startDate: backlogoneHourAgo,
  //       endDate: now,
  //     }
  //   );
  // }, []);


  const fetchGraphData = useCallback(
    async (dbIdentifier, showToast = true, useCustomRange = false, useVersionRange = false) => {
      setGraphLoadingStates(true);
      setGraphErrors(null);


      try {
        const logIdentifier = DB_TO_LOG_MAPPING[dbIdentifier];
        console.log("last id state", graphLastIds)
        const lastId = graphLastIds;
        const graphProcName = DB_TO_GRAPH_BACKLOG_PROC_MAPPING[dbIdentifier];

        if (!logIdentifier) throw new Error(`No log identifier for ${dbIdentifier}`);
        if (!graphProcName) throw new Error(`No graph procedure for ${dbIdentifier}`);

        const isInitial = isInitialGraphLoad;
        const currentRange = dateTimeRange;

        let sqlQueryString = "";
        let result;
        console.log("range", dateTimeRange);
        if (useCustomRange && currentRange) {
          const fromDate = new Date(currentRange.fromDateTime);
          const toDate = new Date(currentRange.toDateTime);

          if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
            throw new Error("Invalid date range provided");
          }
          console.log("p1");
          sqlQueryString = `EXEC ${graphProcName} @Id=null,@StartDate='${formatDateForSQL(fromDate)}',@EndDate='${formatDateForSQL(toDate)}'`;
        }
        // Case 2: Initial Load
        else if (isInitial) {
          console.log("initial load");
          const endDate = new Date();
          const startDate = new Date(endDate.getTime() - (1 * 60 * 60 * 1000));
          console.log("dates", endDate, startDate);
          console.log("p2");
          sqlQueryString = `EXEC ${graphProcName} @Id=null,@StartDate='${formatDateForSQL(startDate)}',@EndDate='${formatDateForSQL(endDate)}'`;
        }

        else if (lastId) {
          if (lastId != null) {
            sqlQueryString = `EXEC ${graphProcName} @Id=${lastId}`;
            console.log("p3");
          } else {
            const endDate = new Date();
            const startDate = new Date(endDate.getTime() - (60 * 60 * 1000));
            console.log("dates", endDate, startDate);
            console.log("p3");
            sqlQueryString = `EXEC ${graphProcName} @Id=null,@StartDate='${formatDateForSQL(startDate)}',@EndDate='${formatDateForSQL(endDate)}'`;
          }
        }

        console.log("query", sqlQueryString);

        result = await axios.post(`${API_URL}`, {
          db: "ASIA_Log",
          sqlQuery: sqlQueryString,
        });

        console.log("result", result);

        if (result.status == 200 && result.data) {
          const newData = Array.isArray(result.data) ? result.data : [];


          if (useCustomRange && useVersionRange) {
            setGraphData([...newData]);
          }
          if (useCustomRange) {
            setGraphData((prev) => ({ ...prev, ...newData }));
          } else if (isInitial) {
            setIsInitialGraphLoad(false);
            setGraphData(newData)
          } else {
            console.log("hello from else")
            setGraphData((prev) => {

              const existingData = Array.isArray(prev) ? Object.values(prev) : [];
              const mergedData = [...existingData, ...newData];

              const uniqueData = Array.from(
                new Map(mergedData.map((item) => [item.Id, item])).values()
              );

              return { ...prev, ...uniqueData.sort((a, b) => a.Id - b.Id) };
            });
          }

          // Update lastId if needed
          if (newData.length > 0 && !useCustomRange) {
            setGraphLastIds(getLastId(newData));
          }

          // Update last updated timestamp
          setGraphLastUpdated(new Date());

          // Toast
          if (showToast) {
            const dataCount = newData.length;
            const message = useCustomRange
              ? `Chart data loaded for custom range (${dataCount} records)`
              : isInitial
                ? `Chart data loaded for ${dbIdentifier} (${dataCount} records)`
                : `Chart data refreshed for ${dbIdentifier} (+${dataCount} records)`;

            toast.success(message, { position: "top-right", autoClose: 2000 });
          }
        } else {
          throw new Error(result.error || "Failed to fetch chart data");
        }
      } catch (error) {
        const errorMessage = error.message || "Failed to fetch chart data";
        setGraphErrors(errorMessage);

        if (showToast) {
          toast.error(`Failed to refresh chart data for ${dbIdentifier}: ${errorMessage}`, {
            position: "top-right",
            autoClose: 3000,
          });
        }
      } finally {
        setGraphLoadingStates(false);
      }
    },
    [
      DB_TO_LOG_MAPPING,
      DB_TO_GRAPH_BACKLOG_PROC_MAPPING,
      isInitialGraphLoad,
      graphLastIds,
      getLastId,
      dateTimeRange,
    ]
  );


  // Fetch table data for a specific database identifier
  const fetchBacklogData = useCallback(
    async (dbIdentifier, showToast = true) => {
      setLoadingStates(true);
      setErrors(null);

      try {
        // Use mapping to get the corresponding log identifier and procedure name
        const logIdentifier = DB_TO_LOG_MAPPING[dbIdentifier];
        const backlogProcName = DB_TO_BACKLOG_PROC_MAPPING[dbIdentifier];
        const logCountProcName = DB_TO_LOG_COUNT_PROC_MAPPING[dbIdentifier];

        const [backlogResult, logCountResult] = await Promise.all([
          backlogService.fetchBacklogData(logIdentifier, backlogProcName, true),
          logCountService.fetchLogCountData(logIdentifier, logCountProcName),
        ]);

        if (backlogResult.success) {
          setBacklogData((prev) => ({
            ...prev,
            ...backlogResult.data,
          }));

          setLastUpdated(new Date());
        } else {
          setErrors(backlogResult.error);
        }

        if (logCountResult.success) {
          setLogCountData((prev) => ({
            ...prev,
            [dbIdentifier]: logCountResult.logCountMap,
          }));
        } else {
          console.warn(
            `Failed to fetch log count for ${dbIdentifier} (log: ${logIdentifier}, proc: ${logCountProcName}):`,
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
        setErrors(errorMessage);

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
        setLoadingStates(false);
      }
    },
    [
      backlogService,
      logCountService,
      DB_TO_LOG_MAPPING,
      DB_TO_BACKLOG_PROC_MAPPING,
      DB_TO_LOG_COUNT_PROC_MAPPING,
    ]
  );


  // Made by Arjun

  const handlefetchLogCountData = useCallback(
    async (dbIdentifier, showToast = true) => {
      setLoadingStates(true);
      setlogCharterrors(null);

      try {

        const currentRange = dateTimeRangeLog;
        const procName = DB_TO_BACKLOG_PROC_MAPPING1[dbIdentifier];

        if (!procName) throw new Error('No procedure name found for ${dbIdentifier}');

        let sqlQueryString = "";
        if (currentRange) {
          const fromDate = new Date(currentRange.fromDateTime);
          const toDate = new Date(currentRange.toDateTime);


          sqlQueryString = `EXEC ${procName} @startDate = '${fromDate.toISOString()}', @endDate = '${toDate.toISOString()}'`;
        }
        else {
          sqlQueryString = `EXEC ${procName} @startDate = '2024-08-25T08:40:11.182Z', @endDate = '2025-08-25T08:40:11.182Z'`;
        }


        if (currentRange) {
          const logCountResult = await axios.post(`${API_URL}`, {
            "db": "ASIA_Log",
            "sqlQuery": sqlQueryString,
          })

          setLogCountData1((prev) => ({
            ...prev,
            ...logCountResult.data,
          }));
        }
      } catch (err) {
        console.error("Error fetching log count data:", err);
        setlogCharterrors(err.message);
      } finally {
        setLoadingStates(false);
      }
    },
    [DB_TO_BACKLOG_PROC_MAPPING1, dateTimeRangeLog]
  );

  // For refreshing graphdata BY Aman Singh
  useEffect(() => {
    const intervalIds = {};

    DATABASE_IDENTIFIERS.forEach((dbIdentifier) => {
      // Only set interval if initial graph load is complete
      if (isInitialGraphLoad) {
        const intervalId = setInterval(() => {
          fetchGraphData(dbIdentifier, false); // Auto-refresh without toast
          handlefetchLogCountData(dbIdentifier, false);
        }, 10000); // 10 seconds

        intervalIds[dbIdentifier] = intervalId;
      }
    });

    // Cleanup intervals on unmount or dependency change
    return () => {
      Object.values(intervalIds).forEach(clearInterval);
    };
  }, [DATABASE_IDENTIFIERS, isInitialGraphLoad, fetchGraphData, handlefetchLogCountData]);

  // Fetch both table and chart data for a specific database identifier
  const fetchAllDataForDb = useCallback(
    async (dbIdentifier, showToast = true) => {
      await Promise.all([
        fetchBacklogData(dbIdentifier, false),
        fetchGraphData(dbIdentifier, false),
        handlefetchLogCountData(dbIdentifier, false)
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

  const fetchAllData = useCallback(
    async (showToast = true) => {
      setIsGlobalLoading(true);

      try {
        await Promise.all(
          DATABASE_IDENTIFIERS.map((dbId) => {
            fetchAllDataForDb(dbId, false);
          })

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
    setActiveTab(tabKey);

    handlefetchLogCountData(dbIdentifier, false);

    // Fetch chart data when switching to chart tab if not already loaded
    if (
      tabKey === "chart" &&
      !graphData &&
      !graphLoadingStates
    ) {
      fetchGraphData(dbIdentifier, false);

    }

  };

  // Handle datetime range change
  const handleDateTimeChange = (dbIdentifier, field, value) => {
    setDateTimeRange((prev) => ({
      ...prev,
      [field]: value,

    }));
  };

  //Made by Arjun
  const handleDateTimeChangeLog = (dbIdentifier, field, value) => {
    console.log(value);
    setDateTimeRangeLog((prev) => ({
      ...prev,
      [field]: value,

    }));
  };

  // Handle search with custom date range - FIXED
  const handleCustomRangeSearch = (dbIdentifier) => {
    const range = dateTimeRange;
    if (!range || !range.fromDateTime || !range.toDateTime) {
      toast.error("Please select both from and to date/time", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const fromDate = new Date(range.fromDateTime);
    const toDate = new Date(range.toDateTime);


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

    // if (daysDiff > 30) {
    //   toast.error("Date range cannot exceed 30 days for performance reasons", {
    //     position: "top-right",
    //     autoClose: 3000,
    //   });
    //   return;
    // }

    fetchGraphData(dbIdentifier, false, true);
    setShowDateTimePicker(false);
  };

  // Made by Arjun
  const handleCustomRangeSearchLogCount = (dbIdentifier) => {
    const range = dateTimeRangeLog;
    if (!range || !range.fromDateTime || !range.toDateTime) {
      toast.error("Please select both from and to date/time", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const fromDate = new Date(range.fromDateTime);
    const toDate = new Date(range.toDateTime);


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

    const timeDiff = toDate.getTime() - fromDate.getTime();
    const daysDiff = timeDiff / (1000 * 3600 * 24);

    // if (daysDiff > 30) {
    //   toast.error("Date range cannot exceed 30 days for performance reasons", {
    //     position: "top-right",
    //     autoClose: 3000,
    //   });
    //   return;
    // }

    handlefetchLogCountData(dbIdentifier, false);
    setShowDateTimePickerLog(false)
  };

  // Toggle datetime picker visibility
  const toggleDateTimePicker = () => {
    setShowDateTimePicker(!showDateTimePicker);
  };

  // created by Arjun
  const toggleDateTimePickerLogCount = () => {
    setShowDateTimePickerLog(!showDateTimePickerLogGraph);
  };


  useEffect(() => {
    if (dateTimeRange.fromDateTime && dateTimeRange.toDateTime) {
      fetchGraphData(dbIdentifier, false, true, true)
    }
  }, [dateTimeRange])

  const normalizedData = Array.isArray(logCountData1) ? logCountData1 : Object.values(logCountData1);
  const normalizedData1 = Array.isArray(graphData) ? graphData : Object.values(graphData);

  const shiftTimeRange = (hours = 0, days = 0) => {
    setDateTimeRange((prev) => {
      const from = new Date(prev.fromDateTime);
      const to = new Date(prev.toDateTime);

      if (hours) {
        from.setHours(from.getHours() + hours);
        to.setHours(to.getHours() + hours);
      }

      if (days) {
        from.setDate(from.getDate() + days);
        to.setDate(to.getDate() + days);
      }

      return {
        fromDateTime: formatDateForSQL(from),
        toDateTime: formatDateForSQL(to),
      };
    });
  };




  return (
    <Container
      fluid
      className="py-4 pt-1 pb-1"
      style={{ fontSize: "12px", backgroundColor: "#f8f9fa" }}
    >
      <div className="mb-3 d-flex flex-row justify-content-between align-items-center">

        <AutoRefresh
          onRefresh={fetchAllDataForDb}
          onRefreshAll={fetchAllData}
          isLoading={isGlobalLoading}
        />

        <div className="d-flex align-items-center gap-2">
          <small
            className="text-muted small"
            style={{ fontWeight: "bold" }}
          >
            Last updated:{" "}
            {formatTimestamp(
              activeTab === "chart"
                ? graphLastUpdated
                : lastUpdated
            )}
          </small>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => fetchAllDataForDb([`${G_dbServer}`], false)}
            disabled={
              loadingStates[`${G_dbServer}`] ||
              graphLoadingStates
            }
            title="Refresh"
            style={{ fontSize: "13px", padding: "2px 8px" }}
          >
            {loadingStates[`${G_dbServer}`] ||
              graphLoadingStates ? (
              <Spinner animation="border" size="sm" />
            ) : (
              <BiRefresh />
            )}
          </Button>
        </div>
      </div>


      <Row xs={1} md={2} lg={2} className="g-3" style={{ fontSize: "10px" }}>
        <Col className="p-1 mt-0" style={{
          width: "100%",
          height: "290px"
        }}>
          <Card className=" shadow-sm" style={{
            height: "auto"
          }}>

            <Card.Body className="p-0">
              <Tab.Container
                activeKey={activeTab || "table"}
                onSelect={(tabKey) => handleTabChange(dbIdentifier, tabKey)}
              >
                <Nav
                  variant="tabs"
                  className="px-2 pt-0"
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
                    <DataTable1
                      data={backlogData}
                      error={errors}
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
                    <div className="p-0">
                      <div className="d-flex flex-row gap-2">
                        <div
                          className="d-flex justify-content-center align-items-center flex-nowrap "
                          style={{ height: "80%", whiteSpace: "nowrap", gap: "7px" }}
                        >
                          <p
                            style={{
                              fontWeight: "bold",
                              fontSize: "11px",
                              margin: 0,
                              whiteSpace: "nowrap",
                              marginRight: 2,
                            }}
                          >
                            Backlog trends - {dbIdentifier}
                          </p>
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={toggleDateTimePicker}
                            style={{ fontSize: "11px", padding: "4px 8px" }}
                          >
                            <BiCalendar className="me-1" />

                          </Button>
                        </div>
                        <div className="d-flex gap-1 justify-content-center align-content-center" style={{ height: "80%", whiteSpace: "nowrap", gap: "7px" }}>
                          <Form.Check
                            type="switch"
                            id="navigation-switch"
                            label={<p style={{
                              fontSize:"11px"
                            }}>
                              {useDayNavigation ? "Day-based navigation" : "Hour-based navigation"}
                            </p>}
                            checked={useDayNavigation}
                            height={"15px"}
                            width={"35px"}
                            onChange={(e) => setUseDayNavigation(e.target.checked)}
                          />
                        </div>
                        <div className="d-flex gap-1" style={{ height: "80%", whiteSpace: "nowrap", gap: "7px" }}>
                          <Button
                            variant="outline-primary"
                            disabled={graphLoadingStates}
                            onClick={() => {
                              if (!useDayNavigation) {
                                shiftTimeRange(-1)
                              }
                              else {
                                shiftTimeRange(0, -10)
                              }
                            }}
                            style={{ fontSize: "11px", padding: "5px" }}
                          >
                            <FaBackward />
                          </Button>

                          <Button
                            variant="outline-primary"
                            disabled={graphLoadingStates}
                            onClick={() => {
                              if (!useDayNavigation) {
                                shiftTimeRange(1)
                              }
                              else {
                                shiftTimeRange(0, 10)
                              }
                            }}
                            style={{ fontSize: "11px", padding: "5px" }}
                          >
                            <FaForward />

                          </Button>
                        </div>


                        {showDateTimePicker && (
                          <Card className="border-0 w-100">
                            <Card.Body className="d-flex flex-wrap align-items-center gap-2 p-0 bg-white">
                              <div className="d-flex align-items-center flex-nowrap">
                                <Form.Label className="small mb-0 me-1" style={{ fontSize: "11px", whiteSpace: "nowrap" }}>
                                  From
                                </Form.Label>
                                <Form.Control
                                  type="datetime-local"
                                  size="sm"
                                  value={dateTimeRange?.fromDateTime || ""}
                                  onChange={(e) =>
                                    handleDateTimeChange(dbIdentifier, "fromDateTime", e.target.value)
                                  }
                                  style={{ fontSize: "11px", maxWidth: "160px", padding: "2px 4px" }}
                                />
                              </div>

                              <div className="d-flex align-items-center flex-nowrap">
                                <Form.Label className="small mb-0 me-1" style={{ fontSize: "11px", whiteSpace: "nowrap" }}>
                                  To
                                </Form.Label>
                                <Form.Control
                                  type="datetime-local"
                                  size="sm"
                                  value={dateTimeRange?.toDateTime || ""}
                                  onChange={(e) =>
                                    handleDateTimeChange(dbIdentifier, "toDateTime", e.target.value)
                                  }
                                  style={{ fontSize: "11px", maxWidth: "160px", padding: "2px 4px" }}
                                />
                              </div>

                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleCustomRangeSearch(dbIdentifier)}
                                disabled={graphLoadingStates}
                                style={{ fontSize: "11px", minWidth: "50px", padding: "2px 6px", flexShrink: 0 }}
                              >
                                <BiSearch className="me-1" />
                              </Button>
                            </Card.Body>
                          </Card>

                        )}
                        {/* Right aligned total records */}
                        <div
                          className="d-flex justify-content-center align-items-center flex-nowrap ms-auto"
                          style={{ height: "100%", whiteSpace: "nowrap", gap: "7px", paddingRight: "2px" }}
                        >
                          <p
                            style={{
                              fontWeight: "bold",
                              fontSize: "11px",
                              marginTop: "5px",
                              whiteSpace: "nowrap",
                            }}
                          >
                            Total records -{" "}
                            {normalizedData1?.length > 0 ? normalizedData1?.length : 0}
                          </p>
                        </div>
                      </div>


                      {/* Chart Content */}
                      {graphErrors ? (
                        <div
                          className="d-flex align-items-center justify-content-center text-danger"
                          style={{ height: "300px" }}
                        >
                          <div className="text-center">
                            <div style={{ fontSize: "14px" }}>
                              Chart Error
                            </div>
                            <small style={{ fontSize: "12px" }}>
                              {graphErrors}

                            </small>
                          </div>
                        </div>
                      ) : (
                        <BacklogLineChart
                          data={normalizedData1 || []}
                          height={240}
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

          <div className="p-2">
            <div className="d-flex flex-row gap-2">
              <div
                className="d-flex justify-content-center align-items-center flex-nowrap"
                style={{ height: "100%", whiteSpace: "nowrap", gap: "7px" }}
              >
                <p
                  style={{
                    fontWeight: "bold",
                    fontSize: "11px",
                    margin: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  Log Count data - {dbIdentifier}
                </p>
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={toggleDateTimePickerLogCount}
                  style={{ fontSize: "11px", marginLeft: "6px", flexShrink: 0 }}
                >
                  <BiCalendar />
                </Button>
              </div>


              {showDateTimePickerLogGraph && (
                <Card className="border-0 w-100">
                  <Card.Body className="d-flex flex-wrap align-items-center gap-2 p-0 bg-white">
                    <div className="d-flex align-items-center flex-nowrap">
                      <Form.Label className="small mb-0 me-1" style={{ fontSize: "11px", whiteSpace: "nowrap" }}>
                        From
                      </Form.Label>
                      <Form.Control
                        type="datetime-local"
                        size="sm"
                        value={dateTimeRangeLog?.fromDateTime || ""}
                        onChange={(e) =>
                          handleDateTimeChangeLog(dbIdentifier, "fromDateTime", e.target.value)
                        }
                        style={{ fontSize: "11px", maxWidth: "160px", padding: "2px 4px" }}
                      />
                    </div>

                    <div className="d-flex align-items-center flex-nowrap">
                      <Form.Label className="small mb-0 me-1" style={{ fontSize: "11px", whiteSpace: "nowrap" }}>
                        To
                      </Form.Label>
                      <Form.Control
                        type="datetime-local"
                        size="sm"
                        value={dateTimeRangeLog?.toDateTime || ""}
                        onChange={(e) =>
                          handleDateTimeChangeLog(dbIdentifier, "toDateTime", e.target.value)
                        }
                        style={{ fontSize: "11px", maxWidth: "160px", padding: "2px 4px" }}
                      />
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleCustomRangeSearchLogCount(dbIdentifier)}
                      disabled={graphLoadingStates}
                      style={{ fontSize: "11px", minWidth: "50px", padding: "2px 6px", flexShrink: 0 }}
                    >
                      <BiSearch className="me-1" />
                    </Button>
                  </Card.Body>
                </Card>
              )}

              {/* Right aligned total records */}
              <div
                className="d-flex justify-content-center align-items-center flex-nowrap ms-auto"
                style={{ height: "100%", whiteSpace: "nowrap", gap: "7px" }}
              >
                <p
                  style={{
                    fontWeight: "bold",
                    fontSize: "11px",
                    marginTop: "5px",
                    whiteSpace: "nowrap",
                  }}
                >
                  Total records -{" "}
                  {normalizedData?.length > 0 ? normalizedData?.length : 0}
                </p>
              </div>
            </div>


            {logCharterrors ? (
              <div
                className="d-flex align-items-center justify-content-center text-danger"
                style={{ height: "250px", mt: 0 }}
              >
                <div className="text-center">
                  <div style={{ fontSize: "14px" }}>
                    Log graph Error
                  </div>
                  <small style={{ fontSize: "12px" }}>
                    {logCharterrors}
                  </small>
                </div>
              </div>
            ) : (
              <ProgressLogCountChart
                data={normalizedData || []}
                height={250}
                animationDuration={800}
                progressiveSpeed={150}
                nameDisplayMap={{
                  USP_Get_Bin_Dtl: "Bin Detail",
                  usp_Get_Assembly_Child_Part_Scrap:
                    "Assembly Child Part Scrap",
                }}
                disableAnimation={2}
              />
            )}
          </div>

        </Col>
      </Row>

      <ToastContainer position="top-right" />
    </Container>
  );
};

export default BacklogThailand;
