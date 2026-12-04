import { Bar, Line } from 'react-chartjs-2'
import type { TooltipItem } from 'chart.js'
import '../chartSetup'
import type { Indicator } from '../types'

interface Props {
  indicator: Indicator
  mode: 'national' | 'prefecture'
  labels: string[]
  data: number[]
}

function formatValue(value: number, unit: string): string {
  if (unit === '率' || unit === '倍' || unit === '%') {
    return value.toLocaleString('ja-JP', { maximumFractionDigits: 2 })
  }
  return value.toLocaleString('ja-JP')
}

function IndicatorChart({ indicator, mode, labels, data }: Props) {
  if (mode === 'prefecture') {
    const options = {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y' as const,
      plugins: {
        title: {
          display: true,
          text: `${indicator.name}（${indicator.prefectures?.year ?? ''}・都道府県）`,
        },
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context: TooltipItem<'bar'>) =>
              `${formatValue(context.parsed.x ?? 0, indicator.unit)} ${indicator.unit}`,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          title: { display: true, text: `${indicator.name}（${indicator.unit}）` },
        },
        y: {
          ticks: { autoSkip: false, font: { size: 10 } },
        },
      },
    }

    const chartData = {
      labels,
      datasets: [
        {
          label: indicator.name,
          data,
          backgroundColor: data.map((_, i) =>
            i < 5 ? 'rgba(0, 183, 255, 0.8)' : 'rgba(11, 114, 133, 0.55)'
          ),
          borderColor: '#0b7285',
          borderWidth: 1,
        },
      ],
    }

    return (
      <div className="chart-wrap tall">
        <Bar data={chartData} options={options} />
      </div>
    )
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      title: {
        display: true,
        text: `${indicator.name}の推移（${indicator.period}）`,
      },
      tooltip: {
        callbacks: {
          label: (context: TooltipItem<'line'>) =>
            `${context.dataset.label ?? ''}: ${formatValue(
              context.parsed.y ?? 0,
              indicator.unit
            )} ${indicator.unit}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: false,
        title: { display: true, text: `${indicator.name}（${indicator.unit}）` },
      },
      x: {
        title: { display: true, text: indicator.period },
      },
    },
  }

  const chartData = {
    labels,
    datasets: [
      {
        label: indicator.name,
        data,
        borderColor: '#00B7FF',
        backgroundColor: 'rgba(0, 183, 255, 0.15)',
        fill: true,
        tension: 0.1,
      },
    ],
  }

  return (
    <div className="chart-wrap">
      <Line data={chartData} options={options} />
    </div>
  )
}

export default IndicatorChart
