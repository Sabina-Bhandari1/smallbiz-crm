export function isDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
const day = v => new Date(v).toISOString().slice(0,10);
function count(rows,key) { return rows.reduce((a,r) => (a[r[key]]=(a[r[key]]||0)+1,a),{}); }
export function summarise(customers, opportunities, tasks, today = new Date().toISOString().slice(0,10)) {
  const active = opportunities.filter(o => !['Won','Lost'].includes(o.status));
  const outstanding = tasks.filter(t => t.status !== 'Completed');
  return {
    totalCustomers: customers.length,
    activeOpportunities: active.length,
    pipelineValue: active.reduce((n,o)=>n+Math.round(Number(o.estimatedValue)*100),0)/100,
    outstandingTasks: outstanding.length,
    overdueTasks: outstanding.filter(t=>day(t.dueDate)<today).length,
    customersByStatus: count(customers,'status'),
    salesByStatus: count(opportunities,'status'),
    tasksByStatus: count(tasks,'status'),
    upcomingTasks: [...outstanding].sort((a,b)=>new Date(a.dueDate)-new Date(b.dueDate)).slice(0,5),
    recentCustomers: [...customers].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)).slice(0,5)
  };
}
