export function getGender(input: string | null | undefined): string {
  if (!input || input.length < 2) {
    return '';
  }

  const secondLastChar = input[input.length - 2];
  const secondLastDigit = parseInt(secondLastChar, 10);

  if (isNaN(secondLastDigit)) {
    return '';
  }

  return secondLastDigit % 2 === 1 ? '男' : '女';
}

const provinceMap: { [key: string]: string } = {
  '\u4eac': '北京',
  '\u6d25': '天津',
  '\u5180': '河北',
  '\u664b': '山西',
  '\u8499': '内蒙古',
  '\u8fbd': '辽宁',
  '\u5409': '吉林',
  '\u9ed1': '黑龙江',
  '\u6caa': '上海',
  '\u82cf': '江苏',
  '\u6d59': '浙江',
  '\u7696': '安徽',
  '\u95fd': '福建',
  '\u8d63': '江西',
  '\u9c81': '山东',
  '\u8c6b': '河南',
  '\u9102': '湖北',
  '\u6e58': '湖南',
  '\u7ca4': '广东',
  '\u6842': '广西',
  '\u743c': '海南',
  '\u6e1d': '重庆',
  '\u5ddd': '四川',
  '\u8d35': '贵州',
  '\u4e91': '云南',
  '\u85cf': '西藏',
  '\u9655': '陕西',
  '\u7518': '甘肃',
  '\u9752': '青海',
  '\u5b81': '宁夏',
  '\u65b0': '新疆',
  '\u53f0': '台湾',
  '\u6e2f': '香港',
  '\u6fb3': '澳门',
};

function isChineseCharacter(char: string): boolean {
  return /^[\u4e00-\u9fa5]$/.test(char);
}

export function getProvinceName(input: string | undefined | null): string {
  if (!input) {
    return '';
  }

  const firstChar = input[0];

  if (!isChineseCharacter(firstChar)) {
    return '';
  }

  return provinceMap[firstChar] || '';
}
