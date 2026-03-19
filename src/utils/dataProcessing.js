export const processData = (listings) => {
  const grouped = {};
  const today = new Date();

  listings.forEach((item) => {
    const created = new Date(item.createdAt);
    if (Number.isNaN(created.getTime())) return;
    if (created.getTime() > today.getTime()) return;

    const date = created.toISOString().split("T")[0];

    if (!grouped[date]) {
      grouped[date] = { totalPrice: 0, count: 0 };
    }

    grouped[date].totalPrice += item.priceLakhs;
    grouped[date].count += 1;
  });

  return Object.entries(grouped)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date: new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      avgPrice: Math.round(val.totalPrice / val.count),
      count: val.count,
    }));
};
