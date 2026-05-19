const MetricCard = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  trendValue, 
  positive = true,
  prefix = '$',
  className = ''
}) => {
  return (
    <div className={`metric-card animate-fadeInUp ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="metric-icon p-2 bg-teal-500 rounded-lg">
            <Icon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-gray-300 text-sm font-medium">{title}</h3>
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 text-xs ${
            positive ? 'text-green-400' : 'text-red-400'
          }`}>
            <span>{positive ? '↗' : '↘'}</span>
            <span>{trendValue}%</span>
          </div>
        )}
      </div>
      
      <p className="text-3xl font-bold text-white mb-1 gradient-text">
        {prefix}{typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      
      {trend && (
        <p className="text-xs text-gray-400">
          vs last month
        </p>
      )}
    </div>
  );
};

export default MetricCard;