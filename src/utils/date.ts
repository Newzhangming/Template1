import dayjs from 'dayjs';

export const nowAll = () => dayjs().format('YYYYMMDDHHmmssSSS');

export const formatToDay = (date: Date | string, divider?: string) => dayjs(date).format(`YYYY${divider ?? '-'}MM${divider ?? '-'}DD`);
export const formatToSec = (date: Date | string, divider?: string) => dayjs(date).format(`YYYY${divider ?? '-'}MM${divider ?? '-'}DD HH:mm:ss`);

export const toDate = (input: string | undefined | null) => {
  if (!input || input === '--') return null;
  const dateString = input.replace('年', '-').replace('月', '-').replace('日', '');
  return dayjs(dateString).toDate();
};

export const toNullableDate = (input: string | undefined | null) => (input && input !== '--' ? new Date(input) : null);

export const daysSeconds = (num: number) => num * 24 * 60 * 60;
export const daysMilliSeconds = (num: number) => daysSeconds(num * 1000);

// 当前到秒时间戳
export const timeNowToSec = () => Math.floor(Date.now() / 1000);

export const lastWeekStart = () => dayjs().add(-1, 'week').startOf('week').toDate();
export const lastWeekEnd = () => dayjs().add(-1, 'week').endOf('week').toDate();

export const eventStartEndTime = (start: Date | string, end: Date | string) => {
  const weekArr = ['日', '一', '二', '三', '四', '五', '六'];
  const weekFrom = `周${weekArr[dayjs(start).day()]}`;
  const weekTo = `周${weekArr[dayjs(end).day()]}`;
  return `${dayjs(start).format(`M月D日${weekFrom}HH:mm`)} ~ ${dayjs(end).format(`M月D日${weekTo}HH:mm`)}`;
};
