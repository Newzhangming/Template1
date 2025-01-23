import { describe, expect, test } from 'bun:test';

import transformJson from '../src/utils/transform-track.ts';

const originalData = [
  {
    company_name: '宏益坤（山东）建筑工程有限公司',
    start_date: '2024-12-22',
    desc: '2024-12-22 - 重新注册 - 建筑工程',
  },
  {
    company_name: '福建中盛腾建设工程有限公司',
    start_date: '2024-10-28',
    desc: '2024-10-28 - 注销手续 - 已注册专业',
  },
  {
    company_name: '福建中盛腾建设工程有限公司',
    start_date: '2024-07-24',
    desc: '2024-07-24 - 重新注册 - 建筑工程',
  },
  {
    company_name: '浙江中岩奕泰建设有限公司',
    start_date: '2024-07-17',
    desc: '2024-07-17 - 注销手续 - 已注册专业',
  },
  {
    company_name: '温州中岩基础工程有限公司',
    start_date: '2023-12-22',
    desc: '2023-12-22 - 重新注册 - 建筑工程',
  },
  {
    company_name: '海龙建筑工程（济南）有限公司',
    start_date: '2023-12-14',
    desc: '2023-12-14 - 注销注册 - 已注册专业',
  },
  {
    company_name: '海龙建筑工程（济南）有限公司',
    start_date: '2023-07-28',
    desc: '2023-07-28 - 重新注册 - 建筑工程',
  },
  {
    company_name: '聊城建恒建筑安装工程有限公司',
    start_date: '2023-07-16',
    desc: '2023-07-16 - 注销注册 - 已注册专业',
  },
  {
    company_name: '聊城建恒建筑安装工程有限公司',
    start_date: '2023-03-15',
    desc: '2023-03-15 - 重新注册 - 建筑工程',
  },
  {
    company_name: '浙江鑫冠建设集团有限公司',
    start_date: '2023-03-01',
    desc: '2023-03-01 - 注销注册 - 已注册专业',
  },
  {
    company_name: '浙江鑫冠建设集团有限公司',
    start_date: '2022-09-26',
    desc: '2022-09-26 - 重新注册 - 建筑工程',
  },
  {
    company_name: '浙江祥生建设工程有限公司',
    start_date: '2022-09-16',
    desc: '2022-09-16 - 注销注册 - 已注册专业',
  },
  {
    company_name: '浙江祥生建设工程有限公司',
    start_date: '2021-03-19',
    desc: '2021-03-19 - 延续注册 - 建筑工程',
  },
  {
    company_name: '浙江祥生建设工程有限公司',
    start_date: '2014-01-03',
    desc: '2014-01-03 - 初始注册 - 建筑工程',
  },
];

const resultData = [
  {
    company_name: '宏益坤（山东）建筑工程有限公司',
    start_date: '2024-12-22',
    end_date: '',
    desc: '2024-12-22 - 重新注册 - 建筑工程',
  },
  {
    company_name: '福建中盛腾建设工程有限公司',
    start_date: '2024-07-24',
    end_date: '2024-10-28',
    desc: '2024-07-24 - 重新注册 - 建筑工程;2024-10-28 - 注销手续 - 已注册专业',
  },
  {
    company_name: '浙江中岩奕泰建设有限公司',
    start_date: '2024-07-17',
    end_date: '',
    desc: '2024-07-17 - 注销手续 - 已注册专业',
  },
  {
    company_name: '温州中岩基础工程有限公司',
    start_date: '2023-12-22',
    end_date: '',
    desc: '2023-12-22 - 重新注册 - 建筑工程',
  },
  {
    company_name: '海龙建筑工程（济南）有限公司',
    start_date: '2023-07-28',
    end_date: '2023-12-14',
    desc: '2023-07-28 - 重新注册 - 建筑工程;2023-12-14 - 注销注册 - 已注册专业',
  },
  {
    company_name: '聊城建恒建筑安装工程有限公司',
    start_date: '2023-03-15',
    end_date: '2023-07-16',
    desc: '2023-03-15 - 重新注册 - 建筑工程;2023-07-16 - 注销注册 - 已注册专业',
  },
  {
    company_name: '浙江鑫冠建设集团有限公司',
    start_date: '2022-09-26',
    end_date: '2023-03-01',
    desc: '2022-09-26 - 重新注册 - 建筑工程;2023-03-01 - 注销注册 - 已注册专业',
  },
  {
    company_name: '浙江祥生建设工程有限公司',
    start_date: '2014-01-03',
    end_date: '2022-09-16',
    desc: '2014-01-03 - 初始注册 - 建筑工程;2021-03-19 - 延续注册 - 建筑工程;2022-09-16 - 注销注册 - 已注册专业',
  },
];

describe('manager lending track tests', () => {
  test('test originalData should be resultData', () => {
    expect(transformJson(originalData)).toEqual(resultData);
  });
});
