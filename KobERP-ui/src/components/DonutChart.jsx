const DonutChart = ({ percentage = 45, color = 'teal', size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'progress-ring--sm',
    md: 'progress-ring--md',
    lg: 'progress-ring--lg'
  };

  const colorMap = {
    teal: '#4FD1C5',
    green: '#38A169',
    red: '#E53E3E',
    blue: '#3182CE'
  };

  const circumference = 45 * 2 * Math.PI;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;

  return (
    <div className={`progress-ring ${sizeClasses[size]} ${className}`}>
      <svg className={`donut-svg ${sizeClasses[size]}`} viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="45" fill="transparent" stroke="#374151" strokeWidth="12" />
        <circle
          cx="60"
          cy="60"
          r="45"
          fill="transparent"
          stroke={colorMap[color] || colorMap.teal}
          strokeWidth="12"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="donut-progress"
        />
      </svg>
      <div className="progress-ring__label">{percentage}%</div>
    </div>
  );
};

export default DonutChart;