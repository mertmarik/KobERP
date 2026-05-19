const BarChart = ({ data, className = '' }) => {
  const maxValue = Math.max(...data.map(d => Math.max(d.income, d.expenses)), 1);
  
  // Calculate dynamic axis labels based on max value
  const roundToNearestThousand = (value) => Math.ceil(value / 1000) * 1000;
  const axisMax = roundToNearestThousand(maxValue);
  const step = axisMax / 3;
  
  const formatAxisLabel = (value) => {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}k`;
    }
    return value.toString();
  };

  return (
    <div className={`bar-chart-container ${className}`}>
      <div className="bar-chart">
        {data.map((item, index) => (
          <div key={index} className="bar-column">
            <div className="bar-pair">
              <div
                className="bar bar--income"
                style={{ height: `${(item.income / axisMax) * 100}%` }}
                title={`Income: $${item.income.toLocaleString()}`}
              ></div>
              <div
                className="bar bar--expense"
                style={{ height: `${(item.expenses / axisMax) * 100}%` }}
                title={`Expenses: $${item.expenses.toLocaleString()}`}
              ></div>
            </div>
            <span className="bar-label">{item.month}</span>
          </div>
        ))}
      </div>

      <div className="bar-axis">
        <span>{formatAxisLabel(axisMax)}</span>
        <span>{formatAxisLabel(Math.round(step * 2))}</span>
        <span>{formatAxisLabel(Math.round(step))}</span>
        <span>0</span>
      </div>
    </div>
  );
};

export default BarChart;