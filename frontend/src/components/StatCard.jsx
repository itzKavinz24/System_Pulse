
function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      {/* Card heading */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">
          {title}
        </p>
        <Icon size={20} className={color} />
      </div>
      {/* Main value */}
      <h2 className="text-3xl font-bold text-white mt-4">
        {value}
      </h2>
      {/* Description */}
      <p className="text-xs text-slate-500 mt-2">
        {description}
      </p>
    </div>
  );
}
export default StatCard;
