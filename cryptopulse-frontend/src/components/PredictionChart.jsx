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

export default function PredictionChart({ prediction }) {
  if (!prediction || !prediction.historical || !prediction.predictions) {
    return null;
  }

  const historicalDates = prediction.historical.dates.slice(-30);
  const historicalPrices = prediction.historical.prices.slice(-30);
  const predictionDates = prediction.predictions.dates;
  const predictionPrices = prediction.predictions.prices;

  const allDates = [...historicalDates, ...predictionDates];
  const historicalData = [...historicalPrices, ...Array(predictionDates.length).fill(null)];
  const predictionData = [...Array(historicalDates.length - 1).fill(null), historicalPrices[historicalPrices.length - 1], ...predictionPrices];

  const data = {
    labels: allDates,
    datasets: [
      {
        label: "Historical Price",
        data: historicalData,
        borderColor: "#00d4ff",
        backgroundColor: "rgba(0, 212, 255, 0.1)",
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointHoverRadius: 5,
      },
      {
        label: "Predicted Price",
        data: predictionData,
        borderColor: "#a78bfa",
        backgroundColor: "rgba(167, 139, 250, 0.1)",
        borderDash: [5, 5],
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointHoverRadius: 5,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: "#94a3b8",
          usePointStyle: true,
          padding: 20,
        },
      },
      tooltip: {
        backgroundColor: "rgba(15, 15, 26, 0.9)",
        titleColor: "#fff",
        bodyColor: "#94a3b8",
        borderColor: "rgba(255, 255, 255, 0.1)",
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: function (context) {
            return `${context.dataset.label}: $${context.parsed.y?.toLocaleString() || "N/A"}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: "rgba(255, 255, 255, 0.05)",
        },
        ticks: {
          color: "#64748b",
          maxRotation: 45,
          minRotation: 45,
          maxTicksLimit: 10,
        },
      },
      y: {
        grid: {
          color: "rgba(255, 255, 255, 0.05)",
        },
        ticks: {
          color: "#64748b",
          callback: function (value) {
            return "$" + value.toLocaleString();
          },
        },
      },
    },
  };

  return (
    <div className="chart-container" style={{ height: "400px", width: "100%" }}>
      <Line data={data} options={options} />
    </div>
  );
}
