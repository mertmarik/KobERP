const GaugeChart = ({
  value,
  maxValue = 100,
  label,
  positive = true,
  className = '',
  strokeWidth = 14,
  valueSuffix = 'k',
  color
}) => {
  const safeValue = Math.max(0, Math.min(value, maxValue));
  const percentage = (safeValue / maxValue) * 100;
  const radius = 40;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;
  const arcColor = color || (positive ? '#4FD1C5' : '#E53E3E');
  const suffix = valueSuffix ? valueSuffix : '';
  const formattedValue = `${positive ? '+' : ''}${Math.abs(value).toFixed(2)}${suffix}`;

  return (
    <div className={`gauge-chart ${className}`}>
      <div className="gauge-chart__graphic">
        <svg className="gauge-chart__svg" viewBox="0 0 120 70" preserveAspectRatio="xMidYMid meet">
          <path d="M 10 60 A 40 40 0 0 1 110 60" stroke="#1F2937" strokeWidth={strokeWidth} fill="transparent" strokeLinecap="butt" />
          <path
            d="M 10 60 A 40 40 0 0 1 110 60"
            stroke={arcColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="butt"
            className="gauge-chart__progress"
          />
        </svg>

        <div className="gauge-chart__info">
          <p className={`gauge-value ${positive ? 'gauge-value--positive' : 'gauge-value--negative'}`}>{formattedValue}</p>
          {label && <p className="gauge-label">{label}</p>}
        </div>
      </div>
    </div>
  );
};

export default GaugeChart;