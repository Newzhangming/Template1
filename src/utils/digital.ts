export const getSkip = (index: string | number, size: number) => (getTake(index) - 1) * size;

export const getTake = (size: string | number) => {
  const result = parseInt(`${size}`, 10);
  return !result ? 10 : result;
};

export const getRandom = (min: number, max: number) => {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

export const getRandomPhone = () => getRandom(13000000000, 19999999999);
export const getRandomSmsCode = () => getRandom(100000, 999999);

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
