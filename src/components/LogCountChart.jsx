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

const ProgressLogCountChart = ({
  data = [],
  title = "",
  height = 300,
  animationDuration = 1000,
  progressiveSpeed = 100,
  nameDisplayMap = {},
  disableAnimation = false,
}) => {
  const chartRef = useRef(null);
  const [displayedData, setDisplayedData] = useState([]);
  const intervalRef = useRef(null);


  const processedData = React.useMemo(() => {
    if (!data || data.length === 0) return { timestamps: [], datasets: [] };

    const sortedData = [...data].sort(
      (a, b) => new Date(a.DATE_Stamp) - new Date(b.DATE_Stamp)
    );

    const metricNames = [...new Set(sortedData.map((item) => item.Name))];

    const timestamps = [...new Set(sortedData.map((item) => item.DATE_Stamp))].sort(
      (a, b) => new Date(a) - new Date(b)
    );

    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
      "#C9CBCF",
    ];

    const formatDisplayName = (name) => {
      return name
        .replace(/^USP_|^usp_/i, "")
        .replace(/_/g, " ")
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ");
    };

    const datasets = metricNames.map((metricName, index) => ({
      label: nameDisplayMap[metricName] || formatDisplayName(metricName),
      metricName: metricName,
      data: [],
      borderColor: colors[index % colors.length],
      backgroundColor: colors[index % colors.length] + "20",
      tension: 0.4,
      pointRadius: 3,
      pointHoverRadius: 6,
      fill: false,
    }));

    return { sortedData, metricNames, datasets, timestamps };
  }, [data, nameDisplayMap]);

  useEffect(() => {
    if (!processedData.timestamps || processedData.timestamps.length === 0) return;

    if (disableAnimation) {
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
        (item) => item.DATE_Stamp === currentTimestamp
      );

      if (pointsAtTimestamp.length > 0) {
        setDisplayedData((prev) => [...prev, ...pointsAtTimestamp]);
      }

      currentIndex++;
    }, progressiveSpeed);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [processedData.timestamps, processedData.sortedData, progressiveSpeed, disableAnimation]);

  // Generate chart data
  const chartData = React.useMemo(() => {
    if (!displayedData.length || !processedData.datasets) {
      return { labels: [], datasets: [] };
    }

    const allTimestamps = [...new Set(displayedData.map((item) => item.DATE_Stamp))].sort(
      (a, b) => new Date(a) - new Date(b)
    );

    const labels = allTimestamps.map((timestamp) =>
      new Date(timestamp).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    );

    const alignedDatasets = processedData.datasets.map((dataset) => {
      const alignedData = allTimestamps.map((timestamp) => {
        const dataPoint = displayedData.find(
          (item) => item.DATE_Stamp === timestamp && item.Name === dataset.metricName
        );
        return dataPoint ? dataPoint.COUNT : null;
      });

      return {
        ...dataset,
        data: alignedData,
        spanGaps: true,
      };
    });

    return { labels, datasets: alignedDatasets };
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
          font: { size: 11 },
        },
      },
      // title: {
      //   display: !!title,
      //   text: title,
      //   font: { size: 14, weight: "bold" },
      // },
      tooltip: {
        mode: "index",
        intersect: false,
        callbacks: {
          label: (context) => `${context.dataset.label}: ${context.parsed.y}`,
        },
      },
    },
    scales: {
      // x: {
      //   display: true,
      //   title: {
      //     display: true,
      //     text: "Date",
      //     font: { size: 12 },
      //   },
      //   ticks: { font: { size: 10 } },
      // },
      y: {
        display: true,
        title: {
          display: true,
          text: "Count",
          font: { size: 12 },
        },
        ticks: { font: { size: 10 } },
        beginAtZero: true,
      },
    },
    interaction: { mode: "nearest", axis: "x", intersect: false },
    animation: { duration: animationDuration, easing: "easeInOutQuart" },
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
    <div style={{ height: `${height}px`, width: "100%",paddingTop:0 }}>
      <Line ref={chartRef} data={chartData} options={options} />
    </div>
  );
};

export default ProgressLogCountChart;
