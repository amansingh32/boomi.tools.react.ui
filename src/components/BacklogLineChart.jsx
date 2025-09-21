import React, { useEffect, useRef, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const BacklogLineChart = ({
  data = [],
  title = "",
  height = 300,
  animationDuration = 1000,
  progressiveSpeed = 100, // milliseconds between each point
  nameDisplayMap = {}, // Optional mapping for display names
  disableAnimation = false,
}) => {
  const chartRef = useRef(null);
  const [displayedData, setDisplayedData] = useState([]);
  const intervalRef = useRef(null);



  // Process data to group by Name and sort by timestamp
  const processedData = React.useMemo(() => {
    if (!data || data.length === 0) return { timestamps: [], datasets: [] };

    // Sort data by timestamp
    const sortedData = [...data].sort(
      (a, b) => new Date(a.DateTime_Stamp) - new Date(b.DateTime_Stamp)
    );

    // Get unique metric names
    const metricNames = [...new Set(sortedData.map((item) => item.Name))];

    // Get all unique timestamps
    const timestamps = [...new Set(sortedData.map((item) => item.DateTime_Stamp))].sort(
      (a, b) => new Date(a) - new Date(b)
    );

    // Generate colors for each metric
    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
      "#FF6384",
      "#C9CBCF",
    ];

    // Helper function to format display names
    const formatDisplayName = (Name) => {
      return Name
        ?.replace(/^USP_|^usp_/i, "") // Remove USP_ prefix
        ?.replace(/_/g, " ") // Replace underscores with spaces
        ?.split(" ")
        ?.map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        ?.join(" ");
    };

    const datasets = metricNames.map((metricName, index) => ({
      label: nameDisplayMap[metricName] || formatDisplayName(metricName),
      metricName: metricName,
      data: [],
      borderColor: colors[index % colors.length],
      backgroundColor: colors[index % colors.length] + "20",
      tension: 0.4,
      // pointRadius: 4,
      // pointHoverRadius: 6,
      pointRadius: 0,
      pointHoverRadius: 4,
      fill: false,
    }));

    return {
      sortedData,
      metricNames,
      datasets,
      timestamps,
    };
  }, [data, nameDisplayMap]);

  // Reset progressive animation when data changes
  useEffect(() => {
    if (!processedData.timestamps || processedData.timestamps.length === 0)
      return;

    if (disableAnimation) {
      // Show all data immediately
      setDisplayedData(processedData.sortedData);
      return;
    }

    setDisplayedData([]);
    if (intervalRef.current) clearInterval(intervalRef.current);

    let currentIndex = 0;
    intervalRef.current = setInterval(() => {
      if (currentIndex >= processedData.timestamps.length) {
        clearInterval(intervalRef.current);
        return;
      }

      const currentTimestamp = processedData.timestamps[currentIndex];
      const pointsAtTimestamp = processedData.sortedData.filter(
        (item) => item.DateTime_Stamp === currentTimestamp
      );

      if (pointsAtTimestamp.length > 0) {
        setDisplayedData((prev) => [...prev, ...pointsAtTimestamp]);
      }

      currentIndex++;
    }, progressiveSpeed);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [
    processedData.timestamps,
    processedData.sortedData,
    progressiveSpeed,
    disableAnimation,
  ]);

  const chartData = React.useMemo(() => {
    if (!displayedData.length || !processedData.datasets) {
      return { labels: [], datasets: [] };
    }

    const datasets = processedData.datasets.map((dataset) => {
      const metricPoints = displayedData
        .filter((item) => item.Name === dataset.metricName)
        .sort((a, b) => new Date(a.DateTime_Stamp) - new Date(b.DateTime_Stamp));

      const labels = metricPoints.map((item) =>
        new Date(item.DateTime_Stamp)
          .toLocaleTimeString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          })
          .replace(",", "")
      );

      const data = metricPoints.map((item) => item.Count);

      return {
        ...dataset,
        data: data,
        labels: labels, // Store labels with the dataset for reference
      };
    });

    // If we have datasets with different label sets, we need to align them
    if (datasets.length > 1) {
      // Create a combined timeline with all unique timestamps
      const allTimestamps = [
        ...new Set(displayedData.map((item) => item.DateTime_Stamp)),
      ].sort((a, b) => new Date(a) - new Date(b));

      const combinedLabels = allTimestamps.map((timestamp) =>
        new Date(timestamp)
          .toLocaleTimeString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          })
          .replace(",", "")
      );

      // Realign each dataset to the combined timeline
      const alignedDatasets = datasets.map((dataset) => {
        const alignedData = allTimestamps.map((timestamp) => {
          const dataPoint = displayedData.find(
            (item) => item.DateTime_Stamp === timestamp && item.Name === dataset.metricName
          );
          return dataPoint ? dataPoint.Count : null;
        });

        return {
          ...dataset,
          data: alignedData,
          spanGaps: true, // This will connect points across null values
        };
      });

      return { labels: combinedLabels, datasets: alignedDatasets };
    }

    // If only one dataset, use its labels
    return {
      labels: datasets[0]?.labels || [],
      datasets: datasets.map((d) => ({ ...d, spanGaps: true })),
    };
  }, [displayedData, processedData.datasets]);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          usePointStyle: true,
          padding: 15,
          font: {
            size: 11,
          },
        },
      },
      // title: {
      //   display: !!title,
      //   text: title,
      //   font: {
      //     size: 14,
      //     weight: "bold",
      //   },
      // },
      tooltip: {
        mode: "index",
        intersect: false,
        callbacks: {
          label: function (context) {
            return `${context.dataset.label}: ${context.parsed.y}`;
          },
        },
      },
    },
    scales: {
      x: {
        // display: true,
        // title: {
        //   display: true,
        //   text: "Time",
        //   font: {
        //     size: 12,
        //   },
        // },
        ticks: {
          font: {
            size: 10,
          },
          maxTicksLimit: 10,
        },
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "Count",
          font: {
            size: 12,
          },
        },
        ticks: {
          font: {
            size: 10,
          },
        },
        beginAtZero: true,
      },
    },
    interaction: {
      mode: "nearest",
      axis: "x",
      intersect: false,
    },
    animation: {
      duration: animationDuration,
      easing: "easeInOutQuart",
    },
  };

  if (!data || data.length === 0) {
    return (
      <div
        className="d-flex align-items-center justify-content-center text-muted"
        style={{ height: `${height}px` }}
      >
        <div className="text-center">
          <div style={{ fontSize: "14px" }}>No data available</div>
          <small style={{ fontSize: "12px" }}>
            Chart will appear when data is loaded
          </small>
        </div>
      </div>
    );
  }


  return (
    <div style={{ height: `${height}px`, width: "100%" }}>
      
      <Line  ref={chartRef} data={chartData} options={options} />
    </div>
  );
};

export default BacklogLineChart;
