interface OriginalItem {
  company_name: string;
  start_date: string;
  desc: string;
}

interface ResultItem {
  company_name: string;
  start_date: string;
  end_date: string;
  desc: string;
}

export default function transformJson(originalData: OriginalItem[]): ResultItem[] {
  // 按公司名称分组
  const groupedData = originalData.reduce(
    (acc, curr) => {
      if (!acc[curr.company_name]) {
        acc[curr.company_name] = [];
      }
      acc[curr.company_name].push(curr);
      return acc;
    },
    {} as { [key: string]: OriginalItem[] },
  );

  // 处理每个分组
  return Object.entries(groupedData).map(([company, items]) => {
    // 按日期排序
    items.sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());

    // 获取最小和最大日期
    const startDate = items[0].start_date;
    const endDate = items.length > 1 ? items[items.length - 1].start_date : '';

    // 组合描述信息
    const desc = items.map((item) => item.desc).join(';');

    return {
      company_name: company,
      start_date: startDate,
      end_date: endDate,
      desc: desc,
    };
  });
}
