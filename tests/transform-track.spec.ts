import { describe, expect, test } from 'bun:test';

import transformJson from '../src/utils/transform-track.ts';

const originalData1 = [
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

const resultData1 = [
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

const originalData2 = [
  {
    company_name: '晨辉建筑工程(集团)有限公司',
    start_date: '2024-10-17',
    desc: '2024-10-17 - 延续注册 - 建筑工程',
  },
  {
    company_name: '晨辉建筑工程(集团)有限公司',
    start_date: '2021-11-08',
    desc: '2021-11-08 - 延续注册 - 建筑工程',
  },
  {
    company_name: '原聘用企业：湘潭湘军建设有限公司，现聘用企业：晨辉建筑工程(集团)有限公司',
    start_date: '2018-06-11',
    desc: '2018-06-11 - 变更注册 - 已注册专业',
  },
  {
    company_name: '湘潭湘军建设有限公司',
    start_date: '2017-06-26',
    desc: '2017-06-26 - 初始注册 - 建筑工程',
  },
];

const resultData2 = [
  {
    company_name: '晨辉建筑工程(集团)有限公司',
    start_date: '2018-06-11',
    end_date: '2024-10-17',
    desc: '2018-06-11 - 变更注册 - 已注册专业;2021-11-08 - 延续注册 - 建筑工程;2024-10-17 - 延续注册 - 建筑工程',
  },
  {
    company_name: '湘潭湘军建设有限公司',
    start_date: '2017-06-26',
    end_date: '',
    desc: '2017-06-26 - 初始注册 - 建筑工程',
  },
];

describe('manager lending track tests', () => {
  test('test originalData1 should be resultData1', () => {
    expect(transformJson(originalData1)).toEqual(resultData1);
  });

  test('test originalData2 should be resultData2', () => {
    expect(transformJson(originalData2)).toEqual(resultData2);
  });
});
