/**
 * Mock AI 分析器
 * 返回逼真的食品配料表分析结果，后续替换为真实 OCR + AI 接口
 */

interface Ingredient {
  name: string;
  description: string;
  risk: 'safe' | 'neutral' | 'caution' | 'warning';
  riskReason?: string;
}

interface GoalFit {
  goal: string;
  level: 'suitable' | 'general' | 'caution';
  reason: string;
}

export interface MockAnalysisResult {
  productName: string;
  brand: string;
  spec: string;
  score: number;
  scoreLevel: 'recommended' | 'caution' | 'avoid';
  tags: string[];
  additiveCount: number;
  ingredients: Ingredient[];
  goalFits: GoalFit[];
  rawText: string;
}

const MOCK_PRODUCTS: MockAnalysisResult[] = [
  {
    productName: '低糖希腊酸奶',
    brand: '简爱',
    spec: '200g',
    score: 88,
    scoreLevel: 'recommended',
    tags: ['高蛋白', '无添加'],
    additiveCount: 0,
    rawText: '生牛乳，乳酸菌。',
    ingredients: [
      {
        name: '生牛乳',
        description: '天然牛奶，富含蛋白质和钙',
        risk: 'safe',
      },
      {
        name: '乳酸菌',
        description: '益生菌，有助肠道健康',
        risk: 'safe',
      },
    ],
    goalFits: [
      { goal: 'lowSugar', level: 'suitable', reason: '无额外添加糖' },
      { goal: 'muscleGain', level: 'suitable', reason: '蛋白质含量高' },
      { goal: 'lessAdditives', level: 'suitable', reason: '零添加剂' },
    ],
  },
  {
    productName: '全麦夹心饼干',
    brand: '奥利奥',
    spec: '195g',
    score: 42,
    scoreLevel: 'avoid',
    tags: ['高糖', '含氢化油脂', '多添加剂'],
    additiveCount: 8,
    rawText:
      '小麦粉，白砂糖，植物油（含氢化植物油），可可粉，食品添加剂（碳酸氢钠，磷脂，香兰素）。',
    ingredients: [
      { name: '小麦粉', description: '精制面粉', risk: 'neutral' },
      {
        name: '白砂糖',
        description: '精制糖，高GI',
        risk: 'caution',
        riskReason: '含量高，不利于控糖',
      },
      {
        name: '氢化植物油',
        description: '含反式脂肪酸',
        risk: 'warning',
        riskReason: '反式脂肪酸增加心血管风险',
      },
      { name: '碳酸氢钠', description: '膨松剂', risk: 'neutral' },
      {
        name: '磷脂',
        description: '乳化剂',
        risk: 'neutral',
      },
      {
        name: '香兰素',
        description: '人工香精',
        risk: 'caution',
        riskReason: '长期大量摄入需谨慎',
      },
    ],
    goalFits: [
      {
        goal: 'lowSugar',
        level: 'caution',
        reason: '含糖量较高，不利减脂',
      },
      {
        goal: 'lessAdditives',
        level: 'caution',
        reason: '含多种食品添加剂',
      },
      { goal: 'muscleGain', level: 'caution', reason: '高脂高糖，不适合增肌' },
    ],
  },
  {
    productName: '无糖绿茶饮料',
    brand: '东方树叶',
    spec: '500mL',
    score: 92,
    scoreLevel: 'recommended',
    tags: ['零糖', '零卡', '无添加剂'],
    additiveCount: 1,
    rawText: '水，绿茶。',
    ingredients: [
      { name: '水', description: '饮用水', risk: 'safe' },
      { name: '绿茶', description: '茶叶提取物，含茶多酚', risk: 'safe' },
    ],
    goalFits: [
      { goal: 'lowSugar', level: 'suitable', reason: '无糖配方' },
      { goal: 'lessAdditives', level: 'suitable', reason: '成分极简' },
      { goal: 'lowSodium', level: 'suitable', reason: '钠含量极低' },
    ],
  },
  {
    productName: '乳酸菌饮品',
    brand: '养乐多',
    spec: '100mL',
    score: 58,
    scoreLevel: 'caution',
    tags: ['含糖', '含益生菌', '少添加剂'],
    additiveCount: 2,
    rawText:
      '水，脱脂奶粉，白砂糖，葡萄糖，干酪乳杆菌代田株，食品添加剂（果胶）。',
    ingredients: [
      { name: '脱脂奶粉', description: '牛奶来源蛋白质', risk: 'safe' },
      {
        name: '白砂糖',
        description: '添加糖',
        risk: 'caution',
        riskReason: '每瓶含糖约11g',
      },
      {
        name: '葡萄糖',
        description: '添加糖',
        risk: 'caution',
        riskReason: '快速升糖',
      },
      {
        name: '干酪乳杆菌代田株',
        description: '益生菌，改善肠道',
        risk: 'safe',
      },
      { name: '果胶', description: '天然增稠剂', risk: 'neutral' },
    ],
    goalFits: [
      {
        goal: 'lowSugar',
        level: 'caution',
        reason: '含糖量偏高，每瓶约11g糖',
      },
      { goal: 'lessAdditives', level: 'suitable', reason: '添加剂较少' },
      { goal: 'muscleGain', level: 'general', reason: '蛋白质含量有限' },
    ],
  },
];

/** 从 mock 数据中随机返回一条分析结果 */
export function runMockAnalysis(): MockAnalysisResult {
  return MOCK_PRODUCTS[Math.floor(Math.random() * MOCK_PRODUCTS.length)];
}
