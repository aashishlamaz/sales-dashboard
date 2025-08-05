
export const generateData = (days) => {
  const now = new Date();
  const data = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    data.unshift({
      date: date.toISOString().split("T")[0],
      sales: Math.floor(Math.random() * 1000 + 100),
    });
  }

  return data;
};
