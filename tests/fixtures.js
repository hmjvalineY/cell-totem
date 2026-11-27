// 黃金測試用的 20 組固定假資料（不是真實學生）
export const FIXTURES = Array.from({ length: 20 }, (_, i) => {
  const names = ['王小明', '陳怡君', '林家豪', '黃詩涵', '張志明', '李雅婷', '吳承恩', '劉欣妤', '蔡宗翰', '楊佩珊',
    '許書豪', '鄭宇彤', '謝孟哲', '郭品萱', '洪俊傑', '曾雨萱', '邱柏翰', '廖芷晴', '賴冠宇', 'Amy Chen'];
  return {
    classCode: i < 10 ? '301' : '302',
    secret: 'GOLD42',
    name: names[i],
    birthday: `2008-${String(1 + (i % 12)).padStart(2, '0')}-${String(3 + i).padStart(2, '0')}`,
    seat: String(i + 1),
  };
});
